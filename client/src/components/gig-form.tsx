import React, { useState } from "react";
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

// Import the BookingConflictDialog component
import BookingConflictDialog from "./modals/booking-conflict-dialog";

export default function GigForm({ open, onOpenChange, defaultValues, gigId }: GigFormProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const isEditing = !!gigId;
  const [showConflictDialog, setShowConflictDialog] = useState(false);
  const [conflictingGigsList, setConflictingGigsList] = useState<any[]>([]);
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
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
  
  // Check for conflicts when the form opens
  React.useEffect(() => {
    if (open) {
      const date = form.getValues('date');
      if (date) {
        checkTimeConflicts(date);
      }
    }
  }, [open]);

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
      // Before even attempting to submit, check for conflicts
      // This is a redundant check but ensures UI responsiveness
      const date = new Date(data.date);
      const time = format(date, "HH:mm");
      
      // Manually check for time conflicts before attempting API call
      const response = await apiRequest("POST", "/api/gigs/check-conflicts", {
        date: date.toISOString(),
        time: time,
        bufferHours: 2,
        gigId: isEditing ? gigId : undefined
      });
      
      const conflictCheck = await response.json();
      
      console.log("PRE-SUBMISSION CHECK RESULT:", conflictCheck);
      
      // If there's an exact time conflict, don't even try to submit to the API
      if (conflictCheck.hasExactTimeConflict) {
        console.log("PRE-SUBMISSION CONFLICT DETECTED!");
        
        // Create a complete timeConflicts object
        const conflictsData = {
          hasConflict: true,
          hasExactTimeConflict: true,
          hasSameDayConflict: true,
          conflictingGigs: conflictCheck.conflictingGigs || []
        };
        
        // Set up the conflict dialog
        setConflictingGigsList(conflictCheck.conflictingGigs || []);
        setSelectedDate(new Date(data.date));
        
        // Show the dialog
        setShowConflictDialog(true);
        
        // Update conflict state to trigger UI alert
        setTimeConflicts(conflictsData);
        
        // Show notification toast
        toast({
          title: "Booking Not Allowed",
          description: "You already have a gig scheduled at this exact date and time.",
          variant: "destructive",
        });
        
        // Return early without submitting to API
        return null;
      } else {
        console.log("No exact conflict detected in pre-submission check");
      }
      
      // If no exact conflict, proceed with normal submission
      const url = isEditing ? `/api/gigs/${gigId}` : "/api/gigs";
      const method = isEditing ? "PUT" : "POST";
      
      const submitResponse = await apiRequest(method, url, data);
      
      if (!submitResponse.ok) {
        const errorData = await submitResponse.json();
        console.log("Error response from API:", submitResponse.status, errorData);
        
        if (submitResponse.status === 409) {
          console.log("SERVER DETECTED A CONFLICT:", errorData);
          
          // Server also detected a conflict
          toast({
            title: "Booking Not Allowed",
            description: "You already have a gig scheduled at this exact date and time.",
            variant: "destructive",
          });
          
          // Handle error from server
          setShowConflictDialog(true);
          
          // Try to extract conflicting gigs from response
          if (errorData.conflicts?.conflictingGigs?.length) {
            setConflictingGigsList(errorData.conflicts.conflictingGigs);
          } else {
            // Fallback to show at least one item in the list
            setConflictingGigsList([{
              id: "conflict",
              title: "Existing Gig",
              venueName: "Same time slot",
              time: format(new Date(data.date), "HH:mm")
            }]);
          }
          
          // Keep the form open
          onOpenChange(true);
          
          const serverConflictData = {
            hasConflict: true,
            hasExactTimeConflict: true,
            hasSameDayConflict: true,
            conflictingGigs: errorData.conflicts?.conflictingGigs || []
          };
          
          setTimeConflicts(serverConflictData);
          
          return null;
        }
        
        throw new Error(errorData.error || errorData.message || "An error occurred");
      }
      
      return submitResponse.json();
    },
    onSuccess: (data) => {
      // Only close form if we actually got data back (not null from conflicts)
      if (data) {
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
      }
    },
    onError: (error: any) => {
      console.error("Mutation onError handler called:", error);
      
      toast({
        title: "Booking Error",
        description: error.message || "An error occurred. Please try again.",
        variant: "destructive",
      });
      
      // Keep the form open
      onOpenChange(true);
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
    <>
      {/* Conflict Dialog - Shown when a booking conflict is detected */}
      <BookingConflictDialog 
        isOpen={showConflictDialog}
        onClose={() => setShowConflictDialog(false)}
        conflictingGigs={conflictingGigsList}
        selectedDate={selectedDate}
      />
      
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
                            {(timeConflicts?.conflictingGigs || conflictingGigsList).map((gig: any) => (
                              <li key={gig.id || Math.random()}>
                                {gig.title} at {gig.venueName} ({gig.time || "same time"})
                              </li>
                            ))}
                            {!timeConflicts?.conflictingGigs?.length && !conflictingGigsList.length && (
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
                  
                  {isCheckingConflicts && (
                    <div className="text-sm text-muted-foreground mt-2">
                      Checking for scheduling conflicts...
                    </div>
                  )}
                </FormItem>
              )}
            />
            
            {/* Venue Name */}
            <FormField
              control={form.control}
              name="venueName"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Venue Name</FormLabel>
                  <FormControl>
                    <Input placeholder="Enter venue name" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            
            {/* Address */}
            <FormField
              control={form.control}
              name="address"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Address</FormLabel>
                  <FormControl>
                    <Input placeholder="Enter venue address" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            
            {/* City */}
            <FormField
              control={form.control}
              name="city"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>City</FormLabel>
                  <FormControl>
                    <Input placeholder="Enter city" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            
            {/* Country */}
            <FormField
              control={form.control}
              name="country"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Country</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select a country" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {countries.map((country) => (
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
            
            {/* Status */}
            <FormField
              control={form.control}
              name="status"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Status</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value}>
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
                  <FormMessage />
                </FormItem>
              )}
            />
            
            {/* Payment Amount */}
            <FormField
              control={form.control}
              name="amount"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Payment Amount ($)</FormLabel>
                  <FormControl>
                    <Input 
                      type="number"
                      min="0"
                      step="0.01"
                      placeholder="0.00"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            
            {/* Payment Status */}
            <FormField
              control={form.control}
              name="paymentStatus"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Payment Status</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value}>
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
            
            {/* Notes */}
            <FormField
              control={form.control}
              name="notes"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Notes</FormLabel>
                  <FormControl>
                    <Textarea 
                      placeholder="Additional information about this gig"
                      className="resize-none"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            
            <div className="flex justify-end space-x-4 pt-4">
              <Button 
                type="button" 
                variant="outline" 
                onClick={() => onOpenChange(false)}
              >
                Cancel
              </Button>
              <Button 
                type="submit" 
                disabled={mutation.isPending || timeConflicts?.hasExactTimeConflict === true}
              >
                {mutation.isPending ? "Saving..." : isEditing ? "Update Gig" : "Add Gig"}
              </Button>
            </div>
          </form>
        </Form>
      </SheetContent>
    </Sheet>
  );
}
