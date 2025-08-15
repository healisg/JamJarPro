import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { formatCurrency, getPaymentStatusColor } from '@/lib/utils';
import { DollarSignIcon, FileTextIcon, CreditCardIcon, TrendingUpIcon } from 'lucide-react';
import { Gig } from '@shared/schema';
import { useLocation } from 'wouter';
import { queryClient } from '@/lib/queryClient';
import GigServicesSection from '@/components/services/gig-services-section';

interface BudgetPaymentsTabProps {
  gig: Gig;
  gigId: number;
}

export function BudgetPaymentsTab({ gig, gigId }: BudgetPaymentsTabProps) {
  const [__, navigate] = useLocation();

  const gigFee = Number(gig.amount) || 0;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Budget & Payments</h2>
          <p className="text-muted-foreground">
            Manage financial aspects of this gig
          </p>
        </div>
        <Button 
          onClick={() => {
            queryClient.invalidateQueries({ queryKey: ['/api/gigs'] });
            const url = `/documents?gig=${gigId}&tab=created-invoices`;
            navigate(url);
          }}
        >
          <FileTextIcon className="h-4 w-4 mr-2" />
          Create Invoice
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Payment Overview */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Fee</CardTitle>
            <DollarSignIcon className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {gigFee ? formatCurrency(gigFee) : 'Not set'}
            </div>
            <p className="text-xs text-muted-foreground">
              Base gig fee
            </p>
          </CardContent>
        </Card>

        {/* Payment Status */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Payment Status</CardTitle>
            <CreditCardIcon className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <Badge 
              variant="outline" 
              className={gig.paymentStatus ? getPaymentStatusColor(gig.paymentStatus) : ''}
            >
              {gig.paymentStatus === 'not_paid' ? 'Not Paid' : 
               gig.paymentStatus === 'deposit_paid' ? 'Deposit Paid' : 
               gig.paymentStatus === 'fully_paid' ? 'Fully Paid' : 'Unknown'}
            </Badge>
            <p className="text-xs text-muted-foreground mt-2">
              Current payment status
            </p>
          </CardContent>
        </Card>

        {/* Potential Earnings */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Net Earnings</CardTitle>
            <TrendingUpIcon className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {gigFee ? formatCurrency(gigFee) : '£0.00'}
            </div>
            <p className="text-xs text-muted-foreground">
              After estimated costs
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Services/Offerings Section */}
      <GigServicesSection gigId={gigId} />

      {/* Payment Breakdown */}
      <Card>
        <CardHeader>
          <CardTitle>Payment Breakdown</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <span className="text-sm font-medium">Base Gig Fee</span>
              <span className="text-sm">{gigFee ? formatCurrency(gigFee) : '£0.00'}</span>
            </div>
            
            {/* Add more breakdown items here as features expand */}
            <div className="flex justify-between items-center text-muted-foreground">
              <span className="text-sm">Additional Services</span>
              <span className="text-sm">See services section above</span>
            </div>
            
            <div className="border-t pt-4">
              <div className="flex justify-between items-center font-medium">
                <span>Total Expected</span>
                <span>{gigFee ? formatCurrency(gigFee) : '£0.00'}</span>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Payment Actions */}
      <Card>
        <CardHeader>
          <CardTitle>Payment Actions</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            <Button 
              variant="outline" 
              className="justify-start"
              onClick={() => {
                queryClient.invalidateQueries({ queryKey: ['/api/gigs'] });
                const url = `/documents?gig=${gigId}&tab=created-invoices`;
                navigate(url);
              }}
            >
              <FileTextIcon className="h-4 w-4 mr-2" />
              Create Invoice
            </Button>
            
            <Button variant="outline" className="justify-start" disabled>
              <CreditCardIcon className="h-4 w-4 mr-2" />
              Record Payment
            </Button>
            
            <Button variant="outline" className="justify-start" disabled>
              <TrendingUpIcon className="h-4 w-4 mr-2" />
              View Reports
            </Button>
          </div>
          
          <p className="text-xs text-muted-foreground mt-3">
            Additional payment features coming soon
          </p>
        </CardContent>
      </Card>
    </div>
  );
}