import { useQuery } from "@tanstack/react-query";
import { Skeleton } from "@/components/ui/skeleton";
import { formatCurrency } from "@/lib/utils/currency-utils";
import { 
  TrendingUp, 
  TrendingDown, 
  DollarSign, 
  FileText, 
  Music, 
  Clock 
} from "lucide-react";

export function StatsOverview() {
  const { data: stats, isLoading } = useQuery({
    queryKey: ["/api/stats"],
    queryFn: async () => {
      const res = await fetch("/api/stats", {
        credentials: "include",
      });
      
      if (!res.ok) {
        throw new Error(`HTTP error! status: ${res.status}`);
      }
      
      return res.json();
    },
  });

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-6">
        {[...Array(4)].map((_, i) => (
          <div key={i} className="stat-card">
            <div className="flex justify-between items-start">
              <div className="space-y-2">
                <Skeleton className="h-4 w-24" />
                <Skeleton className="h-7 w-32" />
                <Skeleton className="h-4 w-28" />
              </div>
              <Skeleton className="h-10 w-10 rounded-lg" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-6">
      {/* Monthly Income */}
      <div className="stat-card">
        <div className="flex justify-between items-start">
          <div>
            <p className="text-muted-foreground text-sm">Monthly Income</p>
            <h3 className="text-2xl font-semibold mt-1">
              {formatCurrency(stats?.totalIncome || 0)}
            </h3>
            <p className="text-secondary text-sm flex items-center mt-1">
              <TrendingUp className="h-3 w-3 mr-1" /> 12% from last month
            </p>
          </div>
          <div className="bg-primary/10 p-3 rounded-lg">
            <DollarSign className="h-5 w-5 text-primary" />
          </div>
        </div>
      </div>

      {/* Monthly Expenses */}
      <div className="stat-card">
        <div className="flex justify-between items-start">
          <div>
            <p className="text-muted-foreground text-sm">Monthly Expenses</p>
            <h3 className="text-2xl font-semibold mt-1">
              {formatCurrency(stats?.totalExpenses || 0)}
            </h3>
            <p className="text-destructive text-sm flex items-center mt-1">
              <TrendingUp className="h-3 w-3 mr-1" /> 8% from last month
            </p>
          </div>
          <div className="bg-destructive/10 p-3 rounded-lg">
            <FileText className="h-5 w-5 text-destructive" />
          </div>
        </div>
      </div>

      {/* Upcoming Gigs */}
      <div className="stat-card">
        <div className="flex justify-between items-start">
          <div>
            <p className="text-muted-foreground text-sm">Upcoming Gigs</p>
            <h3 className="text-2xl font-semibold mt-1">
              {stats?.pendingGigs || 0}
            </h3>
            <p className="text-primary text-sm flex items-center mt-1">
              Next: {stats?.nextGigDate || 'No upcoming gigs'}
            </p>
          </div>
          <div className="bg-secondary/10 p-3 rounded-lg">
            <Music className="h-5 w-5 text-secondary" />
          </div>
        </div>
      </div>

      {/* Pending Payments */}
      <div className="stat-card">
        <div className="flex justify-between items-start">
          <div>
            <p className="text-muted-foreground text-sm">Pending Payments</p>
            <h3 className="text-2xl font-semibold mt-1">
              {formatCurrency(stats?.pendingPayments || 0)}
            </h3>
            <p className="text-amber-500 text-sm flex items-center mt-1">
              <Clock className="h-3 w-3 mr-1" /> {stats?.pendingPaymentsCount || 0} payments pending
            </p>
          </div>
          <div className="bg-amber-500/10 p-3 rounded-lg">
            <DollarSign className="h-5 w-5 text-amber-500" />
          </div>
        </div>
      </div>
    </div>
  );
}
