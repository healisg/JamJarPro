import { useQuery, useQueryClient, useMutation } from '@tanstack/react-query';
import { useParams } from 'wouter';
import { getQueryFn, queryClient, apiRequest } from '@/lib/queryClient';
import { Gig, insertInvoiceSchema, PaymentMethod } from '@shared/schema';
import { Card, CardContent } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { formatCurrency, getPaymentStatusColor } from '@/lib/utils';
import { 
  CalendarIcon, 
  ClockIcon, 
  MapPinIcon, 
  DollarSignIcon,
  UsersIcon,
  WrenchIcon,
  MusicIcon,
  UserIcon,
  MessageSquareIcon,
  ArrowLeftIcon,
  EditIcon
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useLocation } from 'wouter';
import { useState } from 'react';
import { GigForm } from '@/components/gigs/gig-form';
import { DashboardLayout } from '@/components/layout/dashboard-layout';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useToast } from '@/hooks/use-toast';
import { format } from 'date-fns';
import type { z } from 'zod';

// Import tab components
import { GigOverviewTab } from '@/components/gigs/tabs/gig-overview-tab';
import { BandMembersTab } from '@/components/gigs/tabs/band-members-tab';
import { BudgetPaymentsTab } from '@/components/gigs/tabs/budget-payments-tab';
import { GearSetupTab } from '@/components/gigs/tabs/gear-setup-tab';
import { PlaylistTab } from '@/components/gigs/tabs/playlist-tab';
import { ClientDetailsTab } from '@/components/gigs/tabs/client-details-tab';
import { MessagesTab } from '@/components/gigs/tabs/messages-tab';

type InvoiceFormData = z.infer<typeof insertInvoiceSchema>;

