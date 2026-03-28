import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { MapPin, Navigation, Car, Loader2, Info } from "lucide-react";
import { Gig } from "@shared/schema";
import { format } from "date-fns";

const mileageFormSchema = z.object({
  date: z.string().min(1, "Date is required"),
  origin: z.string().min(2, "Origin is required"),
  destination: z.string().min(2, "Destination is required"),
  distanceMiles: z.coerce.number().positive("Distance must be a positive number"),
  purpose: z.enum(["gig_travel", "equipment_collection", "rehearsal", "meeting", "other"]),
  gigId: z.coerce.number().nullable().optional(),
  notes: z.string().optional(),
});

type MileageFormValues = z.infer<typeof mileageFormSchema>;

interface MileageLogFormProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  defaultGigId?: number;
  defaultOrigin?: string;
  defaultDestination?: string;
  defaultDate?: string;
  defaultDistanceMiles?: number;
  onSuccess?: () => void;
}

const PURPOSE_LABELS: Record<string, string> = {
  gig_travel: "Gig Travel",
  equipment_collection: "Equipment Collection",
  rehearsal: "Rehearsal",
  meeting: "Meeting",
  other: "Other",
};

export function MileageLogForm({
  open,
  onOpenChange,
  defaultGigId,
  defaultOrigin,
  defaultDestination,
  defaultDate,
  defaultDistanceMiles,
  onSuccess,
}: MileageLogFormProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: gigs } = useQuery<Gig[]>({
    queryKey: ["/api/gigs"],
    enabled: open,
  });

  const form = useForm<MileageFormValues>({
    resolver: zodResolver(mileageFormSchema),
    defaultValues: {
      date: defaultDate ?? new Date().toISOString().split("T")[0],
      origin: defaultOrigin ?? "",
      destination: defaultDestination ?? "",
      distanceMiles: defaultDistanceMiles ?? undefined,
      purpose: "gig_travel",
      gigId: defaultGigId ?? null,
      notes: "",
    },
  });

  const distanceMiles = form.watch("distanceMiles");
  const estimatedAllowance =
    distanceMiles && !isNaN(Number(distanceMiles))
      ? `~£${(Number(distanceMiles) * 0.45).toFixed(2)}`
      : null;

  const createMutation = useMutation({
    mutationFn: async (data: MileageFormValues) => {
      const res = await apiRequest("POST", "/api/mileage", data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/mileage"] });
      queryClient.invalidateQueries({ queryKey: ["/api/expenses"] });
      queryClient.invalidateQueries({ queryKey: ["/api/stats"] });
      toast({
        title: "Trip logged",
        description: "Your mileage has been logged and a travel expense has been created automatically.",
      });
      form.reset();
      onOpenChange(false);
      onSuccess?.();
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to log mileage. Please try again.",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: MileageFormValues) => {
    createMutation.mutate(data);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[540px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Car className="h-5 w-5 text-blue-600" />
            Log Mileage Trip
          </DialogTitle>
          <DialogDescription>
            Record a business trip. HMRC allowance will be calculated automatically (£0.45/mile for first 10,000 miles, £0.25/mile after).
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 pt-2">
            <FormField
              control={form.control}
              name="date"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Date</FormLabel>
                  <FormControl>
                    <Input type="date" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="origin"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5 text-green-600" />
                      From
                    </FormLabel>
                    <FormControl>
                      <Input placeholder="e.g. Home, Manchester" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="destination"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="flex items-center gap-1">
                      <Navigation className="h-3.5 w-3.5 text-red-600" />
                      To
                    </FormLabel>
                    <FormControl>
                      <Input placeholder="e.g. The O2, London" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="distanceMiles"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Distance (miles)</FormLabel>
                  <FormControl>
                    <Input
                      type="number"
                      min="0.1"
                      step="0.1"
                      placeholder="e.g. 45.5"
                      {...field}
                      value={field.value ?? ""}
                    />
                  </FormControl>
                  {estimatedAllowance && (
                    <FormDescription className="flex items-center gap-1 text-green-700">
                      <Info className="h-3.5 w-3.5" />
                      Estimated allowance: {estimatedAllowance} (at £0.45/mile rate)
                    </FormDescription>
                  )}
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="purpose"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Purpose</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select purpose" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {Object.entries(PURPOSE_LABELS).map(([value, label]) => (
                        <SelectItem key={value} value={value}>
                          {label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="gigId"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Linked Gig (Optional)</FormLabel>
                  <Select
                    onValueChange={(val) => field.onChange(val === "none" ? null : parseInt(val))}
                    value={field.value?.toString() ?? "none"}
                  >
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select a gig (optional)" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="none">None</SelectItem>
                      {gigs?.map((gig) => (
                        <SelectItem key={gig.id} value={gig.id.toString()}>
                          {gig.title} — {format(new Date(gig.date), "d MMM yyyy")}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormDescription>Link this trip to a specific gig for tracking</FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="notes"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Notes (Optional)</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="Any additional details about this trip"
                      className="resize-none"
                      rows={2}
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="flex justify-end gap-3 pt-2">
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={createMutation.isPending}>
                {createMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Log Trip
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
