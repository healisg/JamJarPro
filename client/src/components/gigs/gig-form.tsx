import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Loader2 } from "lucide-react";
import { insertGigSchema, Gig } from "@shared/schema";
import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { formatDateForInput } from "@/lib/utils/date-utils";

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
  time: z.string().optional(),
  amount: z.string().optional(),
  status: z.enum(["confirmed", "pending", "cancelled"]),
  paymentStatus: z.enum(["not_paid", "deposit_paid", "fully_paid"]),
  notes: z.string().optional(),
});

type GigFormValues = z.infer<typeof gigFormSchema>;

interface GigFormProps {
  gig?: Gig;
  onSuccess?: () => void;
}

export function GigForm({ gig, onSuccess }: GigFormProps) {
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);
  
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
    time: gig?.time || "",
    amount: defaultAmount,
    status: gig?.status || "pending",
    paymentStatus: gig?.paymentStatus || "not_paid",
    notes: gig?.notes || "",
  };
  
  // Initialize the form
  const form = useForm<GigFormValues>({
    resolver: zodResolver(gigFormSchema),
    defaultValues,
  });
  
  // Create gig mutation
  const createGigMutation = useMutation({
    mutationFn: async (data: GigFormValues) => {
      // Convert amount from string to number if provided, clean it first
      let amount = null;
      if (data.amount) {
        // Remove any non-numeric characters except decimal point
        const cleanAmount = data.amount.replace(/[^0-9.]/g, '');
        amount = cleanAmount ? parseFloat(cleanAmount) : null;
      }
      
      const gigData = {
        ...data,
        amount,
        venueAddress: data.venueAddress || null,
        city: data.city || null,
        country: data.country || null,
        time: data.time || null,
        notes: data.notes || null,
      };
      
      const res = await apiRequest("POST", "/api/gigs", gigData);
      return await res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/gigs"] });
      queryClient.invalidateQueries({ queryKey: ["/api/stats"] });
      toast({
        title: "Gig created",
        description: "Your gig has been created successfully.",
      });
      if (onSuccess) onSuccess();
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
  
  // Update gig mutation
  const updateGigMutation = useMutation({
    mutationFn: async (data: GigFormValues) => {
      if (!gig) throw new Error("No gig to update");
      
      // Convert amount from string to number if provided, clean it first
      let amount = null;
      if (data.amount) {
        // Remove any non-numeric characters except decimal point
        const cleanAmount = data.amount.replace(/[^0-9.]/g, '');
        amount = cleanAmount ? parseFloat(cleanAmount) : null;
      }
      
      const gigData = {
        ...data,
        amount,
        venueAddress: data.venueAddress || null,
        city: data.city || null,
        country: data.country || null,
        time: data.time || null,
        notes: data.notes || null,
      };
      
      const res = await apiRequest("PUT", `/api/gigs/${gig.id}`, gigData);
      return await res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/gigs"] });
      queryClient.invalidateQueries({ queryKey: ["/api/stats"] });
      toast({
        title: "Gig updated",
        description: "Your gig has been updated successfully.",
      });
      if (onSuccess) onSuccess();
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
  const onSubmit = (values: GigFormValues) => {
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
                  <FormLabel>Date</FormLabel>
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
                  <FormLabel>Time</FormLabel>
                  <FormControl>
                    <Input type="time" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
          
          <div className="md:col-span-2">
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
                  <FormLabel>Status</FormLabel>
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
                      <SelectItem value="confirmed">Confirmed</SelectItem>
                      <SelectItem value="pending">Pending</SelectItem>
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
          
          {/* Payment Details */}
          <div>
            <FormField
              control={form.control}
              name="amount"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Payment Amount (Optional)</FormLabel>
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
                      placeholder="Additional information about this gig" 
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
            disabled={isSubmitting}
          >
            {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            {gig ? "Update" : "Add"} Gig
          </Button>
        </div>
      </form>
    </Form>
  );
}
