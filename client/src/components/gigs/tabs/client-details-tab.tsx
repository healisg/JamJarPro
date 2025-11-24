import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { UserIcon, PhoneIcon, MailIcon, FileTextIcon, CalendarIcon } from 'lucide-react';
import { Gig } from '@shared/schema';
import { useLocation } from 'wouter';
import { queryClient } from '@/lib/queryClient';

interface ClientDetailsTabProps {
  gig: Gig;
  gigId: number;
}

export function ClientDetailsTab({ gig, gigId }: ClientDetailsTabProps) {
  const [__, navigate] = useLocation();

  // Extract client details from venue information
  const hasClientInfo = gig.venueContact || gig.venuePhone || gig.venueEmail;
  const formattedAddress = [gig.venueAddress, gig.city, gig.country].filter(Boolean).join(', ');

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Client Details</h2>
          <p className="text-muted-foreground">
            Contact information and client management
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

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Primary Contact */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <UserIcon className="h-5 w-5 mr-2" />
              Primary Contact
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {hasClientInfo ? (
              <>
                {gig.venueContact && (
                  <div className="flex items-start space-x-3">
                    <UserIcon className="h-5 w-5 text-primary mt-0.5" />
                    <div>
                      <p className="font-medium">Contact Person</p>
                      <p className="text-sm text-muted-foreground">{gig.venueContact}</p>
                    </div>
                  </div>
                )}

                {gig.venuePhone && (
                  <div className="flex items-start space-x-3">
                    <PhoneIcon className="h-5 w-5 text-primary mt-0.5" />
                    <div>
                      <p className="font-medium">Phone</p>
                      <p className="text-sm text-muted-foreground">
                        <a href={`tel:${gig.venuePhone}`} className="hover:underline">
                          {gig.venuePhone}
                        </a>
                      </p>
                    </div>
                  </div>
                )}

                {gig.venueEmail && (
                  <div className="flex items-start space-x-3">
                    <MailIcon className="h-5 w-5 text-primary mt-0.5" />
                    <div>
                      <p className="font-medium">Email</p>
                      <p className="text-sm text-muted-foreground">
                        <a href={`mailto:${gig.venueEmail}`} className="hover:underline">
                          {gig.venueEmail}
                        </a>
                      </p>
                    </div>
                  </div>
                )}
              </>
            ) : (
              <div className="text-center py-8">
                <UserIcon className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                <h3 className="text-lg font-medium mb-2">No contact information</h3>
                <p className="text-muted-foreground text-sm mb-4">
                  Add client contact details by editing the gig information
                </p>
                <Button variant="outline" size="sm">
                  Edit Gig Information
                </Button>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Venue Information */}
        <Card>
          <CardHeader>
            <CardTitle>Venue Information</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <p className="font-medium text-sm text-muted-foreground">Venue Name</p>
              <p className="text-sm">{gig.venueName || 'Not specified'}</p>
            </div>

            {formattedAddress && (
              <div>
                <p className="font-medium text-sm text-muted-foreground">Address</p>
                <p className="text-sm">{formattedAddress}</p>
              </div>
            )}

            {gig.what3words && (
              <div>
                <p className="font-medium text-sm text-muted-foreground">What3Words</p>
                <p className="text-sm font-mono">{gig.what3words}</p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Gig Details */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <CalendarIcon className="h-5 w-5 mr-2" />
              Gig Details
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <p className="font-medium text-sm text-muted-foreground">Date</p>
                <p className="text-sm">
                  {new Date(gig.date).toLocaleDateString('en-GB', {
                    weekday: 'short',
                    year: 'numeric',
                    month: 'short',
                    day: 'numeric'
                  })}
                </p>
              </div>

              <div>
                <p className="font-medium text-sm text-muted-foreground">Time</p>
                <p className="text-sm">
                  {gig.time || 'Not specified'}
                  {gig.endTime && ` - ${gig.endTime}`}
                </p>
              </div>

              <div>
                <p className="font-medium text-sm text-muted-foreground">Status</p>
                <p className="text-sm capitalize">{gig.status || 'Unknown'}</p>
              </div>

              <div>
                <p className="font-medium text-sm text-muted-foreground">Payment Status</p>
                <p className="text-sm capitalize">
                  {gig.paymentStatus?.replace('_', ' ') || 'Unknown'}
                </p>
              </div>
            </div>

            {gig.notes && (
              <>
                <Separator />
                <div>
                  <p className="font-medium text-sm text-muted-foreground mb-2">Notes</p>
                  <p className="text-sm whitespace-pre-wrap">{gig.notes}</p>
                </div>
              </>
            )}
          </CardContent>
        </Card>

        {/* Client Actions */}
        <Card>
          <CardHeader>
            <CardTitle>Client Actions</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              <Button 
                className="w-full justify-start" 
                variant="outline"
                onClick={() => {
                  queryClient.invalidateQueries({ queryKey: ['/api/gigs'] });
                  const url = `/documents?gig=${gigId}&tab=created-invoices`;
                  navigate(url);
                }}
              >
                <FileTextIcon className="h-4 w-4 mr-2" />
                Create Invoice
              </Button>
              
              {gig.venueEmail && (
                <Button 
                  className="w-full justify-start" 
                  variant="outline"
                  asChild
                >
                  <a href={`mailto:${gig.venueEmail}?subject=Regarding ${gig.title} - ${new Date(gig.date).toLocaleDateString()}`}>
                    <MailIcon className="h-4 w-4 mr-2" />
                    Send Email
                  </a>
                </Button>
              )}
              
              {gig.venuePhone && (
                <Button 
                  className="w-full justify-start" 
                  variant="outline"
                  asChild
                >
                  <a href={`tel:${gig.venuePhone}`}>
                    <PhoneIcon className="h-4 w-4 mr-2" />
                    Call Client
                  </a>
                </Button>
              )}
            </div>
            
            {!hasClientInfo && (
              <p className="text-xs text-muted-foreground mt-3">
                Add client contact information to enable more actions
              </p>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}