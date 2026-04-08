import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Button } from '@/components/ui/button';
import { formatCurrency, formatDate, getPaymentStatusColor } from '@/lib/utils';
import { 
  CalendarIcon, 
  ClockIcon, 
  DollarSignIcon, 
  MapPinIcon,
  FileTextIcon,
  Receipt,
  Plus,
  Music,
  EditIcon,
  Send,
  Eye,
  CreditCard,
  Download,
  CheckCircle,
  Clock,
  AlertCircle,
  Car
} from 'lucide-react';
import { MileageLogForm } from '@/components/mileage/mileage-log-form';
import { Gig, Expense, Invoice } from '@shared/schema';
import { useLocation } from 'wouter';
import { queryClient, apiRequest } from '@/lib/queryClient';
import { GigLocationSection } from '@/components/locations/gig-location-section';
import GigServicesSection from '@/components/services/gig-services-section';
import { useQuery } from '@tanstack/react-query';
import { MobileExpenseForm } from '@/components/expenses/mobile-expense-form';
import { useToast } from '@/hooks/use-toast';
import { format } from 'date-fns';
import React, { useState } from 'react';

interface GigOverviewTabProps {
  gig: Gig;
  gigId: number;
  onEditGig?: () => void;
  onCreateInvoice?: () => void;
  onCreateQuote?: () => void;
}

