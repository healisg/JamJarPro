import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Gig } from "@shared/schema";
import { Skeleton } from "@/components/ui/skeleton";
import { Link } from "wouter";
import { Badge } from "@/components/ui/badge";
import { formatCurrency } from "@/lib/utils/currency-utils";
import { formatDate } from "@/lib/utils/date-utils";
import { MapPin, Calendar, Clock } from "lucide-react";

export function UpcomingGigs() {
  const { data: gigs, isLoading } = useQuery<Gig[]>({ 
    queryKey: ["/api/gigs"],
    queryFn: async () => {
      const res = await fetch("/api/gigs", {
        credentials: "include",
      });
      
      if (!res.ok) {
        throw new Error(`HTTP error! status: ${res.status}`);
      }
      
      return res.json();
    },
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
              // Determine badge color based on status
              const statusColor = 
                gig.status === 'confirmed' ? 'success' :
                gig.status === 'pending' ? 'warning' : 'destructive';
                
              return (
                <div 
                  key={gig.id} 
                  className={`border-l-4 border-${statusColor === 'success' ? 'primary' : statusColor} pl-4 pb-6`}
                >
                  <div className="mb-3">
                    <Link href={`/gigs/${gig.id}`}>
                      <p className="font-semibold hover:text-primary transition-colors cursor-pointer">
                        {gig.title}
                      </p>
                    </Link>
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
                        variant={statusColor === 'success' ? 'default' : statusColor === 'warning' ? 'outline' : 'destructive'}
                        className={`${statusColor === 'success' ? 'bg-secondary/20 text-secondary hover:bg-secondary/30' : ''}`}
                      >
                        {gig.status.charAt(0).toUpperCase() + gig.status.slice(1)}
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
