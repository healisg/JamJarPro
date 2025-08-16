import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Button } from '@/components/ui/button';
import { formatCurrency, getPaymentStatusColor } from '@/lib/utils';
import { 
  CalendarIcon, 
  ClockIcon, 
  DollarSignIcon, 
  MapPinIcon,
  FileTextIcon 
} from 'lucide-react';
import { Gig } from '@shared/schema';
import { useLocation } from 'wouter';
import { queryClient } from '@/lib/queryClient';
import { GigLocationSection } from '@/components/locations/gig-location-section';

interface GigOverviewTabProps {
  gig: Gig;
  gigId: number;
}

export function GigOverviewTab({ gig, gigId }: GigOverviewTabProps) {
  const [__, navigate] = useLocation();

  const formattedAddress = [gig.venueAddress, gig.city, gig.country].filter(Boolean).join(', ');

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* Main Content */}
      <div className="lg:col-span-2 space-y-6">
        {/* Basic Information */}
        <Card>
          <CardHeader>
            <CardTitle className="font-semibold tracking-tight flex items-center text-[20px]">
              <CalendarIcon className="h-5 w-5 mr-2" />
              Basic Information
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="flex items-start space-x-3">
                <CalendarIcon className="h-5 w-5 text-primary mt-0.5" />
                <div>
                  <p className="font-medium">Date</p>
                  <p className="text-sm text-muted-foreground">
                    {new Date(gig.date).toLocaleDateString('en-GB', {
                      weekday: 'long',
                      year: 'numeric',
                      month: 'long',
                      day: 'numeric'
                    })}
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
                // Invalidate gigs cache to ensure fresh data in documents page
                queryClient.invalidateQueries({ queryKey: ['/api/gigs'] });
                const url = `/documents?gig=${gigId}&tab=created-invoices`;
                navigate(url);
              }}
            >
              <FileTextIcon className="h-4 w-4 mr-2" />
              Create Invoice
            </Button>
            
            <Button className="w-full justify-start" variant="outline">
              <CalendarIcon className="h-4 w-4 mr-2" />
              Export to Calendar
            </Button>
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
      </div>
    </div>
  );
}