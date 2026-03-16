import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Loader2, AlertCircle } from "lucide-react";
import { insertGigSchema, Gig } from "@shared/schema";
import { useState, useEffect } from "react";
import { useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { formatDateForInput } from "@/lib/utils/date-utils";
import { Alert, AlertTitle, AlertDescription } from "@/components/ui/alert";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";

const gigFormSchema = z.object({
  title: z.string().min(2, "Title must be at least 2 characters"),
  venueName: z.string().min(2, "Venue name is required"),
  venueAddress: z.string().optional(),
  city: z.string().optional(),
  country: z.string().optional(),
  date: z.string().refine(val => !isNaN(Date.parse(val)), {
    message: "Valid date is required",
  }),
  time: z.string().optional(),
  endTime: z.string().optional(),
  amount: z.string().optional(),
  status: z.enum(["enquiry", "offer_made", "offer_accepted", "pending_confirmation", "pending_members", "awaiting_confirmation", "confirmed", "cancelled"], {
    errorMap: () => ({ message: "Please select a gig status" })
  }),
  paymentStatus: z.enum(["not_paid", "deposit_paid", "fully_paid"], {
    errorMap: () => ({ message: "Please select a payment status" })
  }),
  notes: z.string().optional(),
  referralSource: z.string().optional(),
});

type GigFormValues = z.infer<typeof gigFormSchema>;

interface GigFormProps {
  gig?: Gig;
  onSuccess?: () => void;
}

function SectionHeader({ title }: { title: string }) {
  return (
    <div className="md:col-span-2 pt-2 pb-1">
      <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground/70">{title}</h3>
      <div className="mt-2 border-b border-border/40" />
    </div>
  );
}

export function GigForm({ gig, onSuccess }: GigFormProps) {
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isCheckingConflicts, setIsCheckingConflicts] = useState(false);
  const [showInvoiceDialog, setShowInvoiceDialog] = useState(false);
  const [createdGigData, setCreatedGigData] = useState<any>(null);
  const [timeConflicts, setTimeConflicts] = useState<{
    hasConflict: boolean;
    conflictingGigs: any[];
    hasExactTimeConflict: boolean;
    hasSameDayConflict?: boolean;
  } | null>(null);

  const defaultAmount = gig?.amount ? Number(gig.amount).toString() : '';

  const defaultValues: GigFormValues = {
    title: gig?.title || "",
    venueName: gig?.venueName || "",
    venueAddress: gig?.venueAddress || "",
    city: gig?.city || "",
    country: gig?.country || "",
    date: gig ? formatDateForInput(new Date(gig.date)) : formatDateForInput(new Date()),
    time: gig?.time || "",
    endTime: gig?.endTime || "",
    amount: defaultAmount,
    status: gig?.status || "enquiry",
    paymentStatus: gig?.paymentStatus || "not_paid",
    notes: gig?.notes || "",
    referralSource: gig?.referralSource || "",
  };

  const form = useForm<GigFormValues>({
    resolver: zodResolver(gigFormSchema),
    defaultValues,
  });

  const checkTimeConflicts = async (date: string, time: string, endTime?: string) => {
    if (!date || !time) return;

    setIsCheckingConflicts(true);
    try {
      const dateObj = new Date(date);

      const response = await apiRequest("POST", "/api/gigs/check-conflicts", {
        date: dateObj.toISOString(),
        time: time,
        endTime: endTime || null,
        bufferHours: 2,
        gigId: gig?.id
      });

      const result = await response.json();

      setTimeConflicts({
        hasConflict: result.hasConflict || false,
        conflictingGigs: result.conflictingGigs || [],
        hasExactTimeConflict: result.hasExactTimeConflict || false,
        hasSameDayConflict: result.hasSameDayConflict || false
      });

      if (result.hasExactTimeConflict) {
        toast({
          title: "BOOKING ERROR",
          description: "You already have a gig scheduled at this exact date and time. Please choose a different time.",
          variant: "destructive",
        });
      } 
      else if (result.hasConflict && !result.hasExactTimeConflict) {
        toast({
          title: "Travel Time Warning",
          description: "Hey there! You have another gig scheduled close to this time. You might want to think about the travel time and sound check needed between gigs.",
        });
      }
    } catch (error) {
      console.error("Error checking time conflicts:", error);
    } finally {
      setIsCheckingConflicts(false);
    }
  };

  useEffect(() => {
    const subscription = form.watch((value, { name }) => {
      if ((name === 'date' || name === 'time' || name === 'endTime') && value.date && value.time) {
        checkTimeConflicts(value.date as string, value.time as string, value.endTime as string);
      }
    });

    return () => subscription.unsubscribe();
  }, [form.watch]);

  const createGigMutation = useMutation({
    mutationFn: async (data: GigFormValues) => {
      const gigData = {
        ...data,
        venueAddress: data.venueAddress || null,
        city: data.city || null,
        country: data.country || null,
        time: data.time || null,
        endTime: data.endTime || null,
        notes: data.notes || null,
      };

      const res = await apiRequest("POST", "/api/gigs", gigData);
      return await res.json();
    },
    onSuccess: (data) => {
      console.log("Gig creation successful, calling onSuccess callback");

      setCreatedGigData(data);
      setShowInvoiceDialog(true);

      toast({
        title: "Gig created successfully!",
        description: "Your gig has been saved.",
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: `Failed to create gig: ${error.message}`,
        variant: "destructive",
      });
    },
    onSettled: () => {
      setIsSubmitting(false);
    }
  });

  const updateGigMutation = useMutation({
    mutationFn: async (data: GigFormValues) => {
      if (!gig) throw new Error("No gig to update");

      const gigData = {
        title: data.title,
        venueName: data.venueName,
        venueAddress: data.venueAddress || null,
        city: data.city || null,
        country: data.country || null,
        date: data.date,
        time: data.time || null,
        endTime: data.endTime || null,
        amount: data.amount,
        status: data.status,
        paymentStatus: data.paymentStatus,
        notes: data.notes || null,
        referralSource: data.referralSource || null,
      };

      const res = await apiRequest("PUT", `/api/gigs/${gig.id}`, gigData);
      return await res.json();
    },
    onSuccess: (data) => {
      console.log("Gig update successful, calling onSuccess callback");

      setCreatedGigData({ ...data, id: gig?.id });
      setShowInvoiceDialog(true);

      toast({
        title: "Gig updated successfully!",
        description: "Your gig has been saved.",
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: `Failed to update gig: ${error.message}`,
        variant: "destructive",
      });
    },
    onSettled: () => {
      setIsSubmitting(false);
    }
  });

  const onSubmit = async (values: GigFormValues) => {
    if (values.date && values.time) {
      await checkTimeConflicts(values.date, values.time, values.endTime);

      if (timeConflicts?.hasExactTimeConflict) {
        toast({
          title: "Booking Not Allowed",
          description: "You already have a gig scheduled at this exact time. Please choose a different time.",
          variant: "destructive",
        });
        setIsSubmitting(false);
        return;
      }
    }

    setIsSubmitting(true);
    if (gig) {
      updateGigMutation.mutate(values);
    } else {
      createGigMutation.mutate(values);
    }
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-5">

          <SectionHeader title="Gig Details" />

          <div className="md:col-span-2">
            <FormField
              control={form.control}
              name="title"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Gig Title</FormLabel>
                  <FormControl>
                    <Input placeholder="e.g., Live at Blue Note" className="h-11" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          <FormField
            control={form.control}
            name="date"
            render={({ field }) => (
              <FormItem>
                <FormLabel className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Date</FormLabel>
                <FormControl>
                  <Input type="date" className="h-11" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <div className="grid grid-cols-2 gap-3">
            <FormField
              control={form.control}
              name="time"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Start Time</FormLabel>
                  <FormControl>
                    <Input type="time" className="h-11" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="endTime"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-xs font-medium uppercase tracking-wide text-muted-foreground">End Time</FormLabel>
                  <FormControl>
                    <Input type="time" className="h-11" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          {timeConflicts?.hasExactTimeConflict && (
            <div className="md:col-span-2">
              <Alert className="border-2 border-red-600 bg-red-100 dark:bg-red-950/30 text-red-900 dark:text-red-200">
                <AlertCircle className="h-5 w-5 text-red-600" />
                <AlertTitle className="text-lg font-bold">BOOKING ERROR</AlertTitle>
                <AlertDescription className="space-y-2">
                  <p className="font-semibold text-red-700">
                    You already have a gig scheduled at this exact date and time.
                    Booking multiple gigs at the same time is not allowed.
                  </p>

                  {timeConflicts.conflictingGigs?.length > 0 && (
                    <div className="text-sm mt-3">
                      <div className="font-medium mb-1">Existing gig(s) at this time:</div>
                      <ul className="list-disc pl-4 space-y-1">
                        {timeConflicts.conflictingGigs.map((gig: any) => (
                          <li key={gig.id || Math.random()}>
                            {gig.title} at {gig.venueName} ({gig.time || "same time"})
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  <p className="text-sm mt-2 font-medium text-red-700">
                    Please select a different time to continue.
                  </p>
                </AlertDescription>
              </Alert>
            </div>
          )}

          {timeConflicts?.hasConflict && !timeConflicts.hasExactTimeConflict && (
            <div className="md:col-span-2">
              <Alert className="border-amber-500 bg-amber-50 dark:bg-amber-950/30 text-amber-900 dark:text-amber-200">
                <AlertCircle className="h-4 w-4 text-amber-600" />
                <AlertTitle className="font-medium">Travel Time Warning</AlertTitle>
                <AlertDescription className="space-y-2">
                  <p>
                    Hey there! You may want to think about the journey time and sound check between gigs. 
                    You have {timeConflicts.conflictingGigs.length} other gig(s) within 2 hours of this time.
                  </p>

                  {timeConflicts.conflictingGigs?.length > 0 && (
                    <div className="text-xs mt-2">
                      <div className="font-medium mb-1">Nearby gigs (within 2 hours):</div>
                      <ul className="list-disc pl-4 space-y-1">
                        {timeConflicts.conflictingGigs.map((gig: any) => (
                          <li key={gig.id || Math.random()}>
                            {gig.title} at {gig.venueName} ({gig.time || "time not specified"})
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </AlertDescription>
              </Alert>
            </div>
          )}

          <SectionHeader title="Venue Details" />

          <div className="md:col-span-2">
            <FormField
              control={form.control}
              name="venueName"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Venue Name</FormLabel>
                  <FormControl>
                    <Input placeholder="Venue name" className="h-11" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          <div className="md:col-span-2">
            <FormField
              control={form.control}
              name="venueAddress"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Address (Optional)</FormLabel>
                  <FormControl>
                    <Input placeholder="Venue address" className="h-11" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          <FormField
            control={form.control}
            name="city"
            render={({ field }) => (
              <FormItem>
                <FormLabel className="text-xs font-medium uppercase tracking-wide text-muted-foreground">City (Optional)</FormLabel>
                <FormControl>
                  <Input placeholder="City" className="h-11" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="country"
            render={({ field }) => (
              <FormItem>
                <FormLabel className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Country (Optional)</FormLabel>
                <FormControl>
                  <Input placeholder="Country" className="h-11" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <SectionHeader title="Status & Payment" />

          <FormField
            control={form.control}
            name="status"
            render={({ field }) => (
              <FormItem>
                <FormLabel className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Gig Status</FormLabel>
                <Select
                  value={field.value}
                  onValueChange={field.onChange}
                >
                  <FormControl>
                    <SelectTrigger className="h-11">
                      <SelectValue placeholder="Select gig status" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    <SelectItem value="enquiry">Enquiry</SelectItem>
                    <SelectItem value="offer_made">Offer Made</SelectItem>
                    <SelectItem value="offer_accepted">Offer Accepted</SelectItem>
                    <SelectItem value="pending_confirmation">Pending Confirmation</SelectItem>
                    <SelectItem value="pending_members">Pending Members</SelectItem>
                    <SelectItem value="awaiting_confirmation">Awaiting Confirmation</SelectItem>
                    <SelectItem value="confirmed">Confirmed</SelectItem>
                    <SelectItem value="cancelled">Cancelled</SelectItem>
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="paymentStatus"
            render={({ field }) => (
              <FormItem>
                <FormLabel className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Payment Status</FormLabel>
                <Select
                  value={field.value}
                  onValueChange={field.onChange}
                >
                  <FormControl>
                    <SelectTrigger className="h-11">
                      <SelectValue placeholder="Select payment status" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    <SelectItem value="not_paid">Not Paid</SelectItem>
                    <SelectItem value="deposit_paid">Deposit Paid</SelectItem>
                    <SelectItem value="fully_paid">Fully Paid</SelectItem>
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="amount"
            render={({ field }) => (
              <FormItem>
                <FormLabel className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Invoice Amount</FormLabel>
                <FormControl>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground">£</span>
                    <Input 
                      placeholder="0.00" 
                      className="pl-7 h-11" 
                      {...field}
                      onChange={(e) => {
                        const value = e.target.value.replace(/[^0-9.]/g, '');
                        const parts = value.split('.');
                        const formatted = parts.length > 2 
                          ? `${parts[0]}.${parts.slice(1).join('')}` 
                          : value;
                        field.onChange(formatted);
                      }}
                    />
                  </div>
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="referralSource"
            render={({ field }) => (
              <FormItem>
                <FormLabel className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Referral Source (Optional)</FormLabel>
                <Select
                  value={field.value}
                  onValueChange={field.onChange}
                >
                  <FormControl>
                    <SelectTrigger className="h-11">
                      <SelectValue placeholder="How did you hear about this gig?" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    <SelectItem value="word_of_mouth">Word of Mouth/Recommendation</SelectItem>
                    <SelectItem value="youtube">YouTube</SelectItem>
                    <SelectItem value="instagram">Instagram</SelectItem>
                    <SelectItem value="facebook">Facebook</SelectItem>
                    <SelectItem value="twitter">Twitter/X</SelectItem>
                    <SelectItem value="tiktok">TikTok</SelectItem>
                    <SelectItem value="linkedin">LinkedIn</SelectItem>
                    <SelectItem value="website">Website/Online Search</SelectItem>
                    <SelectItem value="email_marketing">Email Marketing</SelectItem>
                    <SelectItem value="event_platform">Event Platform (Eventbrite, etc.)</SelectItem>
                    <SelectItem value="music_platform">Music Platform (Spotify, Bandcamp, etc.)</SelectItem>
                    <SelectItem value="previous_client">Previous Client</SelectItem>
                    <SelectItem value="venue_referral">Venue Referral</SelectItem>
                    <SelectItem value="agent_manager">Agent/Manager</SelectItem>
                    <SelectItem value="networking_event">Networking Event</SelectItem>
                    <SelectItem value="advertising">Paid Advertising</SelectItem>
                    <SelectItem value="other">Other</SelectItem>
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />

          <SectionHeader title="Notes" />

          <div className="md:col-span-2">
            <FormField
              control={form.control}
              name="notes"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Notes (Optional)</FormLabel>
                  <FormControl>
                    <Textarea 
                      rows={3} 
                      placeholder="Event setup / soundcheck..." 
                      className="resize-none"
                      {...field} 
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
        </div>

        <div className="flex flex-col gap-3 pt-4">
          <Button 
            type="submit"
            className="w-full h-12 text-sm font-semibold"
            disabled={isSubmitting || timeConflicts?.hasExactTimeConflict}
          >
            {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            {gig ? "Update" : "Save"} Gig
          </Button>
          <Button
            type="button"
            variant="outline"
            className="w-full h-11 text-sm"
            onClick={() => onSuccess && onSuccess()}
          >
            Cancel
          </Button>
        </div>
      </form>
      <Dialog open={showInvoiceDialog} onOpenChange={(open) => {
        if (!open) {
          setShowInvoiceDialog(false);
          if (onSuccess) onSuccess();
        }
      }}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Create Invoice</DialogTitle>
            <DialogDescription>
              Would you like to create an invoice for this gig?
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-3">
            <Button 
              onClick={() => {
                setShowInvoiceDialog(false);

                if (createdGigData?.id) {
                  window.location.href = `/documents?gig=${createdGigData.id}&tab=created-invoices`;
                }

                setTimeout(() => {
                  if (onSuccess) onSuccess();
                }, 100);
              }}
              className="w-full h-12 text-sm font-semibold"
            >
              Yes, Create Invoice
            </Button>
            <Button 
              variant="outline" 
              onClick={() => {
                setShowInvoiceDialog(false);
                setTimeout(() => {
                  if (onSuccess) onSuccess();
                }, 100);
              }}
              className="w-full h-11 text-sm"
            >
              No, Thanks
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </Form>
  );
}