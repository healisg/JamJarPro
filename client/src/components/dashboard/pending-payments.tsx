import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Gig } from "@shared/schema";
import { Skeleton } from "@/components/ui/skeleton";
import { Link } from "wouter";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatCurrency } from "@/lib/utils/currency-utils";
import { formatDate, getDaysUntil } from "@/lib/utils/date-utils";
import { useToast } from "@/hooks/use-toast";

export function PendingPayments() {
  const { toast } = useToast();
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
  
  // Filter gigs with pending payments
  const pendingPayments = gigs
    ?.filter(gig => 
      gig.paymentStatus !== 'fully_paid' && 
      gig.amount !== null && 
      gig.amount > 0
    )
    .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
    .slice(0, 3);
  
  const handleSendReminder = (e: React.MouseEvent, gig: Gig) => {
    e.preventDefault();
    e.stopPropagation();
    
    // In a real app, this would send an actual reminder
    toast({
      title: "Reminder Sent",
      description: `Payment reminder sent for ${gig.title}`,
    });
  };
  
  return (
    <Card>
      <CardHeader className="flex flex-row justify-between items-center pb-2">
        <CardTitle>Pending Payments</CardTitle>
        <Link href="/payments" className="text-primary text-sm hover:underline">
          View All
        </Link>
      </CardHeader>
      
      <CardContent>
        {isLoading ? (
          <div className="space-y-4">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="border border-border rounded-lg p-4">
                <div className="space-y-2">
                  <div className="flex justify-between">
                    <Skeleton className="h-5 w-32" />
                    <Skeleton className="h-5 w-20" />
                  </div>
                  <Skeleton className="h-4 w-full" />
                  <div className="flex justify-between mt-2">
                    <Skeleton className="h-7 w-24 rounded-full" />
                    <Skeleton className="h-7 w-28" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : !pendingPayments?.length ? (
          <div className="text-center py-8 text-muted-foreground">
            No pending payments
          </div>
        ) : (
          <div className="space-y-4">
            {pendingPayments.map((gig) => {
              const daysUntil = getDaysUntil(gig.date);
              const isOverdue = daysUntil < 0;
              
              return (
                <Link key={gig.id} href={`/gigs/${gig.id}`}>
                  <div className="border border-border rounded-lg p-4 hover:border-primary hover:shadow-sm transition-all duration-200 cursor-pointer">
                    <div className="flex justify-between items-start mb-2">
                      <p className="font-medium">{gig.title}</p>
                      <span className="font-semibold text-primary">
                        {formatCurrency(Number(gig.amount))}
                      </span>
                    </div>
                    <p className="text-sm text-muted-foreground mb-2">
                      {gig.paymentStatus === 'deposit_paid' ? 'Deposit Paid' : 'Performance Fee'} • {formatDate(gig.date)}
                    </p>
                    <div className="flex justify-between items-center mt-3">
                      <Badge 
                        variant={isOverdue ? "destructive" : "outline"}
                        className={isOverdue ? "" : "bg-amber-500/20 text-amber-600 hover:bg-amber-500/30"}
                      >
                        {isOverdue 
                          ? 'Overdue' 
                          : daysUntil === 0 
                            ? 'Due today'
                            : `Due in ${daysUntil} days`}
                      </Badge>
                      <Button 
                        variant="ghost" 
                        size="sm"
                        className="text-primary hover:text-primary/80"
                        onClick={(e) => handleSendReminder(e, gig)}
                      >
                        Send Reminder
                      </Button>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
