import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { format } from "date-fns";
import { Gig } from "@shared/schema";
import Layout from "@/components/layout";
import GigForm from "@/components/gig-form";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Plus, Search, MoreHorizontal, MapPin, Calendar, DollarSign, Edit, Trash2, ChevronDown } from "lucide-react";
import { formatCurrency, formatDate, getStatusColor, getPaymentStatusColor } from "@/lib/utils";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

export default function Gigs() {
  const [isAddingGig, setIsAddingGig] = useState(false);
  const [editingGig, setEditingGig] = useState<Gig | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Fetch gigs
  const { data: gigs, isLoading, error } = useQuery<Gig[]>({
    queryKey: ["/api/gigs"],
  });

  // Delete gig mutation
  const deleteGigMutation = useMutation({
    mutationFn: async (gigId: number) => {
      return apiRequest("DELETE", `/api/gigs/${gigId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/gigs"] });
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard/stats"] });
      toast({
        title: "Gig deleted",
        description: "The gig has been deleted successfully.",
      });
    },
    onError: (error) => {
      toast({
        title: "Error deleting gig",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  // Filter and sort gigs
  const filteredGigs = React.useMemo(() => {
    if (!gigs) return { upcoming: [], past: [] };

    const now = new Date();
    const filtered = gigs.filter((gig) => {
      // Apply search filter
      const matchesSearch =
        searchQuery === "" ||
        gig.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        gig.venueName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        gig.city?.toLowerCase().includes(searchQuery.toLowerCase());

      // Apply status filter
      const matchesStatus =
        statusFilter === "all" || gig.status === statusFilter;

      return matchesSearch && matchesStatus;
    });

    // Separate into upcoming and past gigs
    const upcoming = filtered
      .filter((gig) => new Date(gig.date) >= now)
      .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

    const past = filtered
      .filter((gig) => new Date(gig.date) < now)
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

    return { upcoming, past };
  }, [gigs, searchQuery, statusFilter]);

  const handleEditGig = (gig: Gig) => {
    setEditingGig(gig);
  };

  const handleDeleteGig = (gigId: number) => {
    if (confirm("Are you sure you want to delete this gig?")) {
      deleteGigMutation.mutate(gigId);
    }
  };

  const getPaymentStatusText = (status: string | null) => {
    switch (status) {
      case "fully_paid":
        return "Fully Paid";
      case "deposit_paid":
        return "Deposit Paid";
      case "not_paid":
        return "Not Paid";
      default:
        return status || "Unknown";
    }
  };

  const formatGigStatus = (status: string | null) => {
    if (!status) return 'Unknown';
    return status.charAt(0).toUpperCase() + status.slice(1);
  };

  return (
    <Layout pageTitle="Gigs">
      <div className="mb-6">
        <div className="flex justify-between items-center">
          <div>
            <h2 className="text-2xl font-semibold">Gigs</h2>
            <p className="text-muted-foreground">
              Manage your gigs, bookings, and performance schedule
            </p>
          </div>
          <Button onClick={() => setIsAddingGig(true)}>
            <Plus className="mr-2 h-4 w-4" />
            Add New Gig
          </Button>
        </div>
      </div>

      <Card>
        <CardHeader className="p-4">
          <div className="flex flex-col space-y-3 sm:flex-row sm:space-y-0 sm:space-x-3 justify-between items-start sm:items-center">
            <div className="relative w-full sm:w-64">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                type="search"
                placeholder="Search gigs..."
                className="pl-9"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
            <div className="flex space-x-3 w-full sm:w-auto">
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline" className="w-40">
                    {statusFilter === "all"
                      ? "All Statuses"
                      : statusFilter.charAt(0).toUpperCase() +
                        statusFilter.slice(1)}
                    <ChevronDown className="ml-2 h-4 w-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem onClick={() => setStatusFilter("all")}>
                    All Statuses
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => setStatusFilter("confirmed")}>
                    Confirmed
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => setStatusFilter("pending")}>
                    Pending
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => setStatusFilter("canceled")}>
                    Canceled
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>
        </CardHeader>

        <CardContent className="p-0">
          <Tabs defaultValue="upcoming">
            <div className="border-b px-4">
              <TabsList className="w-full justify-start">
                <TabsTrigger value="upcoming" className="flex-1 sm:flex-none">
                  Upcoming Gigs ({filteredGigs.upcoming.length})
                </TabsTrigger>
                <TabsTrigger value="past" className="flex-1 sm:flex-none">
                  Past Gigs ({filteredGigs.past.length})
                </TabsTrigger>
                <TabsTrigger value="calendar" className="flex-1 sm:flex-none">
                  Calendar View
                </TabsTrigger>
              </TabsList>
            </div>

            <TabsContent value="upcoming" className="p-1">
              {isLoading ? (
                <div className="flex justify-center items-center py-8">
                  <p>Loading gigs...</p>
                </div>
              ) : error ? (
                <div className="flex justify-center items-center py-8">
                  <p className="text-destructive">Error loading gigs: {(error as Error).message}</p>
                </div>
              ) : filteredGigs.upcoming.length === 0 ? (
                <div className="flex flex-col justify-center items-center py-12">
                  <Calendar className="h-12 w-12 text-muted-foreground mb-4" />
                  <h3 className="text-lg font-medium mb-1">No upcoming gigs</h3>
                  <p className="text-muted-foreground text-center max-w-md mb-6">
                    You don't have any upcoming gigs scheduled.
                    Add your first gig to get started.
                  </p>
                  <Button onClick={() => setIsAddingGig(true)}>
                    <Plus className="mr-2 h-4 w-4" />
                    Add New Gig
                  </Button>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Gig Details</TableHead>
                        <TableHead>Location</TableHead>
                        <TableHead>Date & Time</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Payment</TableHead>
                        <TableHead className="w-[80px]">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filteredGigs.upcoming.map((gig) => (
                        <TableRow key={gig.id}>
                          <TableCell>
                            <div className="font-medium">{gig.title}</div>
                            <div className="text-sm text-muted-foreground">{gig.venueName}</div>
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center">
                              <MapPin className="h-4 w-4 mr-1 text-muted-foreground" />
                              <span>{gig.city || 'Unknown'}, {gig.country || 'Unknown'}</span>
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center">
                              <Calendar className="h-4 w-4 mr-1 text-muted-foreground" />
                              <span>{formatDate(gig.date)}</span>
                            </div>
                          </TableCell>
                          <TableCell>
                            <Badge variant="outline" className={getStatusColor(gig.status || '')}>
                              {formatGigStatus(gig.status)}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <div className="flex flex-col">
                              <div className="flex items-center">
                                <DollarSign className="h-4 w-4 mr-1 text-muted-foreground" />
                                <span>{formatCurrency(Number(gig.amount) || 0)}</span>
                              </div>
                              <Badge 
                                variant="outline" 
                                className={`mt-1 ${getPaymentStatusColor(gig.paymentStatus || '')}`}
                              >
                                {getPaymentStatusText(gig.paymentStatus)}
                              </Badge>
                            </div>
                          </TableCell>
                          <TableCell>
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button variant="ghost" size="icon">
                                  <MoreHorizontal className="h-4 w-4" />
                                  <span className="sr-only">Actions</span>
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end">
                                <DropdownMenuLabel>Actions</DropdownMenuLabel>
                                <DropdownMenuItem onClick={() => handleEditGig(gig)}>
                                  <Edit className="mr-2 h-4 w-4" />
                                  Edit
                                </DropdownMenuItem>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem 
                                  className="text-destructive focus:text-destructive" 
                                  onClick={() => handleDeleteGig(gig.id)}
                                >
                                  <Trash2 className="mr-2 h-4 w-4" />
                                  Delete
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
            </TabsContent>

            <TabsContent value="past" className="p-1">
              {isLoading ? (
                <div className="flex justify-center items-center py-8">
                  <p>Loading gigs...</p>
                </div>
              ) : error ? (
                <div className="flex justify-center items-center py-8">
                  <p className="text-destructive">Error loading gigs: {(error as Error).message}</p>
                </div>
              ) : filteredGigs.past.length === 0 ? (
                <div className="flex flex-col justify-center items-center py-12">
                  <Calendar className="h-12 w-12 text-muted-foreground mb-4" />
                  <h3 className="text-lg font-medium mb-1">No past gigs</h3>
                  <p className="text-muted-foreground text-center max-w-md">
                    You haven't completed any gigs yet.
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Gig Details</TableHead>
                        <TableHead>Location</TableHead>
                        <TableHead>Date & Time</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Payment</TableHead>
                        <TableHead className="w-[80px]">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filteredGigs.past.map((gig) => (
                        <TableRow key={gig.id}>
                          <TableCell>
                            <div className="font-medium">{gig.title}</div>
                            <div className="text-sm text-muted-foreground">{gig.venueName}</div>
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center">
                              <MapPin className="h-4 w-4 mr-1 text-muted-foreground" />
                              <span>{gig.city || 'Unknown'}, {gig.country || 'Unknown'}</span>
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center">
                              <Calendar className="h-4 w-4 mr-1 text-muted-foreground" />
                              <span>{formatDate(gig.date)}</span>
                            </div>
                          </TableCell>
                          <TableCell>
                            <Badge variant="outline" className={getStatusColor(gig.status || '')}>
                              {formatGigStatus(gig.status)}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <div className="flex flex-col">
                              <div className="flex items-center">
                                <DollarSign className="h-4 w-4 mr-1 text-muted-foreground" />
                                <span>{formatCurrency(Number(gig.amount) || 0)}</span>
                              </div>
                              <Badge 
                                variant="outline" 
                                className={`mt-1 ${getPaymentStatusColor(gig.paymentStatus || '')}`}
                              >
                                {getPaymentStatusText(gig.paymentStatus)}
                              </Badge>
                            </div>
                          </TableCell>
                          <TableCell>
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button variant="ghost" size="icon">
                                  <MoreHorizontal className="h-4 w-4" />
                                  <span className="sr-only">Actions</span>
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end">
                                <DropdownMenuLabel>Actions</DropdownMenuLabel>
                                <DropdownMenuItem onClick={() => handleEditGig(gig)}>
                                  <Edit className="mr-2 h-4 w-4" />
                                  Edit
                                </DropdownMenuItem>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem 
                                  className="text-destructive focus:text-destructive" 
                                  onClick={() => handleDeleteGig(gig.id)}
                                >
                                  <Trash2 className="mr-2 h-4 w-4" />
                                  Delete
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
            </TabsContent>

            <TabsContent value="calendar" className="p-1">
              <div className="flex justify-center items-center py-12">
                <p className="text-muted-foreground">Calendar view coming soon...</p>
              </div>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>

      {isAddingGig && (
        <GigForm
          isOpen={isAddingGig}
          onClose={() => setIsAddingGig(false)}
          onSuccess={() => {
            setIsAddingGig(false);
            queryClient.invalidateQueries({ queryKey: ["/api/gigs"] });
            queryClient.invalidateQueries({ queryKey: ["/api/dashboard/stats"] });
          }}
        />
      )}

      {editingGig && (
        <GigForm
          isOpen={!!editingGig}
          gig={editingGig}
          onClose={() => setEditingGig(null)}
          onSuccess={() => {
            setEditingGig(null);
            queryClient.invalidateQueries({ queryKey: ["/api/gigs"] });
            queryClient.invalidateQueries({ queryKey: ["/api/dashboard/stats"] });
          }}
        />
      )}
    </Layout>
  );
}