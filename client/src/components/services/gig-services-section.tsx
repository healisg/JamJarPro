import React, { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Plus, Music, Edit, Trash2, Package } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { formatCurrency } from "@/lib/utils";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Service, GigService } from "@shared/schema";
import ServiceForm from "./service-form";

interface GigServicesSectionProps {
  gigId: number;
}

export default function GigServicesSection({ gigId }: GigServicesSectionProps) {
  const [isServiceFormOpen, setIsServiceFormOpen] = useState(false);
  const [isAddServiceDialogOpen, setIsAddServiceDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [editingGigServiceId, setEditingGigServiceId] = useState<number | null>(null);
  const [selectedServiceId, setSelectedServiceId] = useState<number | null>(null);
  const [customRate, setCustomRate] = useState<string>("");
  const [quantity, setQuantity] = useState<string>("1");
  const [notes, setNotes] = useState<string>("");
  const [includeInInvoice, setIncludeInInvoice] = useState<boolean>(true);

  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Fetch user's services
  const { data: services, isLoading: servicesLoading } = useQuery<Service[]>({
    queryKey: ["/api/services"],
    queryFn: async () => {
      const response = await fetch("/api/services");
      if (!response.ok) throw new Error("Failed to fetch services");
      return response.json();
    },
  });

  // Fetch gig services
  const { data: gigServices, isLoading: gigServicesLoading } = useQuery<(GigService & { service: Service })[]>({
    queryKey: ["/api/gigs", gigId, "services"],
    queryFn: async () => {
      const response = await fetch(`/api/gigs/${gigId}/services`);
      if (!response.ok) throw new Error("Failed to fetch gig services");
      return response.json();
    },
  });

  // Create service mutation
  const createServiceMutation = useMutation({
    mutationFn: async (data: any) => {
      return apiRequest("POST", "/api/services", data);
    },
    onSuccess: () => {
      // Invalidate and refetch both services and gig services
      queryClient.invalidateQueries({ queryKey: ["/api/services"] });
      queryClient.refetchQueries({ queryKey: ["/api/services"] });
      
      // Close the service form
      setIsServiceFormOpen(false);
      
      toast({
        title: "Service created",
        description: "Your new service has been created successfully.",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error creating service",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  // Add service to gig mutation
  const addServiceToGigMutation = useMutation({
    mutationFn: async (data: any) => {
      return apiRequest("POST", `/api/gigs/${gigId}/services`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/gigs", gigId, "services"] });
      toast({
        title: "Service added",
        description: "Service has been added to this gig.",
      });
      handleCloseAddServiceDialog();
    },
    onError: (error: any) => {
      toast({
        title: "Error adding service",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  // Update service on gig mutation
  const updateGigServiceMutation = useMutation({
    mutationFn: async (data: any) => {
      return apiRequest("PUT", `/api/gig-services/${editingGigServiceId}`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/gigs", gigId, "services"] });
      toast({
        title: "Service updated",
        description: "Service has been updated successfully.",
      });
      handleCloseEditDialog();
    },
    onError: (error: any) => {
      toast({
        title: "Error updating service",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  // Remove service from gig mutation
  const removeServiceFromGigMutation = useMutation({
    mutationFn: async (gigServiceId: number) => {
      return apiRequest("DELETE", `/api/gig-services/${gigServiceId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/gigs", gigId, "services"] });
      toast({
        title: "Service removed",
        description: "Service has been removed from this gig.",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error removing service",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleCreateService = async (data: any) => {
    await createServiceMutation.mutateAsync(data);
  };

  const handleAddServiceToGig = async () => {
    if (!selectedServiceId) return;

    const data = {
      serviceId: selectedServiceId,
      customRate: customRate ? parseFloat(customRate) : null,
      quantity: parseFloat(quantity) || 1,
      notes: notes || null,
      includeInInvoice,
    };

    await addServiceToGigMutation.mutateAsync(data);
  };

  const handleCloseAddServiceDialog = () => {
    setIsAddServiceDialogOpen(false);
    setSelectedServiceId(null);
    setCustomRate("");
    setQuantity("1");
    setNotes("");
    setIncludeInInvoice(true);
  };

  const handleOpenEditDialog = (gigService: GigService & { service: Service }) => {
    setEditingGigServiceId(gigService.id);
    setCustomRate(gigService.customRate ? gigService.customRate.toString() : "");
    setQuantity(gigService.quantity || "1");
    setNotes(gigService.notes || "");
    setIncludeInInvoice(gigService.includeInInvoice);
    setIsEditDialogOpen(true);
  };

  const handleCloseEditDialog = () => {
    setIsEditDialogOpen(false);
    setEditingGigServiceId(null);
    setCustomRate("");
    setQuantity("1");
    setNotes("");
    setIncludeInInvoice(true);
  };

  const handleUpdateService = async () => {
    if (!editingGigServiceId) return;

    const data = {
      customRate: customRate ? parseFloat(customRate) : null,
      quantity: parseFloat(quantity) || 1,
      notes: notes || null,
      includeInInvoice,
    };

    await updateGigServiceMutation.mutateAsync(data);
  };

  const handleRemoveService = (gigServiceId: number) => {
    removeServiceFromGigMutation.mutate(gigServiceId);
  };

  const getRateDisplay = (gigService: GigService & { service: Service }) => {
    const rate = gigService.customRate || gigService.service.defaultRate;
    const qty = parseFloat(gigService.quantity || "1");
    
    if (!rate) return "No rate set";
    
    const rateValue = parseFloat(rate);
    const total = rateValue * qty;
    
    const rateText = gigService.service.rateType === "per_hour" ? "/hr" :
                    gigService.service.rateType === "per_song" ? "/song" : "";
    
    if (qty === 1) {
      return `${formatCurrency(rateValue)}${rateText}`;
    } else {
      return `${formatCurrency(rateValue)}${rateText} × ${qty} = ${formatCurrency(total)}`;
    }
  };

  if (gigServicesLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Music className="h-5 w-5" />
            Services
          </CardTitle>
          <CardDescription>Loading gig services...</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="animate-pulse bg-gray-200 h-16 rounded-lg"></div>
            <div className="animate-pulse bg-gray-200 h-16 rounded-lg"></div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <>
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Music className="h-5 w-5" />
              Services
            </CardTitle>
            <CardDescription>
              Assign services so you know what you're booked for.
            </CardDescription>
          </div>
          <Button 
            onClick={() => setIsAddServiceDialogOpen(true)}
            className="bg-green-500 hover:bg-green-600 text-white"
          >
            <Plus className="h-4 w-4 mr-2" />
            New Services
          </Button>
        </CardHeader>

        <CardContent>
          {!gigServices || gigServices.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <Package className="h-12 w-12 text-muted-foreground mb-4" />
              <h3 className="text-lg font-medium mb-1">No services... yet!</h3>
              <p className="text-muted-foreground max-w-md mb-6">
                Assign services so you know what you're booked for.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {gigServices.map((gigService) => (
                <div
                  key={gigService.id}
                  className="flex items-center justify-between p-4 border rounded-lg"
                >
                  <div className="flex-1">
                    <div className="flex items-center gap-3">
                      <h4 className="font-medium">{gigService.service.name}</h4>
                      <Badge variant="outline" className="text-xs">
                        {gigService.service.category}
                      </Badge>
                      {gigService.includeInInvoice && (
                        <Badge variant="secondary" className="text-xs">
                          Invoice
                        </Badge>
                      )}
                    </div>
                    
                    <div className="text-sm text-muted-foreground mt-1">
                      {getRateDisplay(gigService)}
                    </div>
                    
                    {gigService.notes && (
                      <div className="text-sm text-muted-foreground mt-1">
                        Notes: {gigService.notes}
                      </div>
                    )}
                    
                    {gigService.service.description && (
                      <div className="text-sm text-muted-foreground mt-1">
                        {gigService.service.description}
                      </div>
                    )}
                  </div>

                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="sm">
                        <Edit className="h-4 w-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuLabel>Actions</DropdownMenuLabel>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem onClick={() => handleOpenEditDialog(gigService)}>
                        <Edit className="mr-2 h-4 w-4" />
                        Edit
                      </DropdownMenuItem>
                      <DropdownMenuItem 
                        className="text-destructive focus:text-destructive"
                        onClick={() => handleRemoveService(gigService.id)}
                      >
                        <Trash2 className="mr-2 h-4 w-4" />
                        Remove
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Add Service Dialog */}
      <Dialog open={isAddServiceDialogOpen} onOpenChange={setIsAddServiceDialogOpen}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Add a new service to this event</DialogTitle>
            <DialogDescription>
              Choose an existing service or create a new one.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <Button
              onClick={() => setIsServiceFormOpen(true)}
              className="w-full bg-green-500 hover:bg-green-600 text-white"
            >
              + Create New Service
            </Button>

            {servicesLoading ? (
              <div className="space-y-2">
                <Label>Loading services...</Label>
                <div className="animate-pulse bg-gray-200 h-10 rounded"></div>
              </div>
            ) : services && services.length > 0 ? (
              <>
                <div className="space-y-2">
                  <Label>Select existing service</Label>
                  <Select 
                    value={selectedServiceId?.toString() || ""} 
                    onValueChange={(value) => setSelectedServiceId(parseInt(value))}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Choose a service..." />
                    </SelectTrigger>
                    <SelectContent>
                      {services.map((service) => (
                        <SelectItem key={service.id} value={service.id.toString()}>
                          {service.name} - {service.defaultRate ? formatCurrency(parseFloat(service.defaultRate)) : "No rate"} {service.rateType?.replace("_", " ") || ""}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {selectedServiceId && (
                  <>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label>Custom Rate (£)</Label>
                        <Input
                          type="number"
                          step="0.01"
                          placeholder="Override default rate"
                          value={customRate}
                          onChange={(e) => setCustomRate(e.target.value)}
                        />
                      </div>

                      <div className="space-y-2">
                        <Label>Quantity</Label>
                        <Input
                          type="number"
                          step="0.5"
                          value={quantity}
                          onChange={(e) => setQuantity(e.target.value)}
                        />
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label>Notes</Label>
                      <Textarea
                        placeholder="Optional notes about this service..."
                        value={notes}
                        onChange={(e) => setNotes(e.target.value)}
                      />
                    </div>

                    <div className="flex items-center space-x-2">
                      <Checkbox
                        id="include-invoice"
                        checked={includeInInvoice}
                        onCheckedChange={(checked) => setIncludeInInvoice(checked === true)}
                      />
                      <Label htmlFor="include-invoice">Add to invoice or quote</Label>
                    </div>

                    <div className="flex gap-2">
                      <Button variant="outline" onClick={handleCloseAddServiceDialog}>
                        Close
                      </Button>
                      <Button 
                        onClick={handleAddServiceToGig}
                        disabled={addServiceToGigMutation.isPending}
                        className="flex-1"
                      >
                        Add Service
                      </Button>
                    </div>
                  </>
                )}
              </>
            ) : (
              <div className="text-center py-4">
                <p className="text-muted-foreground">No services available. Create your first service above!</p>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* Edit Service Dialog */}
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Edit service details</DialogTitle>
            <DialogDescription>
              Update the rate, quantity, and other details for this service.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Custom Rate (£)</Label>
                <Input
                  type="number"
                  step="0.01"
                  placeholder="Override default rate"
                  value={customRate}
                  onChange={(e) => setCustomRate(e.target.value)}
                />
              </div>

              <div className="space-y-2">
                <Label>Quantity</Label>
                <Input
                  type="number"
                  step="0.5"
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value)}
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label>Notes</Label>
              <Textarea
                placeholder="Optional notes about this service..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </div>

            <div className="flex items-center space-x-2">
              <Checkbox
                id="edit-include-invoice"
                checked={includeInInvoice}
                onCheckedChange={(checked) => setIncludeInInvoice(checked === true)}
              />
              <Label htmlFor="edit-include-invoice">Add to invoice or quote</Label>
            </div>

            <div className="flex gap-2">
              <Button variant="outline" onClick={handleCloseEditDialog}>
                Cancel
              </Button>
              <Button 
                onClick={handleUpdateService}
                disabled={updateGigServiceMutation.isPending}
                className="flex-1"
              >
                Update Service
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Service Form Dialog */}
      <ServiceForm
        isOpen={isServiceFormOpen}
        onClose={() => setIsServiceFormOpen(false)}
        onSubmit={handleCreateService}
        isLoading={createServiceMutation.isPending}
      />
    </>
  );
}