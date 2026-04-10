import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Loader2, AlertCircle } from "lucide-react";
import { insertGigSchema, Gig, type Client } from "@shared/schema";
import { useState, useEffect } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { formatDateForInput } from "@/lib/utils/date-utils";
import { Alert, AlertTitle, AlertDescription } from "@/components/ui/alert";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";

// Convert the insert schema to a form schema
const gigFormSchema = z.object({
  title: z.string().min(2, "Title must be at least 2 characters"),
  venueName: z.string().min(2, "Venue name is required"),
  venueAddress: z.string().optional(),
  city: z.string().optional(),
  country: z.string().optional(),
  date: z.string().refine(val => !isNaN(Date.parse(val)), {
    message: "Valid date is required",
  }),
  endDate: z.string().optional(),
  time: z.string().optional(),
  endTime: z.string().optional(),
  amount: z.string().optional(),
  status: z.enum(["enquiry", "offer_made", "offer_accepted", "pending_confirmation", "pending_members", "awaiting_confirmation", "confirmed", "cancelled", "quote_sent"], {
    errorMap: () => ({ message: "Please select a gig status" })
  }),
  paymentStatus: z.enum(["not_paid", "deposit_paid", "fully_paid"], {
    errorMap: () => ({ message: "Please select a payment status" })
  }),
  notes: z.string().optional(),
  referralSource: z.string().optional(),
  clientId: z.number().nullable().optional(),
  venueContact: z.string().optional(),
  venueEmail: z.string().optional(),
  venuePhone: z.string().optional(),
});

type GigFormValues = z.infer<typeof gigFormSchema>;

interface GigFormProps {
  gig?: Gig;
  onSuccess?: () => void;
}