export function GigOverviewTab({ gig, gigId, onEditGig, onCreateInvoice, onCreateQuote }: GigOverviewTabProps) {
  const [isQuickAddExpenseOpen, setIsQuickAddExpenseOpen] = useState(false);
  const [isMileageFormOpen, setIsMileageFormOpen] = useState(false);
  const { toast } = useToast();

  // Fetch gig-related expenses
  const { data: gigExpenses, isLoading: gigExpensesLoading, refetch: refetchExpenses } = useQuery<Expense[]>({
    queryKey: [`/api/gigs/${gigId}/expenses`],
    queryFn: async () => {
      const response = await fetch(`/api/expenses?gigId=${gigId}`, {
        credentials: "include",
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const allExpenses = await response.json();
      return allExpenses.filter((expense: Expense) => expense.gigId === gigId);
    },
  });

  // Fetch invoice linked to this gig
  const { data: gigInvoice, isLoading: invoiceLoading } = useQuery<Invoice | null>({
    queryKey: [`/api/gigs/${gigId}/invoice`],
    queryFn: async () => {
      const response = await fetch(`/api/invoices`, {
        credentials: "include",
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const allInvoices: Invoice[] = await response.json();
      // Find the first invoice linked to this gig (not merged)
      return allInvoices.find((inv: Invoice) => inv.gigId === gigId && inv.status !== 'merged') || null;
    },
  });

  // Helper functions for expense categories
  const getCategoryColor = (category: string) => {
    const colors: Record<string, string> = {
      travel: "text-blue-600 bg-blue-100",
      lodging: "text-purple-600 bg-purple-100", 
      equipment: "text-amber-600 bg-amber-100",
      transportation: "text-green-600 bg-green-100",
      food: "text-orange-600 bg-orange-100",
      marketing: "text-pink-600 bg-pink-100",
      merchandise: "text-indigo-600 bg-indigo-100",
      other: "text-gray-600 bg-gray-100"
    };
    return colors[category] || colors.other;
  };

  const getCategoryIcon = (category: string) => {
    switch (category) {
      case 'travel':
        return <Receipt className="h-3 w-3" />;
      case 'equipment':
        return <Music className="h-3 w-3" />;
      case 'transportation':
        return <Receipt className="h-3 w-3" />;
      case 'food':
        return <Receipt className="h-3 w-3" />;
      default:
        return <Receipt className="h-3 w-3" />;
    }
  };

  const handleExpenseSuccess = () => {
    refetchExpenses();
    setIsQuickAddExpenseOpen(false);
    toast({
      title: "Expense added",
      description: "Your expense has been successfully added to this gig.",
    });
  };

  const handleExpenseSubmit = async (data: any) => {
    try {
      const expenseData = {
        ...data,
        gigId: gigId,
        receipt: data.receiptUrl || null,
      };
      delete expenseData.receiptUrl;

      const response = await apiRequest("POST", "/api/expenses", expenseData);

      if (response.ok) {
        await refetchExpenses();
        toast({
          title: "Success!",
          description: "Expense added successfully.",
        });
        setIsQuickAddExpenseOpen(false);
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to add expense. Please try again.",
        variant: "destructive",
      });
    }
  };

  const [__, navigate] = useLocation();

  const formattedAddress = [gig.venueAddress, gig.city, gig.country].filter(Boolean).join(', ');

  const formattedDate = new Date(gig.date).toLocaleDateString('en-GB', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* Main Content */}
      <div className="lg:col-span-2 space-y-6">
        {/* Basic Information */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="font-semibold tracking-tight flex items-center text-[20px]">
              <CalendarIcon className="h-5 w-5 mr-2" />
              Basic Information
            </CardTitle>
            {onEditGig && (
              <Button variant="ghost" size="sm" onClick={onEditGig}>
                <EditIcon className="h-4 w-4 mr-1" />
                Edit Gig
              </Button>
            )}
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="flex items-start space-x-3">
                <CalendarIcon className="h-5 w-5 text-primary mt-0.5" />
                <div>
                  <p className="font-medium">Date</p>
                  <p className="text-sm text-muted-foreground">
                    {formattedDate}
                  </p>
                </div>
              </div>

              <div className="flex items-start space-x-3">
                <ClockIcon className="h-5 w-5 text-primary mt-0.5" />
                <div>
                  <p className="font-medium">Time</p>
                  <p className="text-sm text-muted-foreground">
                    {gig.time || 'Not specified'}
                    {gig.endTime && ` - ${gig.endTime}`}
                  </p>
                </div>
              </div>

              <div className="flex items-start space-x-3">
                <DollarSignIcon className="h-5 w-5 text-primary mt-0.5" />
                <div>
                  <p className="font-medium">Payment</p>
                  <p className="text-sm text-muted-foreground">
                    {gig.amount ? formatCurrency(Number(gig.amount)) : 'Not specified'}
                  </p>
                  <Badge 
                    variant="outline" 
                    className={gig.paymentStatus ? getPaymentStatusColor(gig.paymentStatus) : ''}
                  >
                    {gig.paymentStatus === 'not_paid' ? 'Not Paid' : 
                     gig.paymentStatus === 'deposit_paid' ? 'Deposit Paid' : 
                     gig.paymentStatus === 'fully_paid' ? 'Fully Paid' : 'Unknown'}
                  </Badge>
                </div>
              </div>

              <div className="flex items-start space-x-3">
                <MapPinIcon className="h-5 w-5 text-primary mt-0.5" />
                <div>
                  <p className="font-medium">Venue</p>
                  <p className="text-sm text-muted-foreground">
                    {gig.venueName || 'Not specified'}
                  </p>
                  {formattedAddress && (
                    <p className="text-xs text-muted-foreground">
                      {formattedAddress}
                    </p>
                  )}
                </div>
              </div>
            </div>

            {gig.notes && (
              <>
                <Separator />
                <div>
                  <p className="font-medium mb-2">Notes</p>
                  <p className="text-sm text-muted-foreground whitespace-pre-wrap">
                    {gig.notes}
                  </p>
                </div>
              </>
            )}
          </CardContent>
        </Card>

        {/* Location Details */}
        <GigLocationSection gig={gig} />
      </div>

      {/* Sidebar - Quick Actions */}
      <div className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>Quick Actions</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <Button 
              className="w-full justify-start" 
              variant="outline"
              onClick={() => {
                if (onCreateInvoice) {
                  onCreateInvoice();
                }
              }}
              data-testid="button-create-invoice-gig"
            >
              <FileTextIcon className="h-4 w-4 mr-2" />
              Create Invoice
            </Button>

            <Button 
              className="w-full justify-start" 
              variant="outline"
              onClick={() => {
                if (onCreateQuote) {
                  onCreateQuote();
                }
              }}
              data-testid="button-create-quote-gig"
            >
              <Send className="h-4 w-4 mr-2" />
              Create Quote
            </Button>

            <Button 
              className="w-full justify-start" 
              variant="outline"
              onClick={() => {
                // Create a temporary link to trigger the download
                const link = document.createElement('a');
                link.href = `/api/gigs/${gigId}/export-calendar`;
                link.download = `${gig.title.replace(/[^a-zA-Z0-9]/g, '-').toLowerCase()}.ics`;
                document.body.appendChild(link);
                link.click();
                document.body.removeChild(link);
                toast({
                  title: "Calendar exported",
                  description: "The gig has been exported as a calendar file (.ics)",
                });
              }}
              data-testid="button-export-calendar"
            >
              <CalendarIcon className="h-4 w-4 mr-2" />
              Export to Calendar
            </Button>
          </CardContent>
        </Card>

        {/* Invoice Status */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center text-lg">
              <FileTextIcon className="h-5 w-5 mr-2" />
              Invoice Status
            </CardTitle>
          </CardHeader>
          <CardContent>
            {invoiceLoading ? (
              <div className="text-sm text-muted-foreground">Loading...</div>
            ) : gigInvoice ? (
              <div className="space-y-3">
                {/* Invoice Info */}
                <div className="flex items-center justify-between">
                  <span className="font-medium text-sm">#{gigInvoice.invoiceNumber}</span>
                  <Badge 
                    variant="outline"
                    className={
                      gigInvoice.status === 'paid' ? 'bg-emerald-100 text-emerald-800 border-emerald-200' :
                      gigInvoice.status === 'sent' ? 'bg-blue-100 text-blue-800 border-blue-200' :
                      gigInvoice.status === 'overdue' ? 'bg-red-100 text-red-800 border-red-200' :
                      'bg-gray-100 text-gray-800 border-gray-200'
                    }
                  >
                    {gigInvoice.status === 'paid' && <CheckCircle className="h-3 w-3 mr-1" />}
                    {gigInvoice.status === 'sent' && <Send className="h-3 w-3 mr-1" />}
                    {gigInvoice.status === 'overdue' && <AlertCircle className="h-3 w-3 mr-1" />}
                    {gigInvoice.status === 'draft' && <Clock className="h-3 w-3 mr-1" />}
                    {gigInvoice.status?.charAt(0).toUpperCase() + (gigInvoice.status?.slice(1) || '')}
                  </Badge>
                </div>
                
                {/* Amount and Due Date */}
                <div className="text-sm space-y-1">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Amount</span>
                    <span className="font-semibold">
                      {formatCurrency(Number(gigInvoice.totalAmount || gigInvoice.amount || 0))}
                    </span>
                  </div>
                  {gigInvoice.dueDate && (
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Due Date</span>
                      <span>{format(new Date(gigInvoice.dueDate), 'dd MMM yyyy')}</span>
                    </div>
                  )}
                </div>

                {/* Action Buttons */}
                <div className="flex gap-2 pt-2">
                  <Button 
                    variant="outline" 
                    size="sm" 
                    className="flex-1"
                    onClick={() => navigate(`/documents`)}
                    data-testid="button-view-invoice"
                  >
                    <Eye className="h-3 w-3 mr-1" />
                    View
                  </Button>
                  {gigInvoice.status === 'draft' && (
                    <Button 
                      variant="outline" 
                      size="sm" 
                      className="flex-1 text-blue-600 border-blue-200 hover:bg-blue-50"
                      onClick={async () => {
                        try {
                          const totalAmount = Number(gigInvoice.totalAmount || gigInvoice.amount || 0);
                          let paymentLink = '';
                          
                          if (gigInvoice.paymentToken) {
                            paymentLink = `${window.location.origin}/pay/${gigInvoice.paymentToken}`;
                          } else {
                            const response = await apiRequest("POST", `/api/invoices/${gigInvoice.id}/generate-payment-link`);
                            const data = await response.json();
                            paymentLink = data.paymentLink;
                            queryClient.invalidateQueries({ queryKey: [`/api/gigs/${gigId}/invoice`] });
                          }

                          const subject = encodeURIComponent(`Invoice ${gigInvoice.invoiceNumber} - ${gig.title}`);
                          const dueDateFormatted = gigInvoice.dueDate ? format(new Date(gigInvoice.dueDate), 'dd MMMM yyyy') : 'Upon receipt';
                          
                          const body = encodeURIComponent(
`Hi ${gigInvoice.clientName},

Please find details of your invoice below.

Invoice Details:
- Invoice Number: ${gigInvoice.invoiceNumber}
- Amount Due: £${totalAmount.toFixed(2)}
- Due Date: ${dueDateFormatted}

You can view and pay this invoice securely online using the link below:
${paymentLink}

If you have any questions, please don't hesitate to get in touch.

Thank you for your business!`
                          );

                          window.location.href = `mailto:${gigInvoice.clientEmail || ''}?subject=${subject}&body=${body}`;

                          await apiRequest("PATCH", `/api/invoices/${gigInvoice.id}`, { status: 'sent' });
                          queryClient.invalidateQueries({ queryKey: [`/api/gigs/${gigId}/invoice`] });
                          toast({ title: "Email opened", description: "Invoice marked as sent" });
                        } catch (error) {
                          toast({ variant: "destructive", title: "Failed to send invoice" });
                        }
                      }}
                      data-testid="button-send-invoice"
                    >
                      <Send className="h-3 w-3 mr-1" />
                      Send
                    </Button>
                  )}
                  {gigInvoice.status !== 'paid' && (
                    <Button 
                      variant="outline" 
                      size="sm" 
                      className="flex-1 text-violet-600 border-violet-200 hover:bg-violet-50"
                      onClick={async () => {
                        try {
                          const response = await apiRequest("POST", `/api/invoices/${gigInvoice.id}/generate-payment-link`);
                          const data = await response.json();
                          await navigator.clipboard.writeText(data.paymentLink);
                          toast({ title: "Payment link copied!", description: "Share this with your client" });
                        } catch (error) {
                          toast({ variant: "destructive", title: "Failed to generate link" });
                        }
                      }}
                      data-testid="button-payment-link"
                    >
                      <CreditCard className="h-3 w-3 mr-1" />
                      Pay Link
                    </Button>
                  )}
                </div>
              </div>
            ) : (
              <div className="text-center py-3">
                <div className="flex items-center justify-center mb-2">
                  <div className="h-10 w-10 rounded-full bg-gray-100 flex items-center justify-center">
                    <FileTextIcon className="h-5 w-5 text-gray-400" />
                  </div>
                </div>
                <p className="text-sm text-muted-foreground mb-3">No invoice created yet</p>
                <Button 
                  size="sm"
                  className="bg-gradient-to-r from-violet-600 to-fuchsia-600 hover:from-violet-700 hover:to-fuchsia-700 text-white"
                  onClick={() => {
                    if (onCreateInvoice) {
                      onCreateInvoice();
                    }
                  }}
                  data-testid="button-create-invoice-status"
                >
                  <Plus className="h-4 w-4 mr-1" />
                  Create Invoice
                </Button>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Gig Summary */}
        <Card>
          <CardHeader>
            <CardTitle>Gig Summary</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="text-sm space-y-2">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Status</span>
                <span className="capitalize">{gig.status || 'Unknown'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Payment</span>
                <span>{gig.amount ? formatCurrency(Number(gig.amount)) : 'TBC'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Venue</span>
                <span className="text-right text-xs">{gig.venueName || 'TBC'}</span>
              </div>
            </div>
          </CardContent>
        </Card>



        {/* Mileage Prompt */}
        <Card className="border-blue-100 bg-blue-50/50">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-2 text-blue-700">
              <Car className="h-4 w-4" />
              Log Mileage for This Gig
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-muted-foreground mb-3">
              Claim HMRC mileage allowance (£0.45/mile) for travel to this gig. A travel expense is created automatically.
            </p>
            <Button
              size="sm"
              variant="outline"
              className="w-full border-blue-200 text-blue-700 hover:bg-blue-100 text-xs"
              onClick={() => setIsMileageFormOpen(true)}
            >
              <Car className="h-3.5 w-3.5 mr-1.5" />
              Log Trip to Gig
            </Button>
          </CardContent>
        </Card>

        {/* Services Section */}
        <GigServicesSection gigId={gigId} />
      </div>

      <MileageLogForm
        open={isMileageFormOpen}
        onOpenChange={setIsMileageFormOpen}
        defaultGigId={gigId}
        defaultDestination={[gig.venueName, gig.city].filter(Boolean).join(', ')}
        defaultDate={gig.date}
      />

      <MobileExpenseForm 
        open={isQuickAddExpenseOpen} 
        onOpenChange={setIsQuickAddExpenseOpen}
        onSubmit={async (data) => {
          try {
            const response = await fetch('/api/expenses', {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
              },
              credentials: 'include',
              body: JSON.stringify({
                title: data.title,
                amount: data.amount,
                category: data.category,
                date: format(data.date, 'yyyy-MM-dd'),
                gigId: gigId,
                notes: data.notes,
                receipt: data.receiptUrl,
              }),
            });

            if (response.ok) {
              handleExpenseSuccess();
            }
          } catch (error) {
            toast({
              title: "Error",
              description: "Failed to add expense. Please try again.",
              variant: "destructive",
            });
          }
        }}
        defaultValues={{
          gigId: gigId,
          date: new Date(),
        }}
      />
    </div>
  );
}