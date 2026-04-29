import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Gig } from "@shared/schema";
import { Skeleton } from "@/components/ui/skeleton";
import { Link } from "wouter";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatCurrency } from "@/lib/utils/currency-utils";
import { formatDate, getDaysUntil } from "@/lib/utils/date-utils";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Bell, AlertCircle, Loader2 } from "lucide-react";

function daysSince(date: Date | string | null | undefined): number | null {
  if (!date) return null;
  const d = typeof date === "string" ? new Date(date) : date;
  const now = new Date();
  return Math.floor((now.getTime() - d.getTime()) / (1000 * 60 * 60 * 24));
}

export function PendingPayments() {
  const { toast } = useToast();
  const { data: gigs, isLoading } = useQuery<Gig[]>({
    queryKey: ["/api/gigs"],
    queryFn: async () => {
      const res = await fetch("/api/gigs", { credentials: "include" });
      if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);
      return res.json();
    },
  });

  const sendReminderMutation = useMutation({
    mutationFn: async (gigId: number) => {
      const res = await apiRequest("POST", `/api/gigs/${gigId}/send-reminder`);
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Failed to send reminder");
      }
      return res.json();
    },
    onSuccess: (_, gigId) => {
      queryClient.invalidateQueries({ queryKey: ["/api/gigs"] });
      toast({ title: "Reminder Sent", description: "Payment reminder emailed to the client." });
    },
    onError: (error: Error) => {
      toast({ title: "Couldn't Send Reminder", description: error.message, variant: "destructive" });
    },
  });

  const gigsWithNoFee = gigs?.filter(
    g => g.paymentStatus !== "fully_paid" && (g.amount === null || Number(g.amount) === 0)
  ) ?? [];

  const pendingPayments = gigs
    ?.filter(g => g.paymentStatus !== "fully_paid" && g.amount !== null && Number(g.amount) > 0)
    .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
    .slice(0, 3) ?? [];

  const hasContent = pendingPayments.length > 0 || gigsWithNoFee.length > 0;

  return (
    <Card>
      <CardHeader className="flex flex-row justify-between items-center pb-2">
        <CardTitle className="flex items-center gap-2">
          <Bell className="h-5 w-5 text-amber-500" />
          Pending Payments
        </CardTitle>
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
        ) : !hasContent ? (
          <div className="text-center py-8 text-muted-foreground">
            No pending payments
          </div>
        ) : (
          <div className="space-y-4">
            {pendingPayments.map((gig) => {
              const daysUntil = getDaysUntil(gig.date);
              const isOverdue = daysUntil < 0;
              const daysSinceReminder = daysSince(gig.lastReminderSentAt);
              const isPending = sendReminderMutation.isPending && sendReminderMutation.variables === gig.id;
              const hasEmail = !!gig.venueEmail;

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
                      {gig.paymentStatus === "deposit_paid" ? "Deposit Paid" : "Performance Fee"} • {formatDate(gig.date)}
                    </p>
                    <div className="flex justify-between items-center mt-3 flex-wrap gap-2">
                      <div className="flex items-center gap-2 flex-wrap">
                        <Badge
                          variant={isOverdue ? "destructive" : "outline"}
                          className={isOverdue ? "" : "bg-amber-500/20 text-amber-600 hover:bg-amber-500/30"}
                        >
                          {isOverdue
                            ? `Overdue ${Math.abs(daysUntil)}d`
                            : daysUntil === 0
                            ? "Due today"
                            : `Due in ${daysUntil} days`}
                        </Badge>
                        {daysSinceReminder !== null && (
                          <span className="text-xs text-muted-foreground">
                            {daysSinceReminder === 0
                              ? "Reminded today"
                              : daysSinceReminder === 1
                              ? "Reminded yesterday"
                              : `Last reminded ${daysSinceReminder}d ago`}
                          </span>
                        )}
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-primary hover:text-primary/80"
                        disabled={isPending || !hasEmail}
                        title={hasEmail ? "Send payment reminder email" : "Add a venue email to this gig to send reminders"}
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          sendReminderMutation.mutate(gig.id);
                        }}
                      >
                        {isPending ? (
                          <><Loader2 className="h-3 w-3 mr-1 animate-spin" /> Sending…</>
                        ) : (
                          "Send Reminder"
                        )}
                      </Button>
                    </div>
                    {!hasEmail && (
                      <p className="text-xs text-muted-foreground mt-2 flex items-center gap-1">
                        <AlertCircle className="h-3 w-3" />
                        Add a venue email to enable reminders
                      </p>
                    )}
                  </div>
                </Link>
              );
            })}

            {gigsWithNoFee.length > 0 && (
              <div className="border border-dashed border-amber-300 bg-amber-50 dark:border-amber-500/40 dark:bg-amber-500/10 rounded-lg p-4">
                <p className="text-sm font-medium text-amber-800 dark:text-amber-200 flex items-center gap-2">
                  <AlertCircle className="h-4 w-4" />
                  {gigsWithNoFee.length} gig{gigsWithNoFee.length > 1 ? "s" : ""} with no fee set
                </p>
                <p className="text-xs text-amber-700 dark:text-amber-300/90 mt-1">
                  Add a fee to track what you're owed and send reminders.
                </p>
                <div className="mt-2 space-y-1">
                  {gigsWithNoFee.slice(0, 2).map(g => (
                    <Link key={g.id} href={`/gigs/${g.id}`}>
                      <span
                        className="block text-xs text-primary hover:underline cursor-pointer"
                        onClick={(e) => e.stopPropagation()}
                      >
                        {g.title} — {formatDate(g.date)}
                      </span>
                    </Link>
                  ))}
                  {gigsWithNoFee.length > 2 && (
                    <p className="text-xs text-amber-700 dark:text-amber-300/90">+{gigsWithNoFee.length - 2} more</p>
                  )}
                </div>
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
