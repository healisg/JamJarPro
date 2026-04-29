import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Car, MapPin, MoreVertical, Trash2, Plus, Navigation, Star, TrendingUp } from "lucide-react";
import { MileageLogForm } from "./mileage-log-form";
import { MileageLog } from "@shared/schema";
import { format } from "date-fns";

interface MileageSummary {
  taxYear: string;
  totalMiles: number;
  totalAllowance: number;
  milesRemaining: number;
  progressPercent: number;
  threshold: number;
  tripCount: number;
}

const PURPOSE_LABELS: Record<string, string> = {
  gig_travel: "Gig Travel",
  equipment_collection: "Equipment Collection",
  rehearsal: "Rehearsal",
  meeting: "Meeting",
  other: "Other",
};

export function MileageTab() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [isLogFormOpen, setIsLogFormOpen] = useState(false);
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);

  const { data: summary, isLoading: summaryLoading } = useQuery<MileageSummary>({
    queryKey: ["/api/mileage/summary"],
    queryFn: async () => {
      const res = await fetch("/api/mileage/summary", { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch mileage summary");
      return res.json();
    },
  });

  const { data: logs, isLoading: logsLoading, refetch } = useQuery<MileageLog[]>({
    queryKey: ["/api/mileage"],
    queryFn: async () => {
      const res = await fetch("/api/mileage", { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch mileage logs");
      return res.json();
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      await apiRequest("DELETE", `/api/mileage/${id}`);
    },
    onSuccess: async () => {
      await refetch();
      queryClient.invalidateQueries({ queryKey: ["/api/mileage/summary"] });
      queryClient.invalidateQueries({ queryKey: ["/api/expenses"] });
      queryClient.invalidateQueries({ queryKey: ["/api/stats"] });
      toast({
        title: "Trip deleted",
        description: "The mileage log and associated expense have been removed.",
      });
      setDeleteId(null);
      setIsDeleteDialogOpen(false);
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleDeleteClick = (id: number) => {
    setDeleteId(id);
    setIsDeleteDialogOpen(true);
  };

  const totalMiles = summary?.totalMiles ?? 0;
  const totalAllowance = summary?.totalAllowance ?? 0;
  const progressPercent = summary?.progressPercent ?? 0;
  const milesRemaining = summary?.milesRemaining ?? 10000;
  const taxYear = summary?.taxYear ?? "";
  const tripCount = summary?.tripCount ?? 0;

  return (
    <div className="space-y-5">
      {/* Summary Banner */}
      <div className="bg-gradient-to-r from-blue-600 to-indigo-600 rounded-xl p-5 text-white">
        <div className="flex items-center justify-between mb-4">
          <div>
            <p className="text-blue-100 text-sm">HMRC Mileage Allowance {taxYear}</p>
            <p className="text-3xl font-bold">£{totalAllowance.toFixed(2)}</p>
          </div>
          <div className="bg-white/20 p-3 rounded-xl">
            <Car className="h-6 w-6" />
          </div>
        </div>
        <div className="grid grid-cols-3 gap-3 mb-4">
          <div className="bg-white/10 rounded-lg p-2 text-center">
            <p className="text-lg font-bold">{totalMiles.toLocaleString()}</p>
            <p className="text-xs text-blue-100">Total miles</p>
          </div>
          <div className="bg-white/10 rounded-lg p-2 text-center">
            <p className="text-lg font-bold">{tripCount}</p>
            <p className="text-xs text-blue-100">Trips</p>
          </div>
          <div className="bg-white/10 rounded-lg p-2 text-center">
            <p className="text-lg font-bold">{milesRemaining.toLocaleString()}</p>
            <p className="text-xs text-blue-100">Miles to threshold</p>
          </div>
        </div>
        <div className="space-y-1">
          <div className="flex justify-between text-xs text-blue-100">
            <span className="flex items-center gap-1">
              <Star className="h-3 w-3 text-yellow-300" />
              £0.45/mile rate progress
            </span>
            <span>{Math.min(progressPercent, 100)}%</span>
          </div>
          <Progress
            value={progressPercent}
            className="h-2 bg-white/20 [&>div]:bg-card"
          />
          {progressPercent >= 100 ? (
            <p className="text-xs text-yellow-200">Rate now £0.25/mile beyond 10,000 miles</p>
          ) : (
            <p className="text-xs text-blue-100">{milesRemaining.toLocaleString()} miles remaining at £0.45/mile</p>
          )}
        </div>
      </div>

      {/* Actions */}
      <div className="flex justify-between items-center">
        <h2 className="text-base font-semibold text-foreground">Trip Log</h2>
        <Button
          size="sm"
          onClick={() => setIsLogFormOpen(true)}
          className="gap-2"
        >
          <Plus className="h-4 w-4" />
          Log Trip
        </Button>
      </div>

      {/* Trip List */}
      {logsLoading || summaryLoading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <Card key={i} className="p-4">
              <div className="flex gap-3">
                <Skeleton className="h-9 w-9 rounded-full" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-4 w-48" />
                  <Skeleton className="h-3 w-32" />
                </div>
                <Skeleton className="h-5 w-16" />
              </div>
            </Card>
          ))}
        </div>
      ) : !logs || logs.length === 0 ? (
        <Card className="border-dashed border-2 border-blue-200 bg-blue-50/50">
          <CardContent className="flex flex-col items-center justify-center py-10 text-center">
            <div className="bg-blue-100 rounded-full p-4 mb-4">
              <Car className="h-8 w-8 text-blue-500" />
            </div>
            <h3 className="font-semibold text-foreground mb-1">No trips logged yet</h3>
            <p className="text-sm text-muted-foreground mb-4 max-w-xs">
              Start logging your business trips to claim HMRC mileage allowance (£0.45/mile).
            </p>
            <Button onClick={() => setIsLogFormOpen(true)} size="sm" className="gap-2">
              <Plus className="h-4 w-4" />
              Log Your First Trip
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {logs.map((log) => (
            <Card key={log.id} className="hover:shadow-sm transition-shadow">
              <CardContent className="p-4">
                <div className="flex items-start gap-3">
                  <div className="bg-blue-100 rounded-full p-2 mt-0.5 flex-shrink-0">
                    <Car className="h-4 w-4 text-blue-600" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-foreground flex items-center gap-1.5 flex-wrap">
                          <span className="flex items-center gap-1">
                            <MapPin className="h-3.5 w-3.5 text-green-500 flex-shrink-0" />
                            <span className="truncate">{log.origin}</span>
                          </span>
                          <span className="text-muted-foreground">→</span>
                          <span className="flex items-center gap-1">
                            <Navigation className="h-3.5 w-3.5 text-red-500 flex-shrink-0" />
                            <span className="truncate">{log.destination}</span>
                          </span>
                        </p>
                        <div className="flex items-center gap-2 mt-1 flex-wrap">
                          <span className="text-xs text-muted-foreground">
                            {format(new Date(log.date), "d MMM yyyy")}
                          </span>
                          <Badge variant="secondary" className="text-xs py-0 px-1.5">
                            {PURPOSE_LABELS[log.purpose ?? "other"] ?? log.purpose}
                          </Badge>
                          <span className="text-xs text-muted-foreground">
                            {parseFloat(String(log.distanceMiles)).toFixed(1)} miles
                          </span>
                        </div>
                        {log.notes && (
                          <p className="text-xs text-muted-foreground mt-1 truncate">{log.notes}</p>
                        )}
                      </div>
                      <div className="flex items-center gap-2 flex-shrink-0">
                        <div className="text-right">
                          <p className="text-sm font-bold text-green-700">
                            £{parseFloat(String(log.allowanceAmount)).toFixed(2)}
                          </p>
                          <p className="text-xs text-muted-foreground flex items-center gap-0.5 justify-end">
                            <TrendingUp className="h-3 w-3" />
                            allowance
                          </p>
                        </div>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon" className="h-7 w-7">
                              <MoreVertical className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem
                              className="text-destructive focus:text-destructive"
                              onClick={() => handleDeleteClick(log.id)}
                            >
                              <Trash2 className="h-4 w-4 mr-2" />
                              Delete
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <MileageLogForm
        open={isLogFormOpen}
        onOpenChange={setIsLogFormOpen}
        onSuccess={() => {
          refetch();
          queryClient.invalidateQueries({ queryKey: ["/api/mileage/summary"] });
        }}
      />

      <AlertDialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete trip?</AlertDialogTitle>
            <AlertDialogDescription>
              This will also delete the associated travel expense. This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={() => deleteId && deleteMutation.mutate(deleteId)}
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
