import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Link, useLocation } from "wouter";
import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { GigForm } from "@/components/gigs/gig-form";
import { Button } from "@/components/ui/button";
import { Plus, Calendar, Search, Filter, MoreHorizontal, MapPin, Clock, DollarSign, Trash2, Edit, ExternalLink, Music, Eye } from "lucide-react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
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
import { useMediaQuery } from "@/hooks/use-media-query";
import { MobileGigForm } from "@/components/gigs/mobile-gig-form";

export default function GigsPage() {
  const { toast } = useToast();
  const [isAddGigModalOpen, setIsAddGigModalOpen] = useState(false);
  const [editingGig, setEditingGig] = useState<Gig | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [filterStatus, setFilterStatus] = useState("all");
  const [filterDate, setFilterDate] = useState("all");
  const [gigToDelete, setGigToDelete] = useState<number | null>(null);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const isMobile = useMediaQuery("(max-width: 768px)");

  // Fetch all member payments for "members owed" indicator
  const { data: allBandPayments = [] } = useQuery<{ id: number; gigId: number; isPaid: boolean; computedAmount: number }[]>({
    queryKey: ["/api/band-member-payments"],
  });

  // Build per-gig map of unpaid member count + total owed
  const unpaidByGig = allBandPayments.reduce<Record<number, { count: number; total: number }>>((acc, p) => {
    if (!p.isPaid) {
      if (!acc[p.gigId]) acc[p.gigId] = { count: 0, total: 0 };
      acc[p.gigId].count += 1;
      acc[p.gigId].total += p.computedAmount ?? 0;
    }
    return acc;
  }, {});

  // Fetch gigs with explicit queryFn
  const { data: gigs, isLoading, isError, error, refetch } = useQuery<Gig[]>({
    queryKey: ["/api/gigs"],
    queryFn: async () => {
      console.log("Fetching gigs from /api/gigs");
      const res = await fetch("/api/gigs", {
        credentials: "include",
      });
      
      if (!res.ok) {
        console.error(`Failed to fetch gigs: ${res.status} ${res.statusText}`);
        throw new Error(`Failed to load gigs: ${res.status}`);
      }
      
      const data = await res.json();
      console.log("Successfully fetched gigs:", data.length);
      return data;
    },
    staleTime: 0, // Always consider data stale so invalidation works
    refetchOnWindowFocus: false,
    retry: 1,
  });

  // Track which gigs are being deleted to prevent multiple attempts
  const [deletingGigs, setDeletingGigs] = useState<Set<number>>(new Set());
  
  // Track which dropdown menus are open to manage state properly
  const [openDropdowns, setOpenDropdowns] = useState<Set<number>>(new Set());

  // Delete gig mutation
  const deleteGigMutation = useMutation({
    mutationFn: async (gigId: number) => {
      const response = await apiRequest("DELETE", `/api/gigs/${gigId}`);
      if (!response.ok) {
        const errorText = response.status === 404 ? "Gig not found or already deleted" : `Failed to delete gig: ${response.status}`;
        throw new Error(errorText);
      }
      return gigId;
    },
    onMutate: async (gigId: number) => {
      // Mark gig as being deleted for UI feedback immediately
      setDeletingGigs(prev => {
        const newSet = new Set(prev);
        newSet.add(gigId);
        return newSet;
      });

      console.log("Starting deletion for gig ID:", gigId);
      return { gigId };
    },
    onError: (err, gigId) => {
      console.log("Deletion error for gig ID:", gigId, "error:", err.message);
      
      // Remove from deleting set
      setDeletingGigs(prev => {
        const newSet = new Set(prev);
        newSet.delete(gigId);
        return newSet;
      });
      
      // For 404 errors (already deleted), show success message
      if (err.message.includes("404") || err.message.includes("not found")) {
        toast({
          title: "Gig deleted",
          description: "The gig has been deleted successfully.",
        });
        // Force immediate refetch to sync with server
        console.log("Forcing refetch after 404 deletion");
        refetch();
      } else {
        toast({
          title: "Error",
          description: err.message,
          variant: "destructive",
        });
      }
    },
    onSuccess: (gigId) => {
      console.log("Deletion successful for gig ID:", gigId);
      
      // Remove from deleting set
      setDeletingGigs(prev => {
        const newSet = new Set(prev);
        newSet.delete(gigId);
        return newSet;
      });

      // Force immediate refetch to show updated list
      console.log("Forcing refetch after successful deletion");
      refetch();
      queryClient.invalidateQueries({ queryKey: ["/api/stats"], refetchType: 'active' });

      toast({
        title: "Gig deleted",
        description: "The gig has been deleted successfully.",
      });
    },
  });

  // Handle gig deletion
  const handleDeleteGig = (gigId: number) => {
    // Close the dropdown menu immediately
    setOpenDropdowns(prev => {
      const newSet = new Set(prev);
      newSet.delete(gigId);
      return newSet;
    });
    
    setGigToDelete(gigId);
    setIsDeleteDialogOpen(true);
  };

  // Confirm deletion in the dialog
  const confirmDelete = () => {
    if (gigToDelete) {
      // Close dialog immediately and trigger the deletion
      setIsDeleteDialogOpen(false);
      const gigIdToDelete = gigToDelete;
      setGigToDelete(null);
      
      // Trigger the mutation which will handle optimistic updates
      deleteGigMutation.mutate(gigIdToDelete);
    }
  };

  const handleSuccess = async () => {
    // Close the modal - this will be called by the gig form after invoice dialog actions
    setIsAddGigModalOpen(false);
    setEditingGig(null);
    // Force immediate refetch of gigs to ensure new gigs appear
    console.log("Forcing refetch after gig creation success");
    await refetch();
    queryClient.invalidateQueries({ queryKey: ["/api/stats"], refetchType: 'active' });
  };

  const handleMobileSubmit = async (data: any) => {
    try {
      const gigData = {
        ...data,
        time: data.time || null,
        notes: data.notes || null,
      };

      const res = await apiRequest("POST", "/api/gigs", gigData);
      
      // Check if the request was successful
      if (!res.ok) {
        const errorData = await res.json();
        
        // Handle gig limit error specifically
        if (res.status === 403 && errorData.error === "Gig limit reached") {
          toast({
            title: "Gig Limit Reached",
            description: errorData.message || "You've reached your gig limit. Please upgrade to add more gigs.",
            variant: "destructive",
          });
          return;
        }
        
        // Handle other errors
        throw new Error(errorData.message || "Failed to create gig");
      }
      
      const result = await res.json();

      // Force immediate refetch to ensure new gigs appear
      console.log("Forcing refetch after mobile gig creation");
      refetch();
      queryClient.invalidateQueries({ queryKey: ["/api/stats"], refetchType: 'active' });

      toast({
        title: "Success!",
        description: "Gig created successfully.",
      });

      setIsAddGigModalOpen(false);
    } catch (error) {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to create gig. Please try again.",
        variant: "destructive",
      });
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
    gigDate.setHours(0, 0, 0, 0); // Reset time for fair comparison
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

  // Process gigs into upcoming and past
  const today = new Date();
  today.setHours(0, 0, 0, 0); // Reset time to start of day for fair comparison
  
  const upcomingGigs = filteredGigs?.filter(gig => {
    const gigDate = new Date(gig.date);
    gigDate.setHours(0, 0, 0, 0); // Reset time to start of day
    return gigDate >= today;
  }) || [];
  
  const pastGigs = filteredGigs?.filter(gig => {
    const gigDate = new Date(gig.date);
    gigDate.setHours(0, 0, 0, 0); // Reset time to start of day
    return gigDate < today;
  }) || [];

  // Sort gigs by date
  upcomingGigs.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
  pastGigs.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  // Render compact table row for gigs
  const renderGigTableRow = (gig: Gig) => {
    // Determine status badge styling
    const getBadgeVariant = () => {
      if (gig.status === 'confirmed') return 'default';
      if (gig.status === 'cancelled') return 'outline';
      return 'outline'; // Use outline for all except confirmed to let custom colors show
    };

    const getBadgeClass = () => {
      switch (gig.status) {
        case 'enquiry':
          return 'bg-muted text-foreground border-border hover:bg-muted/70';
        case 'offer_made':
          return 'bg-orange-100 text-orange-700 border-orange-300 hover:bg-orange-200';
        case 'offer_accepted':
          return 'bg-blue-100 text-blue-700 border-blue-300 hover:bg-blue-200';
        case 'pending_confirmation':
          return 'bg-yellow-100 text-yellow-700 border-yellow-300 hover:bg-yellow-200';
        case 'pending_members':
          return 'bg-purple-100 text-purple-700 border-purple-300 hover:bg-purple-200';
        case 'awaiting_confirmation':
          return 'bg-amber-100 text-amber-700 border-amber-300 hover:bg-amber-200';
        case 'confirmed':
          return 'bg-green-500 hover:bg-green-600 text-white border-green-500';
        case 'cancelled':
          return 'bg-red-100 text-red-700 border-red-300 hover:bg-red-200';
        case 'quote_sent':
          return 'bg-cyan-100 text-cyan-700 border-cyan-300 hover:bg-cyan-200';
        default:
          return 'bg-muted text-foreground border-border hover:bg-muted/70';
      }
    };

    // Determine payment status display
    const paymentStatusDisplay = 
      gig.paymentStatus === 'fully_paid' ? 'Paid' :
      gig.paymentStatus === 'deposit_paid' ? 'Deposit Paid' : 'Not Paid';

    const getPaymentBadgeClass = () => {
      if (gig.paymentStatus === 'fully_paid') return 'bg-green-100 text-green-700 border-green-300 hover:bg-green-200';
      if (gig.paymentStatus === 'deposit_paid') return 'bg-blue-100 text-blue-700 border-blue-300 hover:bg-blue-200';
      return 'bg-red-100 text-red-700 border-red-300 hover:bg-red-200';
    };

    return (
      <TableRow key={gig.id} className="hover:bg-muted">
        <TableCell className="font-medium">
          <Badge 
            variant={getBadgeVariant()}
            className={`inline-flex items-center rounded-full border font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 text-xs px-2 py-1 text-center ${getBadgeClass()}`}
          >
            {gig.status ? (
              gig.status === 'offer_made' ? 'Offer Made' :
              gig.status === 'offer_accepted' ? 'Offer Accepted' :
              gig.status === 'pending_confirmation' ? 'Pending Confirmation' :
              gig.status === 'pending_members' ? 'Pending Members' :
              gig.status === 'awaiting_confirmation' ? 'Awaiting Confirmation' :
              gig.status === 'quote_sent' ? 'Quote Sent' :
              (gig.status.charAt(0).toUpperCase() + gig.status.slice(1))
            ) : 'Unknown'}
          </Badge>
        </TableCell>
        <TableCell>
          <div className="text-sm text-foreground font-medium">
            {formatDate(gig.date)}
          </div>
          {gig.time && (
            <div className="text-xs text-muted-foreground">
              {gig.time}
              {gig.endTime && ` - ${gig.endTime}`}
            </div>
          )}
        </TableCell>
        <TableCell>
          <Link href={`/gigs/${gig.id}`}>
            <div className="text-sm max-w-[200px] truncate hover:text-primary cursor-pointer transition-colors text-[#337ab7] font-semibold">
              {gig.title}
            </div>
          </Link>
          <div className="text-xs text-muted-foreground max-w-[200px] truncate">
            {gig.venueName}
          </div>
          {unpaidByGig[gig.id] && (
            <div className="mt-1">
              <span className="inline-flex items-center text-xs bg-orange-100 text-orange-700 border border-orange-300 rounded-full px-2 py-0.5">
                {unpaidByGig[gig.id].count} member{unpaidByGig[gig.id].count !== 1 ? 's' : ''} owed
              </span>
            </div>
          )}
        </TableCell>
        <TableCell>
          <div className="text-sm text-foreground">
            {gig.city ? `${gig.city}, ${gig.country}` : '-'}
          </div>
        </TableCell>
        <TableCell>
          <div className="text-sm font-medium text-foreground">
            {gig.amount ? formatCurrency(Number(gig.amount)) : '-'}
          </div>
        </TableCell>
        <TableCell>
          <Badge variant="outline" className={`inline-flex items-center rounded-full border font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 text-xs px-2 py-1 text-center ${getPaymentBadgeClass()}`}>
            {paymentStatusDisplay}
          </Badge>
        </TableCell>
        <TableCell>
          <div className="flex items-center gap-2">
            <Link href={`/gigs/${gig.id}`}>
              <Button 
                variant="ghost" 
                size="icon" 
                className="h-8 w-8"
                title="View gig details"
              >
                <Eye className="h-4 w-4" />
              </Button>
            </Link>
            <Button 
              variant="ghost" 
              size="icon" 
              className={`h-8 w-8 text-destructive hover:text-destructive hover:bg-destructive/10 ${deletingGigs.has(gig.id) ? 'opacity-50 cursor-not-allowed' : ''}`}
              disabled={deletingGigs.has(gig.id)}
              title={deletingGigs.has(gig.id) ? 'Deleting...' : 'Delete gig'}
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                if (!deletingGigs.has(gig.id)) {
                  handleDeleteGig(gig.id);
                }
              }}
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        </TableCell>
      </TableRow>
    );
  };

  // Render a mobile-first gig card
  const renderMobileGigCard = (gig: Gig) => {
    // Determine status badge styling
    const getBadgeVariant = () => {
      if (gig.status === 'confirmed') return 'default';
      if (gig.status === 'cancelled') return 'outline';
      return 'outline'; // Use outline for all except confirmed to let custom colors show
    };

    const getBadgeClass = () => {
      switch (gig.status) {
        case 'enquiry':
          return 'bg-muted text-foreground border-border hover:bg-muted/70';
        case 'offer_made':
          return 'bg-orange-100 text-orange-700 border-orange-300 hover:bg-orange-200';
        case 'offer_accepted':
          return 'bg-blue-100 text-blue-700 border-blue-300 hover:bg-blue-200';
        case 'pending_confirmation':
          return 'bg-yellow-100 text-yellow-700 border-yellow-300 hover:bg-yellow-200';
        case 'pending_members':
          return 'bg-purple-100 text-purple-700 border-purple-300 hover:bg-purple-200';
        case 'awaiting_confirmation':
          return 'bg-amber-100 text-amber-700 border-amber-300 hover:bg-amber-200';
        case 'confirmed':
          return 'bg-green-500 hover:bg-green-600 text-white border-green-500';
        case 'cancelled':
          return 'bg-red-100 text-red-700 border-red-300 hover:bg-red-200';
        case 'quote_sent':
          return 'bg-cyan-100 text-cyan-700 border-cyan-300 hover:bg-cyan-200';
        default:
          return 'bg-muted text-foreground border-border hover:bg-muted/70';
      }
    };

    // Determine payment status display
    const paymentStatusDisplay = 
      gig.paymentStatus === 'fully_paid' ? 'Paid' :
      gig.paymentStatus === 'deposit_paid' ? 'Deposit Paid' : 'Not Paid';

    const getPaymentBadgeClass = () => {
      if (gig.paymentStatus === 'fully_paid') return 'bg-green-100 text-green-700 border-green-300 hover:bg-green-200';
      if (gig.paymentStatus === 'deposit_paid') return 'bg-blue-100 text-blue-700 border-blue-300 hover:bg-blue-200';
      return 'bg-red-100 text-red-700 border-red-300 hover:bg-red-200';
    };

    return (
      <Card 
        key={gig.id} 
        className="hover:shadow-lg transition-all duration-200 border-l-4 border-l-primary" 
      >
        <CardContent className="p-5">
          {/* Header with title and menu */}
          <div className="flex items-start justify-between mb-4">
            <div className="flex-1 min-w-0">
              <Link href={`/gigs/${gig.id}`}>
                <h3 className="text-lg font-semibold text-foreground truncate hover:text-primary cursor-pointer transition-colors">
                  {gig.title}
                </h3>
              </Link>
              <p className="text-sm text-muted-foreground mt-1 truncate">
                {gig.venueName}
              </p>
              {unpaidByGig[gig.id] && (
                <span className="inline-flex items-center mt-1 text-xs bg-orange-100 text-orange-700 border border-orange-300 rounded-full px-2 py-0.5">
                  {unpaidByGig[gig.id].count} member{unpaidByGig[gig.id].count !== 1 ? 's' : ''} owed
                </span>
              )}
            </div>

            <div className="dropdown-menu-area ml-2">
              <DropdownMenu 
                open={openDropdowns.has(gig.id)} 
                onOpenChange={(open) => {
                  setOpenDropdowns(prev => {
                    const newSet = new Set(prev);
                    if (open) {
                      newSet.add(gig.id);
                    } else {
                      newSet.delete(gig.id);
                    }
                    return newSet;
                  });
                }}
              >
                <DropdownMenuTrigger asChild>
                  <Button 
                    variant="ghost" 
                    size="icon" 
                    className="h-8 w-8 dropdown-menu-area"
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                    }}
                  >
                    <MoreHorizontal className="h-4 w-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem asChild>
                    <Link href={`/gigs/${gig.id}`}>
                      <Eye className="h-4 w-4 mr-2" />
                      View
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem 
                    className={`text-destructive ${deletingGigs.has(gig.id) ? 'opacity-50 cursor-not-allowed' : ''}`}
                    disabled={deletingGigs.has(gig.id)}
                    onSelect={(event) => {
                      event.preventDefault();
                      if (!deletingGigs.has(gig.id)) {
                        handleDeleteGig(gig.id);
                      }
                    }}
                  >
                    <Trash2 className="h-4 w-4 mr-2" />
                    {deletingGigs.has(gig.id) ? 'Deleting...' : 'Delete'}
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>

          {/* Date and time */}
          <div className="flex items-center text-muted-foreground mb-3">
            <Calendar className="h-4 w-4 mr-2 flex-shrink-0" />
            <span className="text-sm">
              {formatDate(gig.date)}
              {gig.time && ` • ${gig.time}`}
            </span>
          </div>

          {/* Location */}
          <div className="flex items-center text-muted-foreground mb-4">
            <MapPin className="h-4 w-4 mr-2 flex-shrink-0" />
            <span className="text-sm truncate">
              {gig.city ? `${gig.city}, ${gig.country}` : gig.venueName}
            </span>
          </div>

          {/* Amount (if available) */}
          {gig.amount && (
            <div className="flex items-center text-foreground mb-4">
              <DollarSign className="h-4 w-4 mr-2 flex-shrink-0" />
              <span className="text-lg font-semibold">
                {formatCurrency(Number(gig.amount))}
              </span>
            </div>
          )}

          {/* Status badges */}
          <div className="flex flex-wrap gap-2">
            <Badge 
              variant={getBadgeVariant()}
              className={getBadgeClass()}
            >
              {gig.status ? (
                gig.status === 'offer_made' ? 'Offer Made' :
                gig.status === 'offer_accepted' ? 'Offer Accepted' :
                gig.status === 'pending_confirmation' ? 'Pending Confirmation' :
                gig.status === 'pending_members' ? 'Pending Members' :
                gig.status === 'awaiting_confirmation' ? 'Awaiting Confirmation' :
                gig.status === 'quote_sent' ? 'Quote Sent' :
                (gig.status.charAt(0).toUpperCase() + gig.status.slice(1))
              ) : 'Unknown'}
            </Badge>

            <Badge variant="outline" className={getPaymentBadgeClass()}>
              {paymentStatusDisplay}
            </Badge>

            {gig.invoice && (
              <Badge variant="outline" className="bg-blue-50 text-blue-600 border-blue-200">
                Invoice
              </Badge>
            )}
          </div>
        </CardContent>
      </Card>
    );
  };

  return (
    <DashboardLayout title="Gigs">
      {/* Mobile-first header */}
      <div className="mb-6">
        <div className="flex items-center justify-between mb-4">
          <h1 className="text-2xl font-bold text-foreground">Your Gigs</h1>
          <Button 
            size="lg"
            className="h-12 px-6 rounded-full shadow-lg"
            onClick={() => setIsAddGigModalOpen(true)}
          >
            <Plus className="mr-2 h-5 w-5" /> 
            <span className="hidden sm:inline">Add Gig</span>
            <span className="sm:hidden">Add</span>
          </Button>
        </div>

        {/* Summary stats */}
        <div className="grid grid-cols-2 gap-4 mb-6">
          <Card className="bg-gradient-to-r from-blue-500 to-purple-600 text-white">
            <CardContent className="p-4">
              <div className="flex items-center">
                <Music className="h-6 w-6 mr-2" />
                <div>
                  <p className="text-sm opacity-90">Upcoming</p>
                  <p className="text-2xl font-bold">{upcomingGigs.length}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-r from-green-500 to-emerald-600 text-white">
            <CardContent className="p-4">
              <div className="flex items-center">
                <DollarSign className="h-6 w-6 mr-2" />
                <div>
                  <p className="text-sm opacity-90">Total Value</p>
                  <p className="text-2xl font-bold">
                    {formatCurrency(
                      upcomingGigs.reduce((sum, gig) => sum + (Number(gig.amount) || 0), 0)
                    )}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Search and Filters */}
      <div className="space-y-3 mb-6">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
          <Input 
            placeholder="Search gigs..." 
            className="pl-10 h-12 rounded-full"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <Select 
            value={filterStatus} 
            onValueChange={setFilterStatus}
          >
            <SelectTrigger className="h-12 rounded-full">
              <SelectValue placeholder="All Statuses" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Statuses</SelectItem>
              <SelectItem value="enquiry">Enquiry</SelectItem>
              <SelectItem value="quote_sent">Quote Sent</SelectItem>
              <SelectItem value="offer_made">Offer Made</SelectItem>
              <SelectItem value="offer_accepted">Offer Accepted</SelectItem>
              <SelectItem value="pending_confirmation">Pending Confirmation</SelectItem>
              <SelectItem value="pending_members">Pending Members</SelectItem>
              <SelectItem value="awaiting_confirmation">Awaiting Confirmation</SelectItem>
              <SelectItem value="confirmed">Confirmed</SelectItem>
              <SelectItem value="cancelled">Cancelled</SelectItem>
            </SelectContent>
          </Select>

          <Select 
            value={filterDate} 
            onValueChange={setFilterDate}
          >
            <SelectTrigger className="h-12 rounded-full">
              <SelectValue placeholder="All Dates" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Dates</SelectItem>
              <SelectItem value="upcoming">Upcoming</SelectItem>
              <SelectItem value="past">Past</SelectItem>
              <SelectItem value="thisMonth">This Month</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Gigs Tabs */}
      <Tabs defaultValue="upcoming" className="mt-6">
        <TabsList className="grid w-full grid-cols-2 mb-6 h-12 rounded-full">
          <TabsTrigger value="upcoming" className="h-10 rounded-full">
            Upcoming ({upcomingGigs.length})
          </TabsTrigger>
          <TabsTrigger value="past" className="h-10 rounded-full">
            Past ({pastGigs.length})
          </TabsTrigger>
        </TabsList>

        {/* Loading State */}
        {isLoading && (
          <div className="bg-card rounded-lg border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Status</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>Event</TableHead>
                  <TableHead>Location</TableHead>
                  <TableHead>Fee</TableHead>
                  <TableHead>Payment</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {[...Array(5)].map((_, i) => (
                  <TableRow key={i}>
                    <TableCell><Skeleton className="h-6 w-16 rounded-full" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-20" /></TableCell>
                    <TableCell>
                      <Skeleton className="h-4 w-32 mb-1" />
                      <Skeleton className="h-3 w-24" />
                    </TableCell>
                    <TableCell><Skeleton className="h-4 w-24" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-16" /></TableCell>
                    <TableCell><Skeleton className="h-6 w-16 rounded-full" /></TableCell>
                    <TableCell><Skeleton className="h-8 w-8 rounded" /></TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}

        {/* Upcoming Gigs */}
        <TabsContent value="upcoming">
          {isError && (
            <Alert variant="destructive" className="mb-6">
              <AlertDescription>
                There was an error loading your gigs. Please try again later.
              </AlertDescription>
            </Alert>
          )}
          
          {!isLoading && !isError && upcomingGigs.length === 0 && (
            <div className="text-center py-16 bg-gradient-to-b from-blue-50 to-white rounded-2xl">
              <div className="w-16 h-16 mx-auto mb-5 bg-blue-100 rounded-full flex items-center justify-center">
                <Music className="h-8 w-8 text-blue-600" />
              </div>
              <h3 className="text-xl font-semibold mb-2 text-foreground">No upcoming gigs yet</h3>
              <p className="text-muted-foreground mb-6 max-w-xs mx-auto text-sm leading-relaxed">
                Log your first booking to start tracking your schedule, fees, and payments all in one place.
              </p>
              <Button
                size="lg"
                className="rounded-full px-8 shadow-md"
                onClick={() => setIsAddGigModalOpen(true)}
              >
                <Plus className="mr-2 h-5 w-5" /> Add Your First Gig
              </Button>
            </div>
          )}

          {!isLoading && !isError && upcomingGigs.length > 0 && (
            <div className="bg-card rounded-lg border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Status</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead>Event</TableHead>
                    <TableHead>Location</TableHead>
                    <TableHead>Fee</TableHead>
                    <TableHead>Payment</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {upcomingGigs.map(renderGigTableRow)}
                </TableBody>
              </Table>
            </div>
          )}
        </TabsContent>

        {/* Past Gigs */}
        <TabsContent value="past">
          {isError && (
            <Alert variant="destructive" className="mb-6">
              <AlertDescription>
                There was an error loading your gigs. Please try again later.
              </AlertDescription>
            </Alert>
          )}
          
          {!isLoading && !isError && pastGigs.length === 0 && (
            <div className="text-center py-16 bg-gradient-to-b from-muted/50 to-card rounded-2xl">
              <div className="w-16 h-16 mx-auto mb-5 bg-muted rounded-full flex items-center justify-center">
                <Calendar className="h-8 w-8 text-muted-foreground" />
              </div>
              <h3 className="text-xl font-semibold mb-2 text-foreground">No past gigs yet</h3>
              <p className="text-muted-foreground max-w-xs mx-auto text-sm leading-relaxed">
                Your performance history will show up here once you've wrapped a few gigs. Keep going!
              </p>
            </div>
          )}

          {!isLoading && !isError && pastGigs.length > 0 && (
            <div className="bg-card rounded-lg border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Status</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead>Event</TableHead>
                    <TableHead>Location</TableHead>
                    <TableHead>Fee</TableHead>
                    <TableHead>Payment</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {pastGigs.map(renderGigTableRow)}
                </TableBody>
              </Table>
            </div>
          )}
        </TabsContent>
      </Tabs>

      {/* Add Gig Modal */}
      <Dialog open={isAddGigModalOpen} onOpenChange={setIsAddGigModalOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-xl font-semibold">Add New Gig</DialogTitle>
          </DialogHeader>
            {isMobile ? (
              <MobileGigForm
                open={isAddGigModalOpen}
                onOpenChange={setIsAddGigModalOpen}
                onSubmit={handleMobileSubmit}
              />
            ) : (
              <GigForm
                onSuccess={handleSuccess}
              />
            )}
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