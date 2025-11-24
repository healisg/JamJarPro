import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Gig } from "@shared/schema";
import { Skeleton } from "@/components/ui/skeleton";
import { Link } from "wouter";
import { Badge } from "@/components/ui/badge";
import { formatCurrency } from "@/lib/utils/currency-utils";
import { formatDate } from "@/lib/utils/date-utils";
import { MapPin, Calendar, Clock } from "lucide-react";

interface UpcomingGigsProps {
  onGigClick?: (gigId: number) => void;
}

export function UpcomingGigs({ onGigClick }: UpcomingGigsProps = {}) {
  const { data: gigs, isLoading } = useQuery<Gig[]>({ 
    queryKey: ["/api/gigs"],
  });
  
  // Filter and sort upcoming gigs
  const upcomingGigs = gigs
    ?.filter(gig => new Date(gig.date) >= new Date())
    .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
    .slice(0, 4);
  
  return (
    <Card>
      <CardHeader className="flex flex-row justify-between items-center pb-2">
        <CardTitle>Upcoming Gigs</CardTitle>
        <Link href="/gigs" className="text-primary text-sm hover:underline">
          View All
        </Link>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="space-y-6">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="border-l-4 border-muted pl-4 pb-6">
                <div className="space-y-2">
                  <Skeleton className="h-5 w-1/2" />
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-4 w-3/4" />
                  <div className="flex items-center mt-2 space-x-2">
                    <Skeleton className="h-5 w-20 rounded-full" />
                    <Skeleton className="h-5 w-14" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : !upcomingGigs?.length ? (
          <div className="text-center py-8 text-muted-foreground">
            No upcoming gigs scheduled
          </div>
        ) : (
          <div className="space-y-0">
            {upcomingGigs.map((gig) => {
              // Get consistent badge colors using the utility function
              const getBadgeClass = () => {
                switch (gig.status) {
                  case 'enquiry':
                    return 'bg-gray-100 text-gray-700 border-gray-300 hover:bg-gray-200';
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
                    return 'bg-green-100 text-green-700 border-green-300 hover:bg-green-200';
                  case 'cancelled':
                    return 'bg-red-100 text-red-700 border-red-300 hover:bg-red-200';
                  default:
                    return 'bg-gray-100 text-gray-700 border-gray-300 hover:bg-gray-200';
                }
              };

              const getBorderColor = () => {
                switch (gig.status) {
                  case 'confirmed':
                    return 'border-green-500';
                  case 'cancelled':
                    return 'border-red-500';
                  case 'offer_made':
                    return 'border-orange-500';
                  case 'offer_accepted':
                    return 'border-blue-500';
                  default:
                    return 'border-gray-400';
                }
              };
                
              return (
                <div 
                  key={gig.id} 
                  className={`border-l-4 ${getBorderColor()} pl-4 pb-6`}
                  data-gig-id={gig.id}
                  data-testid={`gig-card-${gig.id}`}
                >
                  <div className="mb-3">
                    {onGigClick ? (
                      <button 
                        onClick={() => onGigClick(gig.id)}
                        className="text-left hover:text-primary transition-colors cursor-pointer font-bold text-[#337ab7]"
                      >
                        {gig.title}
                      </button>
                    ) : (
                      <Link href={`/gigs/${gig.id}`}>
                        <p className="hover:text-primary transition-colors cursor-pointer font-bold text-[#337ab7]">
                          {gig.title}
                        </p>
                      </Link>
                    )}
                    <p className="text-sm text-muted-foreground flex items-center mt-1">
                      <Calendar className="h-3.5 w-3.5 mr-2" />
                      {formatDate(gig.date)} {gig.time ? `• ${gig.time}` : ''}
                    </p>
                    <p className="text-sm text-muted-foreground flex items-center mt-1">
                      <MapPin className="h-3.5 w-3.5 mr-2" />
                      {gig.city ? `${gig.city}, ${gig.country}` : gig.venueName}
                    </p>
                    <div className="flex items-center mt-2">
                      <Badge 
                        variant="outline"
                        className={getBadgeClass()}
                      >
                        {gig.status ? (
                          gig.status === 'offer_made' ? 'Offer Made' :
                          gig.status === 'offer_accepted' ? 'Offer Accepted' :
                          gig.status === 'pending_confirmation' ? 'Pending Confirmation' :
                          gig.status === 'pending_members' ? 'Pending Members' :
                          gig.status === 'awaiting_confirmation' ? 'Awaiting Confirmation' :
                          (gig.status.charAt(0).toUpperCase() + gig.status.slice(1))
                        ) : 'Unknown'}
                      </Badge>
                      {gig.amount && (
                        <span className="ml-3 text-sm font-medium">
                          {formatCurrency(Number(gig.amount))}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