export function GigForm({ gig, onSuccess }: GigFormProps) {
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isCheckingConflicts, setIsCheckingConflicts] = useState(false);
  const [showInvoiceDialog, setShowInvoiceDialog] = useState(false);
  const [showGigLimitDialog, setShowGigLimitDialog] = useState(false);
  const [createdGigData, setCreatedGigData] = useState<any>(null);
  const [contactSearch, setContactSearch] = useState("");

  const { data: contacts = [] } = useQuery<Client[]>({
    queryKey: ["/api/clients"],
    queryFn: async () => {
      const res = await fetch('/api/clients', { credentials: 'include' });
      if (!res.ok) throw new Error(`Failed to load clients: ${res.status}`);
      return res.json();
    },
  });
  const [timeConflicts, setTimeConflicts] = useState<{
    hasConflict: boolean;
    conflictingGigs: any[];
    hasExactTimeConflict: boolean;
    hasSameDayConflict?: boolean;
  } | null>(null);

  // Parse amount for editing
  const defaultAmount = gig?.amount ? Number(gig.amount).toString() : '';

  // Default form values
  const defaultValues: GigFormValues = {
    title: gig?.title || "",
    venueName: gig?.venueName || "",
    venueAddress: gig?.venueAddress || "",
    city: gig?.city || "",
    country: gig?.country || "",
    date: gig ? formatDateForInput(new Date(gig.date)) : formatDateForInput(new Date()),
    endDate: gig?.endDate ? formatDateForInput(new Date(gig.endDate)) : "",
    time: gig?.time || "",
    endTime: gig?.endTime || "", // Added endTime default value
    amount: defaultAmount,
    status: gig?.status || "enquiry",
    paymentStatus: gig?.paymentStatus || "not_paid",
    notes: gig?.notes || "",
    referralSource: gig?.referralSource || "",
    clientId: gig?.clientId ?? null,
    venueContact: gig?.venueContact || "",
    venueEmail: gig?.venueEmail || "",
    venuePhone: gig?.venuePhone || "",
  };

  // Initialize the form
  const form = useForm<GigFormValues>({
    resolver: zodResolver(gigFormSchema),
    defaultValues,
  });

  // Check for time conflicts function
  const checkTimeConflicts = async (date: string, time: string, endTime?: string) => {
    if (!date || !time) return;

    setIsCheckingConflicts(true);
    try {
      // Create a date object from the form values
      const dateObj = new Date(date);

      // Send the date and time to check for conflicts
      const response = await apiRequest("POST", "/api/gigs/check-conflicts", {
        date: dateObj.toISOString(),
        time: time,
        endTime: endTime || null, // Pass endTime to the API
        bufferHours: 2,
        gigId: gig?.id
      });

      const result = await response.json();


      // Update the conflicts state
      setTimeConflicts({
        hasConflict: result.hasConflict || false,
        conflictingGigs: result.conflictingGigs || [],
        hasExactTimeConflict: result.hasExactTimeConflict || false,
        hasSameDayConflict: result.hasSameDayConflict || false
      });

      // If exact time conflict exists, show notification
      if (result.hasExactTimeConflict) {
        toast({
          title: "BOOKING ERROR",
          description: "You already have a gig scheduled at this exact date and time. Please choose a different time.",
          variant: "destructive",
        });
      } 
      // If there are nearby gigs (not at same time) within 2 hours, show a friendly warning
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

  // Watch for date and time changes
  useEffect(() => {
    const subscription = form.watch((value, { name }) => {
      // If date or time field changes, check for conflicts
      if ((name === 'date' || name === 'time' || name === 'endTime') && value.date && value.time) {
        checkTimeConflicts(value.date as string, value.time as string, value.endTime as string); // Pass endTime
      }
    });

    // Clean up the subscription
    return () => subscription.unsubscribe();
  }, [form.watch]);

  // Create gig mutation
  const createGigMutation = useMutation({
    mutationFn: async (data: GigFormValues) => {
      // The amount conversion is now handled by the schema
      const gigData = {
        ...data,
        venueAddress: data.venueAddress || null,
        venueContact: data.venueContact || null,
        venueEmail: data.venueEmail || null,
        venuePhone: data.venuePhone || null,
        city: data.city || null,
        country: data.country || null,
        endDate: data.endDate || null,
        time: data.time || null,
        endTime: data.endTime || undefined,
        notes: data.notes || null,
        clientId: data.clientId ?? null,
      };

      const res = await apiRequest("POST", "/api/gigs", gigData);
      
      // Check if the request was successful
      if (!res.ok) {
        const errorData = await res.json();
        
        // Handle gig limit error specifically
        if (res.status === 403 && errorData.error === "Gig limit reached") {
          throw new Error(errorData.message || "You've reached your gig limit. Please upgrade to add more gigs.");
        }
        
        throw new Error(errorData.message || errorData.error || "Failed to create gig");
      }
      
      return await res.json();
    },
    onSuccess: (data) => {
      console.log("Gig creation successful, calling onSuccess callback");

      // Store the created gig data and show centered dialog FIRST
      setCreatedGigData(data);
      setShowInvoiceDialog(true);

      toast({
        title: "Gig created successfully!",
        description: "Your gig has been saved.",
      });

      // Don't call onSuccess immediately - let the invoice dialog handle it
    },
    onError: (error) => {
      const isGigLimitError = error.message?.toLowerCase().includes("gig limit") || 
                               error.message?.toLowerCase().includes("reached your");
      
      if (isGigLimitError) {
        setShowGigLimitDialog(true);
      } else {
        toast({
          title: "Error",
          description: error.message || "Failed to create gig. Please try again.",
          variant: "destructive",
        });
      }
    },
    onSettled: () => {
      setIsSubmitting(false);
    }
  });

  // Update gig mutation
  const updateGigMutation = useMutation({
    mutationFn: async (data: GigFormValues) => {
      if (!gig) throw new Error("No gig to update");

      // The amount conversion is now handled by the schema
      const gigData = {
        title: data.title,
        venueName: data.venueName,
        venueAddress: data.venueAddress || null,
        venueContact: data.venueContact || null,
        venueEmail: data.venueEmail || null,
        venuePhone: data.venuePhone || null,
        city: data.city || null,
        country: data.country || null,
        date: data.date,
        endDate: data.endDate || null,
        time: data.time || null,
        endTime: data.endTime || undefined,
        amount: data.amount,
        status: data.status,
        paymentStatus: data.paymentStatus,
        notes: data.notes || null,
        referralSource: data.referralSource || null,
        clientId: data.clientId ?? null,
      };

      const res = await apiRequest("PUT", `/api/gigs/${gig.id}`, gigData);
      
      // Check if the response was successful
      if (!res.ok) {
        const errorData = await res.json().catch(() => ({ error: res.statusText }));
        throw new Error(errorData.error || errorData.message || `Failed to update gig: ${res.status}`);
      }
      
      return await res.json();
    },
    onSuccess: (data) => {
      console.log("Gig update successful, calling onSuccess callback");

      toast({
        title: "Gig updated successfully!",
        description: "Your gig has been saved.",
      });

      // For edits, immediately call onSuccess to close form and refresh data
      if (onSuccess) {
        onSuccess();
      }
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

  // Form submission handler
  const onSubmit = async (values: GigFormValues) => {
    // Check for conflicts before submitting
    if (values.date && values.time) {
      // Perform one last conflict check
      await checkTimeConflicts(values.date, values.time, values.endTime); // Pass endTime

      // If there's an exact time conflict, block submission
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
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Gig Details */}
          <div className="md:col-span-2">
            <FormField
              control={form.control}
              name="title"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Gig Title</FormLabel>
                  <FormControl>
                    <Input placeholder="e.g., Live at Blue Note" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          <div>
            <FormField
              control={form.control}
              name="date"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Start Date</FormLabel>
                  <FormControl>
                    <Input type="date" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          <div>
            <FormField
              control={form.control}
              name="endDate"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>End Date (Optional)</FormLabel>
                  <FormControl>
                    <Input type="date" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          <div>
            <FormField
              control={form.control}
              name="time"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Start Time</FormLabel>
                  <FormControl>
                    <Input type="time" {...field} />
                  </FormControl>
                  <FormMessage />

                  {/* Booking Conflict Warning */}
                  {timeConflicts?.hasExactTimeConflict && (
                    <Alert className="mt-2 border-2 border-red-600 bg-red-100 dark:bg-red-950/30 text-red-900 dark:text-red-200">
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
                  )}

                  {/* Proximity Warning - Nearby Gigs - only show if there are actually nearby gigs */}
                  {timeConflicts?.hasConflict && !timeConflicts.hasExactTimeConflict && timeConflicts.conflictingGigs?.length > 0 && (
                    <Alert className="mt-2 border-amber-500 bg-amber-50 dark:bg-amber-950/30 text-amber-900 dark:text-amber-200">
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
                  )}
                </FormItem>
              )}
            />
          </div>

          {/* End Time Field */}
          <div>
            <FormField
              control={form.control}
              name="endTime"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>End Time</FormLabel>
                  <FormControl>
                    <Input type="time" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          <div className="md:col-span-2">
            {/* Contact Selector */}
            <div className="mb-3">
              <label className="text-sm font-medium">Link to Contact (Optional)</label>
              <div className="relative mt-1.5">
                <Input
                  placeholder="Search contacts to auto-fill venue details..."
                  value={contactSearch}
                  onChange={(e) => setContactSearch(e.target.value)}
                />
                {contactSearch.length > 0 && (
                  <div className="absolute z-50 w-full mt-1 bg-background border rounded-md shadow-lg max-h-40 overflow-y-auto">
                    {contacts
                      .filter((c) =>
                        c.name.toLowerCase().includes(contactSearch.toLowerCase()) ||
                        (c.email ?? "").toLowerCase().includes(contactSearch.toLowerCase())
                      )
                      .map((c) => (
                        <button
                          key={c.id}
                          type="button"
                          className="w-full text-left px-3 py-2 text-sm hover:bg-muted"
                          onClick={() => {
                            form.setValue("clientId", c.id);
                            form.setValue("venueName", c.name);
                            if (c.address) form.setValue("venueAddress", c.address);
                            if (c.email) form.setValue("venueEmail", c.email);
                            if (c.phone) form.setValue("venuePhone", c.phone);
                            form.setValue("venueContact", c.name);
                            setContactSearch("");
                          }}
                        >
                          <span className="font-medium">{c.name}</span>
                          {c.email && <span className="text-muted-foreground ml-2 text-xs">{c.email}</span>}
                        </button>
                      ))}
                    {contacts.filter((c) =>
                      c.name.toLowerCase().includes(contactSearch.toLowerCase()) ||
                      (c.email ?? "").toLowerCase().includes(contactSearch.toLowerCase())
                    ).length === 0 && (
                      <div className="px-3 py-2 text-sm text-muted-foreground">No contacts found</div>
                    )}
                  </div>
                )}
                {form.watch("clientId") && (
                  <div className="flex items-center gap-1 mt-1">
                    <span className="text-xs text-muted-foreground">
                      Linked to: <strong>{contacts.find((c) => c.id === form.watch("clientId"))?.name}</strong>
                    </span>
                    <button
                      type="button"
                      className="text-xs text-muted-foreground hover:text-foreground ml-1"
                      onClick={() => form.setValue("clientId", null)}
                    >
                      ✕ clear
                    </button>
                  </div>
                )}
              </div>
            </div>
            <FormField
              control={form.control}
              name="venueName"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Venue Name</FormLabel>
                  <FormControl>
                    <Input placeholder="Venue name" {...field} />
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
                  <FormLabel>Address (Optional)</FormLabel>
                  <FormControl>
                    <Input placeholder="Venue address" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          <div>
            <FormField
              control={form.control}
              name="city"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>City (Optional)</FormLabel>
                  <FormControl>
                    <Input placeholder="City" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          <div>
            <FormField
              control={form.control}
              name="country"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Country (Optional)</FormLabel>
                  <FormControl>
                    <Input placeholder="Country" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          {/* Status Fields */}
          <div>
            <FormField
              control={form.control}
              name="status"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Gig Status</FormLabel>
                  <Select
                    value={field.value}
                    onValueChange={field.onChange}
                  >
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select gig status" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="enquiry">Enquiry</SelectItem>
                      <SelectItem value="quote_sent">Quote Sent</SelectItem>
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
          </div>

          <div>
            <FormField
              control={form.control}
              name="paymentStatus"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Payment Status</FormLabel>
                  <Select
                    value={field.value}
                    onValueChange={field.onChange}
                  >
                    <FormControl>
                      <SelectTrigger>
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
          </div>

          {/* Referral Source */}
          <div>
            <FormField
              control={form.control}
              name="referralSource"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Referral Source (Optional)</FormLabel>
                  <Select
                    value={field.value}
                    onValueChange={field.onChange}
                  >
                    <FormControl>
                      <SelectTrigger>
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
          </div>

          {/* Payment Details */}
          <div>
            <FormField
              control={form.control}
              name="amount"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Invoice Amount</FormLabel>
                  <FormControl>
                    <div className="relative">
                      <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground">£</span>
                      <Input 
                        placeholder="0.00" 
                        className="pl-7" 
                        {...field}
                        onChange={(e) => {
                          // Allow only digits and one decimal point
                          const value = e.target.value.replace(/[^0-9.]/g, '');
                          // Ensure only one decimal point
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
          </div>

          <div className="md:col-span-2">
            <FormField
              control={form.control}
              name="notes"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Notes (Optional)</FormLabel>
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

        <div className="flex justify-end space-x-3 mt-6">
          <Button
            type="button"
            variant="outline"
            onClick={() => onSuccess && onSuccess()}
          >
            Cancel
          </Button>
          <Button 
            type="submit"
            disabled={isSubmitting || timeConflicts?.hasExactTimeConflict}
          >
            {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            {gig ? "Update" : "Add"} Gig
          </Button>
        </div>
      </form>
      {/* Centered Invoice Creation Dialog */}
      <Dialog open={showInvoiceDialog} onOpenChange={(open) => {
        if (!open) {
          setShowInvoiceDialog(false);
          // Only call onSuccess when user explicitly closes the dialog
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
                  // Navigate to documents page with gig parameter for invoice creation
                  window.location.href = `/documents?gig=${createdGigData.id}&tab=created-invoices`;
                }

                // Call onSuccess after navigation is set
                setTimeout(() => {
                  if (onSuccess) onSuccess();
                }, 100);
              }}
              className="w-full"
            >
              Yes, Create Invoice
            </Button>
            <Button 
              variant="outline" 
              onClick={() => {
                setShowInvoiceDialog(false);
                // Delay closing the parent modal slightly
                setTimeout(() => {
                  if (onSuccess) onSuccess();
                }, 100);
              }}
              className="w-full"
            >
              No, Thanks
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Gig Limit Error Dialog */}
      <Dialog open={showGigLimitDialog} onOpenChange={setShowGigLimitDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-red-600">Gig Limit Reached</DialogTitle>
            <DialogDescription>
              You've reached the maximum of 5 gigs on your free plan. Upgrade to JamJar Pro to add unlimited gigs and unlock more features.
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-3">
            <Button 
              onClick={() => {
                setShowGigLimitDialog(false);
                window.location.href = '/pricing';
              }}
              className="w-full bg-blue-600 hover:bg-blue-700"
            >
              Upgrade Now
            </Button>
            <Button 
              variant="outline" 
              onClick={() => setShowGigLimitDialog(false)}
              className="w-full"
            >
              Maybe Later
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </Form>
  );
}