export default function GigDetailNew() {
  const params = useParams();
  const [, navigate] = useLocation();
  const qc = useQueryClient();
  const gigId = parseInt(params.id || '0');
  const [isEditGigOpen, setIsEditGigOpen] = useState(false);
  const [isInvoiceDialogOpen, setIsInvoiceDialogOpen] = useState(false);
  const { toast } = useToast();

  const { data: gig, isLoading, error } = useQuery<Gig>({
    queryKey: ['/api/gigs', gigId],
    queryFn: getQueryFn({ on401: 'throw' }),
    enabled: !!gigId && !isNaN(gigId),
  });

  const { data: paymentMethods = [], isLoading: pmLoading, refetch: refetchPaymentMethods } = useQuery<PaymentMethod[]>({
    queryKey: ['/api/payment-methods'],
    staleTime: 0,
    refetchOnMount: "always",
    gcTime: 0,
  });

  const defaultPaymentMethod = paymentMethods.find(pm => pm.isDefault);

  const form = useForm<InvoiceFormData>({
    resolver: zodResolver(insertInvoiceSchema),
    defaultValues: {
      clientName: gig?.venueName || "",
      clientEmail: "",
      clientAddress: gig?.venueAddress || "",
      clientPhone: "",
      issueDate: format(new Date(), "yyyy-MM-dd"),
      dueDate: format(new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), "yyyy-MM-dd"),
      amount: gig?.amount ? Number(gig.amount) : 0,
      taxAmount: 0,
      paymentTerms: "Net 30",
      notes: gig ? `Invoice for performance: ${gig.title}` : "",
      status: "draft",
      gigId: gigId || null,
      paymentMethodId: defaultPaymentMethod?.id || null,
    },
  });

  const createInvoiceMutation = useMutation({
    mutationFn: (data: InvoiceFormData) => apiRequest("POST", "/api/invoices", data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/invoices"] });
      setIsInvoiceDialogOpen(false);
      form.reset();
      toast({
        title: "Success",
        description: "Invoice created successfully",
      });
    },
    onError: (error: any) => {
      toast({
        variant: "destructive",
        title: "Error",
        description: error.message || "Failed to create invoice",
      });
    },
  });

  const handleCreateInvoice = async () => {
    if (gig) {
      // Refetch payment methods to ensure we have the latest data
      const { data: freshPaymentMethods } = await refetchPaymentMethods();
      const defaultPm = freshPaymentMethods?.find(pm => pm.isDefault);
      form.reset({
        clientName: gig.venueName || "",
        clientEmail: "",
        clientAddress: gig.venueAddress || "",
        clientPhone: "",
        issueDate: format(new Date(), "yyyy-MM-dd"),
        dueDate: format(new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), "yyyy-MM-dd"),
        amount: gig.amount ? Number(gig.amount) : 0,
        taxAmount: 0,
        paymentTerms: "Net 30",
        notes: `Invoice for performance: ${gig.title}`,
        status: "draft",
        gigId: gigId,
        paymentMethodId: defaultPm?.id || null,
      });
      setIsInvoiceDialogOpen(true);
    }
  };

  const handleCreateQuote = () => {
    if (gig) {
      const params = new URLSearchParams({
        tab: "quotes",
        gigId: String(gigId),
        gigTitle: gig.title || "",
        clientName: gig.venueName || "",
        clientEmail: "",
      });
      navigate(`/documents?${params.toString()}`);
    }
  };

  const onInvoiceSubmit = (data: InvoiceFormData) => {
    createInvoiceMutation.mutate(data);
  };

  if (isLoading) {
    return (
      <DashboardLayout title="Gig Details">
        <div className="container mx-auto px-4 py-8">
          <div className="mb-6">
            <Skeleton className="h-8 w-48" />
            <Skeleton className="h-4 w-32 mt-2" />
          </div>
          <Skeleton className="h-96 w-full" />
        </div>
      </DashboardLayout>
    );
  }

  if (error || !gig) {
    return (
      <DashboardLayout title="Gig Not Found">
        <div className="container mx-auto px-4 py-8">
          <div className="text-center">
            <h1 className="text-2xl font-bold text-foreground mb-4">Gig Not Found</h1>
            <p className="text-muted-foreground mb-4">
              The gig you're looking for doesn't exist or you don't have access to it.
            </p>
            <Button onClick={() => navigate('/gigs')}>
              <ArrowLeftIcon className="h-4 w-4 mr-2" />
              Back to Gigs
            </Button>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  const formattedDate = new Date(gig.date).toLocaleDateString('en-GB', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });

  const formattedEndDate = gig.endDate ? new Date(gig.endDate).toLocaleDateString('en-GB', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  }) : null;

  const dateRangeText = formattedEndDate && formattedDate !== formattedEndDate 
    ? `${formattedDate} - ${formattedEndDate}`
    : formattedDate;

  return (
    <DashboardLayout title={gig.title || "Gig Details"}>
      <div className="container mx-auto px-4 py-8">
      {/* Header with Back Button */}
      <div className="mb-6">
        <Button 
          variant="ghost" 
          onClick={() => navigate('/gigs')}
          className="mb-4 -ml-2 hover:bg-muted rounded-full"
          data-testid="button-back"
        >
          <ArrowLeftIcon className="h-4 w-4 mr-2" />
          Back to Gigs
        </Button>
        
        <div className="flex items-start justify-between">
          <div>
            <h1 className="text-3xl font-bold text-foreground mb-2" data-testid="text-gig-title">{gig.title}</h1>
            <p className="text-lg text-muted-foreground" data-testid="text-gig-date">{dateRangeText}</p>
          </div>
          <Button 
            onClick={() => setIsEditGigOpen(true)}
            className="rounded-full shadow-lg"
            data-testid="button-edit-gig"
          >
            <EditIcon className="h-4 w-4 mr-2" />
            Edit Gig
          </Button>
        </div>
      </div>

      {/* Vibrant Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <Card className="bg-gradient-to-r from-blue-500 to-purple-600 text-white border-0 shadow-lg">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm opacity-90 mb-1">Status</p>
                <p className="text-2xl font-bold capitalize">
                  {gig.status === 'offer_made' ? 'Offer Made' :
                   gig.status === 'offer_accepted' ? 'Offer Accepted' :
                   gig.status === 'pending_confirmation' ? 'Pending Confirmation' :
                   gig.status === 'pending_members' ? 'Pending Members' :
                   gig.status === 'awaiting_confirmation' ? 'Awaiting Confirmation' :
                   (gig.status || 'Unknown')}
                </p>
              </div>
              <CalendarIcon className="h-10 w-10 opacity-80" />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-r from-green-500 to-emerald-600 text-white border-0 shadow-lg">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm opacity-90 mb-1">Gig Fee</p>
                <p className="text-2xl font-bold">
                  {gig.amount ? formatCurrency(Number(gig.amount)) : '-'}
                </p>
              </div>
              <DollarSignIcon className="h-10 w-10 opacity-80" />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-r from-orange-500 to-pink-600 text-white border-0 shadow-lg">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm opacity-90 mb-1">Payment Status</p>
                <p className="text-2xl font-bold">
                  {gig.paymentStatus === 'not_paid' ? 'Not Paid' : 
                   gig.paymentStatus === 'deposit_paid' ? 'Deposit Paid' : 
                   gig.paymentStatus === 'fully_paid' ? 'Fully Paid' : 'Unknown'}
                </p>
              </div>
              <DollarSignIcon className="h-10 w-10 opacity-80" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Tabbed Interface with Rounded Styling */}
      <Tabs defaultValue="overview" className="w-full">
        <TabsList className="grid w-full grid-cols-7 h-12 bg-muted rounded-full p-1">
          <TabsTrigger value="overview" className="flex items-center space-x-1 rounded-full data-[state=active]:bg-card data-[state=active]:shadow-sm" data-testid="tab-overview">
            <CalendarIcon className="h-4 w-4" />
            <span className="hidden sm:inline">Overview</span>
          </TabsTrigger>
          <TabsTrigger value="members" className="flex items-center space-x-1 rounded-full data-[state=active]:bg-card data-[state=active]:shadow-sm" data-testid="tab-members">
            <UsersIcon className="h-4 w-4" />
            <span className="hidden sm:inline">Members</span>
          </TabsTrigger>
          <TabsTrigger value="budget" className="flex items-center space-x-1 rounded-full data-[state=active]:bg-card data-[state=active]:shadow-sm" data-testid="tab-budget">
            <DollarSignIcon className="h-4 w-4" />
            <span className="hidden sm:inline">Budget</span>
          </TabsTrigger>
          <TabsTrigger value="gear" className="flex items-center space-x-1 rounded-full data-[state=active]:bg-card data-[state=active]:shadow-sm" data-testid="tab-gear">
            <WrenchIcon className="h-4 w-4" />
            <span className="hidden sm:inline">Gear</span>
          </TabsTrigger>
          <TabsTrigger value="playlist" className="flex items-center space-x-1 rounded-full data-[state=active]:bg-card data-[state=active]:shadow-sm" data-testid="tab-playlist">
            <MusicIcon className="h-4 w-4" />
            <span className="hidden sm:inline">Playlist</span>
          </TabsTrigger>
          <TabsTrigger value="client" className="flex items-center space-x-1 rounded-full data-[state=active]:bg-card data-[state=active]:shadow-sm" data-testid="tab-client">
            <UserIcon className="h-4 w-4" />
            <span className="hidden sm:inline">Client</span>
          </TabsTrigger>
          <TabsTrigger value="messages" className="flex items-center space-x-1 rounded-full data-[state=active]:bg-card data-[state=active]:shadow-sm" data-testid="tab-messages">
            <MessageSquareIcon className="h-4 w-4" />
            <span className="hidden sm:inline">Messages</span>
          </TabsTrigger>
        </TabsList>

        <div className="mt-6">
          <TabsContent value="overview">
            <GigOverviewTab gig={gig} gigId={gigId} onEditGig={() => setIsEditGigOpen(true)} onCreateInvoice={handleCreateInvoice} onCreateQuote={handleCreateQuote} />
          </TabsContent>

          <TabsContent value="members">
            <BandMembersTab gig={gig} gigId={gigId} />
          </TabsContent>

          <TabsContent value="budget">
            <BudgetPaymentsTab gig={gig} gigId={gigId} />
          </TabsContent>

          <TabsContent value="gear">
            <GearSetupTab gigId={gigId} />
          </TabsContent>

          <TabsContent value="playlist">
            <PlaylistTab gigId={gigId} />
          </TabsContent>

          <TabsContent value="client">
            <ClientDetailsTab gig={gig} gigId={gigId} />
          </TabsContent>

          <TabsContent value="messages">
            <MessagesTab gigId={gigId} />
          </TabsContent>
        </div>
      </Tabs>

      {/* Edit Gig Form Dialog */}
      {isEditGigOpen && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-card rounded-lg max-w-4xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-2xl font-bold">Edit Gig</h2>
                <Button 
                  variant="ghost" 
                  size="icon"
                  onClick={() => setIsEditGigOpen(false)}
                >
                  <ArrowLeftIcon className="h-4 w-4" />
                </Button>
              </div>
              <GigForm
                gig={gig}
                onSuccess={() => {
                  setIsEditGigOpen(false);
                  // Invalidate the gig query to refetch updated data
                  qc.invalidateQueries({ queryKey: ['/api/gigs', gigId] });
                  qc.invalidateQueries({ queryKey: ['/api/gigs'] });
                }}
              />
            </div>
          </div>
        </div>
      )}

      {/* Create Invoice Dialog */}
      <Dialog open={isInvoiceDialogOpen} onOpenChange={setIsInvoiceDialogOpen}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Create Invoice</DialogTitle>
            <DialogDescription>
              Create an invoice for this gig. The form is pre-filled with gig details.
            </DialogDescription>
          </DialogHeader>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onInvoiceSubmit)} className="space-y-4">
              <FormField
                control={form.control}
                name="clientName"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Client Name</FormLabel>
                    <FormControl>
                      <Input placeholder="Enter client name" {...field} data-testid="input-client-name" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="clientEmail"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Client Email</FormLabel>
                    <FormControl>
                      <Input placeholder="Enter client email" type="email" {...field} value={field.value || ""} data-testid="input-client-email" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="clientAddress"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Client Address</FormLabel>
                    <FormControl>
                      <Textarea placeholder="Enter client address" {...field} value={field.value || ""} data-testid="input-client-address" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="amount"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Amount</FormLabel>
                      <FormControl>
                        <Input 
                          type="number" 
                          step="0.01" 
                          placeholder="0.00" 
                          {...field}
                          onChange={(e) => field.onChange(Number(e.target.value))}
                          data-testid="input-amount"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="status"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Status</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value || ""}>
                        <FormControl>
                          <SelectTrigger data-testid="select-status">
                            <SelectValue placeholder="Select status" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="draft">Draft</SelectItem>
                          <SelectItem value="sent">Sent</SelectItem>
                          <SelectItem value="paid">Paid</SelectItem>
                          <SelectItem value="overdue">Overdue</SelectItem>
                          <SelectItem value="cancelled">Cancelled</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="issueDate"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Issue Date</FormLabel>
                      <FormControl>
                        <Input type="date" {...field} data-testid="input-issue-date" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="dueDate"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Due Date</FormLabel>
                      <FormControl>
                        <Input type="date" {...field} data-testid="input-due-date" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <FormField
                control={form.control}
                name="paymentTerms"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Payment Terms</FormLabel>
                    <FormControl>
                      <Input placeholder="e.g., Net 30" {...field} value={field.value || ""} data-testid="input-payment-terms" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="paymentMethodId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Payment Method</FormLabel>
                    <Select 
                      onValueChange={(value) => field.onChange(value ? parseInt(value) : null)} 
                      value={field.value?.toString() || ""}
                    >
                      <FormControl>
                        <SelectTrigger data-testid="select-payment-method">
                          <SelectValue placeholder="Select payment method (optional)" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {pmLoading ? (
                          <SelectItem value="loading" disabled>Loading payment methods...</SelectItem>
                        ) : paymentMethods.length === 0 ? (
                          <SelectItem value="none" disabled>No payment methods added yet</SelectItem>
                        ) : (
                          paymentMethods.map((pm) => (
                            <SelectItem key={pm.id} value={pm.id.toString()}>
                              {pm.label} {pm.isDefault && "(Default)"}
                            </SelectItem>
                          ))
                        )}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                    {paymentMethods.length === 0 && (
                      <p className="text-xs text-muted-foreground mt-1">
                        Add payment methods in Profile Settings to display on invoices.
                      </p>
                    )}
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="notes"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Notes</FormLabel>
                    <FormControl>
                      <Textarea placeholder="Add notes" {...field} value={field.value || ""} data-testid="input-notes" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <Button 
                type="submit" 
                className="w-full bg-gradient-to-r from-violet-600 to-fuchsia-600 hover:from-violet-700 hover:to-fuchsia-700 text-white"
                disabled={createInvoiceMutation.isPending}
                data-testid="button-submit-invoice"
              >
                {createInvoiceMutation.isPending ? "Creating..." : "Create Invoice"}
              </Button>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
      </div>
    </DashboardLayout>
  );
}