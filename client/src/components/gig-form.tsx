import React, { useState, useEffect } from "react";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { 
  Sheet, 
  SheetContent, 
  SheetDescription, 
  SheetHeader, 
  SheetTitle 
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { format } from "date-fns";
import { CalendarIcon, Clock, AlertCircle } from "lucide-react";
import { 
  Alert,
  AlertDescription,
  AlertTitle,
} from "@/components/ui/alert";

// Form schema for gig
const formSchema = z.object({
  title: z.string().min(3, "Title must be at least 3 characters"),
  venueName: z.string().min(2, "Venue name is required"),
  address: z.string().min(5, "Address is required"),
  city: z.string().min(2, "City is required"),
  country: z.string().min(2, "Country is required"),
  date: z.date({ required_error: "Date is required" }),
  status: z.enum(["pending", "confirmed", "canceled"], {
    required_error: "Status is required",
  }),
  amount: z.coerce.number().min(0, "Amount must be a positive number"),
  paymentStatus: z.enum(["not_paid", "deposit_paid", "fully_paid"], {
    required_error: "Payment status is required",
  }),
  notes: z.string().optional(),
});

type GigFormValues = z.infer<typeof formSchema>;

interface GigFormProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  defaultValues?: Partial<GigFormValues>;
  gigId?: number;
}

