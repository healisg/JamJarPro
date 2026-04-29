import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Car, TrendingUp, MapPin, Star } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { useState } from "react";
import { MileageLogForm } from "./mileage-log-form";

interface MileageSummary {
  taxYear: string;
  totalMiles: number;
  totalAllowance: number;
  milesRemaining: number;
  progressPercent: number;
  threshold: number;
  tripCount: number;
}

export function MileageSummaryCard() {
  const [isLogFormOpen, setIsLogFormOpen] = useState(false);

  const { data: summary, isLoading } = useQuery<MileageSummary>({
    queryKey: ["/api/mileage/summary"],
    queryFn: async () => {
      const res = await fetch("/api/mileage/summary", { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch mileage summary");
      return res.json();
    },
  });

  if (isLoading) {
    return (
      <Card className="border border-border bg-card">
        <CardHeader className="pb-3">
          <Skeleton className="h-5 w-36" />
        </CardHeader>
        <CardContent className="space-y-3">
          <Skeleton className="h-8 w-24" />
          <Skeleton className="h-2 w-full" />
          <Skeleton className="h-4 w-48" />
        </CardContent>
      </Card>
    );
  }

  const totalMiles = summary?.totalMiles ?? 0;
  const totalAllowance = summary?.totalAllowance ?? 0;
  const progressPercent = summary?.progressPercent ?? 0;
  const milesRemaining = summary?.milesRemaining ?? 10000;
  const threshold = summary?.threshold ?? 10000;
  const taxYear = summary?.taxYear ?? "—";
  const tripCount = summary?.tripCount ?? 0;

  return (
    <>
      <Card className="border border-border bg-card">
        <CardHeader className="pb-2">
          <CardTitle className="flex items-center justify-between text-base text-foreground">
            <span className="flex items-center gap-2">
              <Car className="h-4 w-4 text-primary" />
              Mileage ({taxYear})
            </span>
            <Button
              size="sm"
              variant="outline"
              className="text-xs h-7 border-border text-foreground hover:bg-muted hover:text-primary"
              onClick={() => setIsLogFormOpen(true)}
            >
              + Log Trip
            </Button>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div className="bg-muted/50 rounded-lg p-3 border border-border">
              <div className="flex items-center gap-1.5 mb-1">
                <MapPin className="h-3.5 w-3.5 text-primary" />
                <span className="text-xs text-muted-foreground">Total Miles</span>
              </div>
              <p className="text-xl font-bold text-foreground">{totalMiles.toLocaleString()}</p>
              <p className="text-xs text-muted-foreground">{tripCount} trip{tripCount !== 1 ? "s" : ""}</p>
            </div>
            <div className="bg-muted/50 rounded-lg p-3 border border-border">
              <div className="flex items-center gap-1.5 mb-1">
                <TrendingUp className="h-3.5 w-3.5 text-emerald-500" />
                <span className="text-xs text-muted-foreground">Claimable</span>
              </div>
              <p className="text-xl font-bold text-emerald-600 dark:text-emerald-400">£{totalAllowance.toFixed(2)}</p>
              <p className="text-xs text-muted-foreground">HMRC allowance</p>
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex justify-between text-xs text-muted-foreground">
              <span className="flex items-center gap-1">
                <Star className="h-3 w-3 text-amber-500" />
                £0.45/mile rate
              </span>
              <span>{totalMiles.toLocaleString()} / {threshold.toLocaleString()} miles</span>
            </div>
            <Progress value={progressPercent} className="h-2" />
            <p className="text-xs text-muted-foreground">
              {progressPercent >= 100
                ? "You've reached the 10,000-mile threshold — rate now £0.25/mile"
                : `${milesRemaining.toLocaleString()} miles remaining at £0.45/mile`}
            </p>
          </div>
        </CardContent>
      </Card>

      <MileageLogForm open={isLogFormOpen} onOpenChange={setIsLogFormOpen} />
    </>
  );
}
