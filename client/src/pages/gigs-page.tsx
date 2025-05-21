import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Link, useLocation } from "wouter";
import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { GigForm } from "@/components/gigs/gig-form";
import { Button } from "@/components/ui/button";
import { Plus, Calendar, Search, Filter, MoreHorizontal, MapPin, Clock, DollarSign, Trash2, Edit, ExternalLink } from "lucide-react";
import { Gig } from "@shared/schema";
import { formatDate } from "@/lib/utils/date-utils";
import { formatCurrency } from "@/lib/utils/currency-utils";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Skeleton } from "@/components/ui/skeleton";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";

export default function GigsPage() {
  const { toast } = useToast();
  const [isAddGigModalOpen, setIsAddGigModalOpen] = useState(false);
  const [editingGig, setEditingGig] = useState<Gig | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [filterStatus, setFilterStatus] = useState("all");
  const [filterDate, setFilterDate] = useState("all");
  const [gigToDelete, setGigToDelete] = useState<number | null>(null);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);

  // Fetch gigs
  const { data: gigs, isLoading, isError } = useQuery<Gig[]>({
    queryKey: ["/api/gigs"],
  });

  // Delete gig mutation
  const deleteGigMutation = useMutation({
    mutationFn: async (gigId: number) => {
      await apiRequest("DELETE", `/api/gigs/${gigId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/gigs"] });
      toast({
        title: "Gig deleted",
        description: "The gig has been deleted successfully.",
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: `Failed to delete gig: ${error.message}`,
        variant: "destructive",
      });
    },
  });

  // Handle gig deletion
  const handleDeleteGig = (gigId: number) => {
    setGigToDelete(gigId);
    setIsDeleteDialogOpen(true);
  };
  
  // Confirm deletion in the dialog
  const confirmDelete = () => {
    if (gigToDelete) {
      deleteGigMutation.mutate(gigToDelete);
      setGigToDelete(null);
      setIsDeleteDialogOpen(false);
    }
  };

  // Filter gigs
  const filteredGigs = gigs?.filter(gig => {
    // Search filter
    const matchesSearch = 
      searchQuery === "" || 
      gig.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      gig.venueName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (gig.city && gig.city.toLowerCase().includes(searchQuery.toLowerCase()));
    
    // Status filter
    const matchesStatus = 
      filterStatus === "all" || 
      gig.status === filterStatus;
    
    // Date filter
    let matchesDate = true;
    const gigDate = new Date(gig.date);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    if (filterDate === "upcoming") {
      matchesDate = gigDate >= today;
    } else if (filterDate === "past") {
      matchesDate = gigDate < today;
    } else if (filterDate === "thisMonth") {
      const currentMonth = today.getMonth();
      const currentYear = today.getFullYear();
      matchesDate = 
        gigDate.getMonth() === currentMonth && 
        gigDate.getFullYear() === currentYear;
    }
    
    return matchesSearch && matchesStatus && matchesDate;
  });

  // Process gigs into upcoming, pending, and past
  const upcomingGigs = filteredGigs?.filter(gig => new Date(gig.date) >= new Date()) || [];
  const pastGigs = filteredGigs?.filter(gig => new Date(gig.date) < new Date()) || [];

  // Sort gigs by date
  upcomingGigs.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
  pastGigs.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  // Render a gig card
  const renderGigCard = (gig: Gig) => {
    // Determine status badge styling
    const getBadgeVariant = () => {
      if (gig.status === 'confirmed') return 'default';
      if (gig.status === 'pending') return 'outline'; // We'll customize this with a class
      return 'destructive';
    };
    
    const getBadgeClass = () => {
      if (gig.status === 'confirmed') return 'bg-green-500';
      if (gig.status === 'pending') return 'bg-yellow-50 text-yellow-600 border-yellow-200';
      return '';
    };
    
    // Determine payment status display
    const paymentStatusDisplay = 
      gig.paymentStatus === 'fully_paid' ? 'Paid' :
      gig.paymentStatus === 'deposit_paid' ? 'Deposit Paid' : 'Not Paid';
    
    const handleCardClick = (e: React.MouseEvent, gigId: number) => {
      // Don't navigate if clicking on the dropdown menu or its children
      if ((e.target as HTMLElement).closest('.dropdown-menu-area')) {
        e.preventDefault();
        e.stopPropagation();
        return;
      }
      
      // Navigate to gig detail page
      window.location.href = `/gigs/${gigId}`;
    };
    
    return (
      <Card 
        key={gig.id} 
        className="hover:shadow-md transition-shadow cursor-pointer" 
        onClick={(e) => handleCardClick(e, gig.id)}
      >
        <CardContent className="p-6">
          <div className="flex flex-col md:flex-row justify-between">
            <div className="space-y-2">
              <div className="flex items-center">
                <h3 className="text-lg font-medium">{gig.title}</h3>
                <Link href={`/gigs/${gig.id}`} className="ml-2 text-primary hover:underline">
                  <ExternalLink className="h-3.5 w-3.5" />
                </Link>
              </div>
              
              <div className="flex flex-wrap gap-y-2">
                <div className="flex items-center text-muted-foreground text-sm mr-4">
                  <Calendar className="h-4 w-4 mr-1" />
                  {formatDate(gig.date)}
                </div>
                
                {gig.time && (
                  <div className="flex items-center text-muted-foreground text-sm mr-4">
                    <Clock className="h-4 w-4 mr-1" />
                    {gig.time}
                  </div>
                )}
                
                <div className="flex items-center text-muted-foreground text-sm">
                  <MapPin className="h-4 w-4 mr-1" />
                  {gig.city ? `${gig.city}, ${gig.country}` : gig.venueName}
                </div>
                
                {gig.amount && (
                  <div className="flex items-center text-muted-foreground text-sm ml-4">
                    <DollarSign className="h-4 w-4 mr-1" />
                    {formatCurrency(Number(gig.amount))}
                  </div>
                )}
              </div>
              
              <div className="flex flex-wrap gap-2 mt-2">
                <Badge 
                  variant={getBadgeVariant()}
                  className={getBadgeClass()}
                >
                  {gig.status ? (gig.status.charAt(0).toUpperCase() + gig.status.slice(1)) : 'Unknown'}
                </Badge>
                
                <Badge variant="outline">
                  {paymentStatusDisplay}
                </Badge>
                
                {gig.invoice && (
                  <Badge variant="outline" className="bg-blue-50 text-blue-600 border-blue-200">
                    Invoice Attached
                  </Badge>
                )}
              </div>
            </div>
            
            <div className="mt-4 md:mt-0 dropdown-menu-area">
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="icon" className="dropdown-menu-area">
                    <MoreHorizontal className="h-5 w-5" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem onClick={() => setEditingGig(gig)}>
                    <Edit className="h-4 w-4 mr-2" />
                    Edit
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link href={`/gigs/${gig.id}`}>
                      <ExternalLink className="h-4 w-4 mr-2" />
                      View Details
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem 
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      setGigToDelete(gig.id);
                      setIsDeleteDialogOpen(true);
                    }} 
                    className="text-destructive"
                  >
                    <Trash2 className="h-4 w-4 mr-2" />
                    Delete
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  };

  return (
    <DashboardLayout title="Gigs">
      {/* Header section with Add Gig button */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6">
        <h1 className="text-2xl font-semibold">Manage Your Gigs</h1>
        <Button 
          className="mt-4 md:mt-0" 
          onClick={() => setIsAddGigModalOpen(true)}
        >
          <Plus className="mr-2 h-4 w-4" /> Add New Gig
        </Button>
      </div>
      
      {/* Filters and Search */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
          <Input 
            placeholder="Search gigs..." 
            className="pl-9"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
        
        <Select 
          value={filterStatus} 
          onValueChange={setFilterStatus}
        >
          <SelectTrigger>
            <SelectValue placeholder="Filter by status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Statuses</SelectItem>
            <SelectItem value="confirmed">Confirmed</SelectItem>
            <SelectItem value="pending">Pending</SelectItem>
            <SelectItem value="cancelled">Cancelled</SelectItem>
          </SelectContent>
        </Select>
        
        <Select 
          value={filterDate} 
          onValueChange={setFilterDate}
        >
          <SelectTrigger>
            <SelectValue placeholder="Filter by date" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Dates</SelectItem>
            <SelectItem value="upcoming">Upcoming</SelectItem>
            <SelectItem value="past">Past</SelectItem>
            <SelectItem value="thisMonth">This Month</SelectItem>
          </SelectContent>
        </Select>
      </div>
      
      {/* Gigs Tabs */}
      <Tabs defaultValue="upcoming" className="mt-6">
        <TabsList className="mb-4">
          <TabsTrigger value="upcoming">Upcoming</TabsTrigger>
          <TabsTrigger value="past">Past</TabsTrigger>
        </TabsList>
        
        {/* Loading State */}
        {isLoading && (
          <div className="space-y-4">
            {[...Array(3)].map((_, i) => (
              <Card key={i}>
                <CardContent className="p-6">
                  <div className="flex justify-between">
                    <div className="space-y-2 w-full">
                      <Skeleton className="h-6 w-64" />
                      <div className="flex gap-4">
                        <Skeleton className="h-4 w-32" />
                        <Skeleton className="h-4 w-32" />
                      </div>
                      <div className="flex gap-2 mt-2">
                        <Skeleton className="h-5 w-20 rounded-full" />
                        <Skeleton className="h-5 w-24 rounded-full" />
                      </div>
                    </div>
                    <Skeleton className="h-10 w-10 rounded-md" />
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
        
        {/* Error State */}
        {isError && (
          <Alert variant="destructive" className="mb-6">
            <AlertDescription>
              There was an error loading your gigs. Please try again later.
            </AlertDescription>
          </Alert>
        )}
        
        {/* Upcoming Gigs */}
        <TabsContent value="upcoming" className="space-y-4">
          {!isLoading && upcomingGigs.length === 0 && (
            <div className="text-center py-12 bg-muted/30 rounded-lg">
              <Calendar className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
              <h3 className="text-lg font-medium mb-2">No upcoming gigs</h3>
              <p className="text-muted-foreground mb-4">You don't have any upcoming gigs scheduled.</p>
              <Button onClick={() => setIsAddGigModalOpen(true)}>
                <Plus className="mr-2 h-4 w-4" /> Add Your First Gig
              </Button>
            </div>
          )}
          
          {!isLoading && upcomingGigs.map(renderGigCard)}
        </TabsContent>
        
        {/* Past Gigs */}
        <TabsContent value="past" className="space-y-4">
          {!isLoading && pastGigs.length === 0 && (
            <div className="text-center py-12 bg-muted/30 rounded-lg">
              <Calendar className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
              <h3 className="text-lg font-medium mb-2">No past gigs</h3>
              <p className="text-muted-foreground mb-4">You don't have any past gigs recorded.</p>
            </div>
          )}
          
          {!isLoading && pastGigs.map(renderGigCard)}
        </TabsContent>
      </Tabs>
      
      {/* Add Gig Modal */}
      <Dialog open={isAddGigModalOpen} onOpenChange={setIsAddGigModalOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-xl font-semibold">Add New Gig</DialogTitle>
          </DialogHeader>
          <GigForm 
            onSuccess={() => setIsAddGigModalOpen(false)}
          />
        </DialogContent>
      </Dialog>
      
      {/* Edit Gig Modal */}
      <Dialog open={Boolean(editingGig)} onOpenChange={(open) => !open && setEditingGig(null)}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-xl font-semibold">Edit Gig</DialogTitle>
          </DialogHeader>
          {editingGig && (
            <GigForm 
              gig={editingGig}
              onSuccess={() => setEditingGig(null)}
            />
          )}
        </DialogContent>
      </Dialog>
      
      {/* Delete Confirmation Dialog */}
      <AlertDialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you sure?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete this gig. This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setGigToDelete(null)}>Cancel</AlertDialogCancel>
            <AlertDialogAction 
              onClick={confirmDelete}
              className="bg-red-600 hover:bg-red-700"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </DashboardLayout>
  );
}