export default function GigForm({ open, onOpenChange, defaultValues, gigId }: GigFormProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const isEditing = !!gigId;
  const [timeConflicts, setTimeConflicts] = useState<{
    hasConflict: boolean;
    conflictingGigs: any[];
    hasSameDayConflict: boolean;
    hasExactTimeConflict: boolean;
  } | null>(null);
  const [isCheckingConflicts, setIsCheckingConflicts] = useState(false);
  
  // Get today's date for default value
  const getTodayAtNoon = () => {
    const today = new Date();
    today.setHours(12, 0, 0, 0); // Set default time to noon
    return today;
  };

  // Initialize the form
  const form = useForm<GigFormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: defaultValues || {
      title: "",
      venueName: "",
      address: "",
      city: "",
      country: "",
      date: getTodayAtNoon(), // Use today as default date for new gigs
      status: "pending",
      amount: 0,
      paymentStatus: "not_paid",
      notes: "",
    },
  });
  
  // Check for conflicts when the form opens or when defaultValues change
  useEffect(() => {
    if (open) {
      const date = form.getValues('date');
      if (date) {
        // Set a small timeout to ensure the form is fully rendered
        setTimeout(() => {
          checkTimeConflicts(date);
        }, 100);
      }
    }
  }, [open, defaultValues]);

  // Helper function to handle generic booking conflicts
  const showGenericConflictError = () => {
    toast({
      title: "BOOKING ERROR",
      description: "You already have a gig scheduled at this exact date and time. Booking multiple gigs at the same time is not allowed.",
      variant: "destructive",
    });
    
    // Update the timeConflicts state to show the alert in the UI
    setTimeConflicts({
      hasConflict: true,
      hasExactTimeConflict: true,
      hasSameDayConflict: true,
      conflictingGigs: [{
        id: "conflict",
        title: "Existing Gig",
        venueName: "Same time slot",
        time: format(form.getValues("date"), "HH:mm")
      }]
    });
  };

  // Check for time conflicts when date or time changes
  const checkTimeConflicts = async (date: Date) => {
    if (!date) return;
    
    setIsCheckingConflicts(true);
    try {
      // Format time as HH:MM
      const timeValue = date ? format(date, "HH:mm") : null;
      
      console.log("Checking conflicts for:", {
        date: date.toISOString(),
        time: timeValue,
        isEditing,
        gigId
      });
      
      const response = await apiRequest("POST", "/api/gigs/check-conflicts", {
        date: date.toISOString(),
        time: timeValue,
        bufferHours: 2,
        gigId: isEditing ? gigId : undefined
      });
      
      const result = await response.json();
      console.log("Conflict check result:", result);
      
      // Make sure we enhance the result with all required fields if they're missing
      const enhancedResult = {
        hasConflict: result.hasConflict || false,
        hasExactTimeConflict: result.hasExactTimeConflict || false,
        hasSameDayConflict: result.hasSameDayConflict || false,
        conflictingGigs: result.conflictingGigs || []
      };
      
      setTimeConflicts(enhancedResult);
      console.log("Updated timeConflicts state:", enhancedResult);
      
      // If an exact time conflict exists, show a toast notification immediately
      if (enhancedResult.hasExactTimeConflict) {
        toast({
          title: "BOOKING ERROR",
          description: "You already have a gig scheduled at this exact date and time. Please choose a different time.",
          variant: "destructive",
        });
        
        // Focus the date input to encourage changing it
        if (document.querySelector('input[type="time"]')) {
          try {
            (document.querySelector('input[type="time"]') as HTMLElement).focus();
          } catch (err) {
            // Ignore focus errors
          }
        }
      }
    } catch (error) {
      console.error("Error checking time conflicts:", error);
      setTimeConflicts(null);
    } finally {
      setIsCheckingConflicts(false);
    }
  };

  // Create mutation for adding/updating gig
  const mutation = useMutation({
    mutationFn: async (data: GigFormValues) => {
      // Check if we're trying to submit when a conflict is already detected
      if (timeConflicts?.hasExactTimeConflict) {
        throw new Error("Cannot book: time conflict exists");
      }
      
      // Determine URL and method based on whether we're editing
      const url = isEditing ? `/api/gigs/${gigId}` : "/api/gigs";
      const method = isEditing ? "PUT" : "POST";
      
      // Perform the API request
      const response = await apiRequest(method, url, data);
      
      // Handle non-ok response
      if (!response.ok) {
        const errorData = await response.json();
        
        // Handle conflict errors (HTTP 409)
        if (response.status === 409) {
          console.log("SERVER DETECTED A CONFLICT:", errorData);
          
          // This will be caught by the onError handler
          throw new Error("You already have a gig scheduled at this exact date and time");
        }
        
        // Handle other errors
        throw new Error(errorData.error || errorData.message || "An error occurred");
      }
      
      return await response.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/gigs"] });
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard/stats"] });
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard/financial"] });
      
      toast({
        title: isEditing ? "Gig updated" : "Gig added",
        description: isEditing ? "The gig has been updated successfully." : "The gig has been added successfully.",
      });
      
      // Reset form and close dialog
      form.reset();
      onOpenChange(false);
    },
    onError: (error: any) => {
      console.error("Error occurred:", error);
      
      // Handle the error response from the server
      if (error.cause && error.cause.status === 409) {
        // Try to parse the error response
        error.cause.json().then((errorData: any) => {
          console.log("Server returned conflict data:", errorData);
          
          // Extract conflicts data if available
          if (errorData.conflicts) {
            setTimeConflicts({
              hasConflict: true,
              hasExactTimeConflict: true,
              hasSameDayConflict: true,
              conflictingGigs: errorData.conflicts.conflictingGigs || []
            });
          } else {
            // Fallback if server doesn't return conflicts
            setTimeConflicts({
              hasConflict: true,
              hasExactTimeConflict: true,
              hasSameDayConflict: true,
              conflictingGigs: [{
                id: "conflict",
                title: "Existing Gig",
                venueName: "Same time slot",
                time: format(form.getValues("date"), "HH:mm")
              }]
            });
          }
          
          // Show toast notification
          toast({
            title: "BOOKING ERROR",
            description: errorData.message || "You already have a gig scheduled at this exact date and time. Booking multiple gigs at the same time is not allowed.",
            variant: "destructive",
          });
        }).catch((e: any) => {
          console.error("Failed to parse conflict response:", e);
          // Fallback if we can't parse the response
          showGenericConflictError();
        });
      } 
      // Check if this is a booking conflict error from the message
      else if (error.message && error.message.includes("already have a gig")) {
        showGenericConflictError();
      } else {
        toast({
          title: "Booking Error",
          description: error.message || "An error occurred. Please try again.",
          variant: "destructive",
        });
      }
    },
  });

  // Handle form submission
  const onSubmit = (data: GigFormValues) => {
    // Block submission if there's an exact time conflict
    if (timeConflicts?.hasExactTimeConflict) {
      toast({
        title: "Booking Not Allowed",
        description: "You already have a gig scheduled at this exact time. Please choose a different time.",
        variant: "destructive",
      });
      return;
    }
    
    // Proceed with saving if there's no exact time conflict
    // Time proximity warnings are just informational
    mutation.mutate(data);
  };

  // List of countries
  const countries = [
    "United States",
    "United Kingdom",
    "Canada",
    "Australia",
    "Germany",
    "France",
    "Spain",
    "Italy",
    "Japan",
    "China",
    "Brazil",
    "Mexico",
    "India",
    "Other"
  ];

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="sm:max-w-[540px] overflow-y-auto">
        <SheetHeader className="pb-4">
          <SheetTitle>{isEditing ? "Edit Gig" : "Add New Gig"}</SheetTitle>
          <SheetDescription>
            {isEditing 
              ? "Update your gig details below." 
              : "Enter the details of the new gig you want to add to your schedule."}
          </SheetDescription>
        </SheetHeader>
        
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6 pt-2">
            {/* Gig Title */}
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
            
            {/* Date and Time */}
            <FormField
              control={form.control}
              name="date"
              render={({ field }) => (
                <FormItem className="flex flex-col">
                  <FormLabel>Date and Time</FormLabel>
                  <Popover>
                    <PopoverTrigger asChild>
                      <FormControl>
                        <Button
                          variant="outline"
                          className={`w-full justify-start text-left font-normal ${
                            !field.value && "text-muted-foreground"
                          }`}
                        >
                          <CalendarIcon className="mr-2 h-4 w-4" />
                          {field.value ? (
                            format(field.value, "PPP p")
                          ) : (
                            <span>Select date and time</span>
                          )}
                        </Button>
                      </FormControl>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0" align="start">
                      <Calendar
                        mode="single"
                        selected={field.value}
                        onSelect={(date) => {
                          if (date) {
                            const currentDate = field.value || new Date();
                            date.setHours(currentDate.getHours());
                            date.setMinutes(currentDate.getMinutes());
                            field.onChange(date);
                            // Check for conflicts when date changes
                            checkTimeConflicts(date);
                          }
                        }}
                        initialFocus
                      />
                      <div className="p-3 border-t border-border">
                        <div className="flex items-center justify-between">
                          <FormLabel className="text-xs">Time</FormLabel>
                          <div className="flex space-x-2">
                            <Input
                              type="time"
                              className="w-24"
                              value={field.value ? format(field.value, "HH:mm") : ""}
                              onChange={(e) => {
                                const [hours, minutes] = e.target.value.split(':').map(Number);
                                const newDate = field.value ? new Date(field.value) : new Date();
                                newDate.setHours(hours);
                                newDate.setMinutes(minutes);
                                field.onChange(newDate);
                                // Check for conflicts when time changes
                                checkTimeConflicts(newDate);
                              }}
                            />
                          </div>
                        </div>
                      </div>
                    </PopoverContent>
                  </Popover>
                  <FormMessage />
                  
                  {/* Exact Time Conflict Alert - Blocking Error */}
                  {timeConflicts?.hasExactTimeConflict && (
                    <Alert className="mt-2 border-2 border-red-600 bg-red-100 dark:bg-red-950/30 text-red-900 dark:text-red-200">
                      <AlertCircle className="h-5 w-5 text-red-600" />
                      <AlertTitle className="text-lg font-bold">BOOKING ERROR</AlertTitle>
                      <AlertDescription className="space-y-2">
                        <p className="font-semibold text-red-700">
                          You already have a gig scheduled at this exact date and time.
                          Booking multiple gigs at the same time is not allowed.
                        </p>
                        
                        <div className="text-sm mt-3">
                          <div className="font-medium mb-1">Existing gig(s) at this time:</div>
                          <ul className="list-disc pl-4 space-y-1">
                            {(timeConflicts?.conflictingGigs || []).map((gig: any) => (
                              <li key={gig.id || Math.random()}>
                                {gig.title} at {gig.venueName} ({gig.time || "same time"})
                              </li>
                            ))}
                            {!(timeConflicts?.conflictingGigs?.length) && (
                              <li>Another gig is already scheduled for this time slot</li>
                            )}
                          </ul>
                        </div>
                        
                        <p className="text-sm mt-2 font-medium text-red-700">
                          Please select a different time to continue.
                        </p>
                      </AlertDescription>
                    </Alert>
                  )}
                  
                  {/* Time Proximity Conflict Alert - Warning Only */}
                  {timeConflicts?.hasConflict && !timeConflicts.hasExactTimeConflict && (
                    <Alert className="mt-2 border-amber-500 bg-amber-50 dark:bg-amber-950/30 text-amber-900 dark:text-amber-200">
                      <AlertCircle className="h-4 w-4" />
                      <AlertTitle>Travel Time Warning</AlertTitle>
                      <AlertDescription className="space-y-2">
                        <p>
                          Hi there, you should think about the travel time before booking this! 
                          You have {timeConflicts.conflictingGigs.length} other gig(s) scheduled close to this time.
                        </p>
                        
                        {timeConflicts.conflictingGigs.length > 0 && (
                          <div className="text-xs">
                            <div className="font-medium mb-1">Nearby gigs (within 2 hours):</div>
                            <ul className="list-disc pl-4 space-y-1">
                              {timeConflicts.conflictingGigs.map((gig: any) => (
                                <li key={gig.id}>
                                  {gig.title} at {gig.venueName} ({gig.time ? `${gig.time}` : 'Time not set'})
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
            
            {/* Venue Details */}
            <div className="space-y-4">
              <FormField
                control={form.control}
                name="venueName"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Venue Name</FormLabel>
                    <FormControl>
                      <Input placeholder="e.g., The Jazz Café" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <FormField
                control={form.control}
                name="address"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Venue Address</FormLabel>
                    <FormControl>
                      <Input placeholder="e.g., 5 Parkway" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="city"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>City</FormLabel>
                      <FormControl>
                        <Input placeholder="e.g., London" {...field} />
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
                      <FormLabel>Country</FormLabel>
                      <Select 
                        value={field.value} 
                        onValueChange={field.onChange}
                      >
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select a country" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {countries.map(country => (
                            <SelectItem key={country} value={country}>
                              {country}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
            </div>
            
            {/* Financial Information */}
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="amount"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Amount ($)</FormLabel>
                      <FormControl>
                        <Input 
                          type="number" 
                          placeholder="0.00" 
                          {...field} 
                        />
                      </FormControl>
                      <FormDescription>
                        Your payment for this gig
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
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
                            <SelectValue placeholder="Select status" />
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
            </div>
            
            {/* Gig Status */}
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
                        <SelectValue placeholder="Select status" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="pending">Pending</SelectItem>
                      <SelectItem value="confirmed">Confirmed</SelectItem>
                      <SelectItem value="canceled">Canceled</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormDescription>
                    The current status of this gig booking
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
            
            {/* Notes */}
            <FormField
              control={form.control}
              name="notes"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Notes</FormLabel>
                  <FormControl>
                    <Textarea 
                      placeholder="Add any additional notes about this gig..." 
                      className="h-24" 
                      {...field} 
                      value={field.value || ""}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            
            <div className="flex justify-end space-x-2 pt-4">
              <Button 
                type="button" 
                variant="outline" 
                onClick={() => onOpenChange(false)}
              >
                Cancel
              </Button>
              <Button 
                type="submit" 
                disabled={mutation.isPending || isCheckingConflicts || timeConflicts?.hasExactTimeConflict}
              >
                {mutation.isPending 
                  ? "Saving..." 
                  : isEditing 
                    ? "Update Gig" 
                    : "Add Gig"
                }
              </Button>
            </div>
          </form>
        </Form>
      </SheetContent>
    </Sheet>
  );
}