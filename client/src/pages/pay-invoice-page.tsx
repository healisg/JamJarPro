import { useQuery, useMutation } from "@tanstack/react-query";
import { useParams, useSearch } from "wouter";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import { Loader2, CheckCircle, CreditCard, FileText, Calendar, AlertCircle, Building2, Globe, Mail } from "lucide-react";
import { format } from "date-fns";
import { loadStripe } from "@stripe/stripe-js";
import { apiRequest, queryClient } from "@/lib/queryClient";

const stripePromise = loadStripe(import.meta.env.VITE_STRIPE_PUBLIC_KEY || '');

interface PaymentDetails {
  type: 'uk_bank' | 'iban' | 'paypal';
  label: string;
  accountName: string | null;
  sortCode: string | null;
  accountNumber: string | null;
  iban: string | null;
  bic: string | null;
  paypalEmail: string | null;
}

interface PublicInvoice {
  invoiceNumber: string;
  clientName: string;
  issueDate: string;
  dueDate: string;
  amount: string;
  taxAmount: string;
  totalAmount: string;
  status: string;
  notes: string | null;
  paymentTerms: string | null;
  businessName: string;
  paidDate: string | null;
  paymentDetails: PaymentDetails | null;
}

export default function PayInvoicePage() {
  const params = useParams();
  const searchString = useSearch();
  const searchParams = new URLSearchParams(searchString);
  const token = params.token;
  const success = searchParams.get('success');
  const cancelled = searchParams.get('cancelled');
  const [verificationComplete, setVerificationComplete] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  
  const { data: invoice, isLoading, error, refetch } = useQuery<PublicInvoice>({
    queryKey: ['/api/public/invoice', token],
    enabled: !!token,
    queryFn: async () => {
      const response = await fetch(`/api/public/invoice/${token}`);
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Invoice not found');
      }
      return response.json();
    },
  });
  
  useEffect(() => {
    const verifyPayment = async () => {
      if (success === 'true' && token && !verificationComplete && !isVerifying) {
        setIsVerifying(true);
        try {
          const response = await fetch(`/api/public/invoice/${token}/verify`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
          });
          if (response.ok) {
            const result = await response.json();
            console.log('Payment verification result:', result);
            if (result.status === 'paid') {
              await refetch();
            }
          }
        } catch (error) {
          console.error('Payment verification error:', error);
        } finally {
          setVerificationComplete(true);
          setIsVerifying(false);
        }
      }
    };
    
    verifyPayment();
  }, [success, token, verificationComplete, isVerifying, refetch]);
  
  const checkoutMutation = useMutation({
    mutationFn: async () => {
      const response = await fetch(`/api/public/invoice/${token}/checkout`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      });
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to create checkout session');
      }
      return response.json();
    },
    onSuccess: async (data) => {
      if (data.url) {
        window.location.href = data.url;
      }
    },
  });
  
  const formatCurrency = (amount: string | number) => {
    return new Intl.NumberFormat('en-GB', {
      style: 'currency',
      currency: 'GBP',
    }).format(Number(amount));
  };
  
  const formatDate = (dateString: string) => {
    try {
      return format(new Date(dateString), 'dd MMM yyyy');
    } catch {
      return dateString;
    }
  };
  
  const formatPaymentDetails = (details: PaymentDetails) => {
    switch (details.type) {
      case 'uk_bank':
        return {
          icon: <Building2 className="h-4 w-4" />,
          label: 'UK Bank Transfer',
          lines: [
            details.accountName && `Account Name: ${details.accountName}`,
            details.sortCode && `Sort Code: ${details.sortCode}`,
            details.accountNumber && `Account Number: ${details.accountNumber}`,
          ].filter(Boolean) as string[]
        };
      case 'iban':
        return {
          icon: <Globe className="h-4 w-4" />,
          label: 'International Bank Transfer (IBAN)',
          lines: [
            details.accountName && `Account Name: ${details.accountName}`,
            details.iban && `IBAN: ${details.iban}`,
            details.bic && `BIC/SWIFT: ${details.bic}`,
          ].filter(Boolean) as string[]
        };
      case 'paypal':
        return {
          icon: <Mail className="h-4 w-4" />,
          label: 'PayPal',
          lines: [
            details.paypalEmail && `PayPal Email: ${details.paypalEmail}`,
          ].filter(Boolean) as string[]
        };
      default:
        return { icon: null, label: details.label, lines: [] };
    }
  };
  
  if (isLoading || (success === 'true' && isVerifying)) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-background to-muted flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="h-8 w-8 animate-spin text-primary mx-auto mb-4" />
          {success === 'true' && isVerifying && (
            <p className="text-muted-foreground">Verifying your payment...</p>
          )}
        </div>
      </div>
    );
  }
  
  if (error || !invoice) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-background to-muted flex items-center justify-center p-4">
        <Card className="w-full max-w-md">
          <CardHeader className="text-center">
            <div className="mx-auto mb-4 w-12 h-12 rounded-full bg-destructive/10 flex items-center justify-center">
              <AlertCircle className="h-6 w-6 text-destructive" />
            </div>
            <CardTitle>Invoice Not Found</CardTitle>
            <CardDescription>
              This invoice link may be invalid or expired. Please contact the sender for a new payment link.
            </CardDescription>
          </CardHeader>
        </Card>
      </div>
    );
  }
  
  if (success || invoice.status === 'paid') {
    return (
      <div className="min-h-screen bg-gradient-to-br from-background to-muted flex items-center justify-center p-4">
        <Card className="w-full max-w-md">
          <CardHeader className="text-center">
            <div className="mx-auto mb-4 w-12 h-12 rounded-full bg-green-500/10 flex items-center justify-center">
              <CheckCircle className="h-6 w-6 text-green-500" />
            </div>
            <CardTitle className="text-green-600">Payment Successful</CardTitle>
            <CardDescription>
              Thank you for your payment. Invoice {invoice.invoiceNumber} has been paid in full.
            </CardDescription>
          </CardHeader>
          <CardContent className="text-center">
            <div className="text-3xl font-bold text-primary mb-2">
              {formatCurrency(invoice.totalAmount)}
            </div>
            <p className="text-sm text-muted-foreground">
              {invoice.paidDate && `Paid on ${formatDate(invoice.paidDate)}`}
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }
  
  if (cancelled) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-background to-muted flex items-center justify-center p-4">
        <Card className="w-full max-w-lg">
          <CardHeader className="text-center">
            <div className="mx-auto mb-4 w-12 h-12 rounded-full bg-yellow-500/10 flex items-center justify-center">
              <AlertCircle className="h-6 w-6 text-yellow-500" />
            </div>
            <CardTitle>Payment Cancelled</CardTitle>
            <CardDescription>
              Your payment was cancelled. You can try again when you're ready.
            </CardDescription>
          </CardHeader>
          <CardContent className="text-center">
            <Button 
              onClick={() => checkoutMutation.mutate()}
              disabled={checkoutMutation.isPending}
              className="mt-4"
              data-testid="button-try-again"
            >
              {checkoutMutation.isPending ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Processing...
                </>
              ) : (
                <>
                  <CreditCard className="mr-2 h-4 w-4" />
                  Try Again
                </>
              )}
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }
  
  return (
    <div className="min-h-screen bg-gradient-to-br from-background to-muted flex items-center justify-center p-4">
      <Card className="w-full max-w-lg">
        <CardHeader className="text-center border-b pb-6">
          <div className="mx-auto mb-2 w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center">
            <FileText className="h-6 w-6 text-primary" />
          </div>
          <CardTitle className="text-2xl">Invoice {invoice.invoiceNumber}</CardTitle>
          <CardDescription className="text-base">
            From {invoice.businessName}
          </CardDescription>
        </CardHeader>
        
        <CardContent className="pt-6 space-y-6">
          <div className="flex justify-between items-center">
            <span className="text-muted-foreground">Bill To:</span>
            <span className="font-medium">{invoice.clientName}</span>
          </div>
          
          <Separator />
          
          <div className="space-y-3">
            <div className="flex justify-between items-center">
              <span className="text-muted-foreground flex items-center gap-2">
                <Calendar className="h-4 w-4" />
                Issue Date:
              </span>
              <span>{formatDate(invoice.issueDate)}</span>
            </div>
            
            <div className="flex justify-between items-center">
              <span className="text-muted-foreground flex items-center gap-2">
                <Calendar className="h-4 w-4" />
                Due Date:
              </span>
              <span className="font-medium">{formatDate(invoice.dueDate)}</span>
            </div>
            
            {invoice.paymentTerms && (
              <div className="flex justify-between items-center">
                <span className="text-muted-foreground">Payment Terms:</span>
                <Badge variant="secondary">{invoice.paymentTerms}</Badge>
              </div>
            )}
          </div>
          
          <Separator />
          
          <div className="space-y-2 bg-muted/50 p-4 rounded-lg">
            <div className="flex justify-between items-center">
              <span className="text-muted-foreground">Subtotal:</span>
              <span>{formatCurrency(invoice.amount)}</span>
            </div>
            
            {Number(invoice.taxAmount) > 0 && (
              <div className="flex justify-between items-center">
                <span className="text-muted-foreground">VAT:</span>
                <span>{formatCurrency(invoice.taxAmount)}</span>
              </div>
            )}
            
            <Separator className="my-2" />
            
            <div className="flex justify-between items-center">
              <span className="font-semibold text-lg">Total Due:</span>
              <span className="font-bold text-2xl text-primary">
                {formatCurrency(invoice.totalAmount)}
              </span>
            </div>
          </div>
          
          {invoice.notes && (
            <div className="bg-muted/30 p-4 rounded-lg">
              <p className="text-sm text-muted-foreground">{invoice.notes}</p>
            </div>
          )}
          
          {invoice.paymentDetails && (
            <>
              <Separator />
              <div className="bg-blue-50 dark:bg-blue-950/30 p-4 rounded-lg border border-blue-200 dark:border-blue-900" data-testid="payment-details-section">
                <div className="flex items-center gap-2 mb-3">
                  {formatPaymentDetails(invoice.paymentDetails).icon}
                  <span className="font-semibold text-sm">
                    {formatPaymentDetails(invoice.paymentDetails).label}
                  </span>
                </div>
                <div className="space-y-1 text-sm">
                  {formatPaymentDetails(invoice.paymentDetails).lines.map((line, index) => (
                    <p key={index} className="text-muted-foreground">{line}</p>
                  ))}
                </div>
                <p className="text-xs text-muted-foreground mt-3 italic">
                  You can pay via bank transfer using the details above, or use the card payment button below.
                </p>
              </div>
            </>
          )}
        </CardContent>
        
        <CardFooter className="flex-col gap-4 border-t pt-6">
          <Button 
            onClick={() => checkoutMutation.mutate()}
            disabled={checkoutMutation.isPending}
            className="w-full h-12 text-lg"
            size="lg"
            data-testid="button-pay-now"
          >
            {checkoutMutation.isPending ? (
              <>
                <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                Redirecting to checkout...
              </>
            ) : (
              <>
                <CreditCard className="mr-2 h-5 w-5" />
                Pay {formatCurrency(invoice.totalAmount)}
              </>
            )}
          </Button>
          
          <p className="text-xs text-muted-foreground text-center">
            Secure payment powered by Stripe. You'll be redirected to a secure checkout page.
          </p>
        </CardFooter>
      </Card>
    </div>
  );
}
