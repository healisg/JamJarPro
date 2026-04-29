import React, { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { format } from "date-fns";
import { CalendarIcon, Clock, MapPin, DollarSign, FileText, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";

const mobileGigSchema = z.object({
  title: z.string().min(1, "Gig title is required"),
  venueName: z.string().min(1, "Venue name is required"),
  date: z.date({ required_error: "Date is required" }),
  time: z.string().optional(),
  endTime: z.string().optional(),
  amount: z.string().optional(),
  status: z.enum(["enquiry", "offer_made", "offer_accepted", "pending_confirmation", "pending_members", "awaiting_confirmation", "confirmed", "cancelled", "quote_sent"]).default("enquiry"),
  paymentStatus: z.enum(["not_paid", "deposit_paid", "fully_paid"]).default("not_paid"),
  notes: z.string().optional(),
  referralSource: z.string().optional(),
});

type MobileGigFormValues = z.infer<typeof mobileGigSchema>;

interface MobileGigFormProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (data: MobileGigFormValues) => void;
  defaultValues?: Partial<MobileGigFormValues>;
}

export function MobileGigForm({ open, onOpenChange, onSubmit, defaultValues }: MobileGigFormProps) {
  const [currentStep, setCurrentStep] = useState(0);
  const [quickTemplates] = useState([
    { name: "Wedding", amount: "800", time: "18:00" },
    { name: "Corporate Event", amount: "600", time: "19:00" },
    { name: "Private Party", amount: "400", time: "20:00" },
    { name: "Festival", amount: "500", time: "15:00" },
  ]);

  const form = useForm<MobileGigFormValues>({
    resolver: zodResolver(mobileGigSchema),
    defaultValues: {
      title: "",
      venueName: "",
      date: new Date(),
      time: "19:00",
      endTime: "",
      amount: "",
      status: "enquiry",
      paymentStatus: "not_paid",
      notes: "",
      referralSource: "",
      ...defaultValues,
    },
  });

  const { handleSubmit, setValue, watch, formState: { errors } } = form;

  const watchedValues = watch();

  const steps = [
    {
      title: "Quick Setup",
      icon: <Clock className="w-5 h-5" />,
      fields: ["title", "venueName", "date"],
    },
    {
      title: "Time & Payment",
      icon: <DollarSign className="w-5 h-5" />,
      fields: ["time", "endTime", "amount", "status"],
    },
    {
      title: "Final Details",
      icon: <FileText className="w-5 h-5" />,
      fields: ["paymentStatus", "notes"],
    },
  ];

  const applyTemplate = (template: typeof quickTemplates[0]) => {
    setValue("amount", template.amount);
    setValue("time", template.time);

    // Always update title, or if it's empty or looks like a previous template
    const currentTitle = watchedValues.title;
    const isTemplateTitle = currentTitle.includes("Performance") || 
                           currentTitle.includes("Wedding") || 
                           currentTitle.includes("Corporate Event") || 
                           currentTitle.includes("Private Party") || 
                           currentTitle.includes("Festival");

    if (!currentTitle || isTemplateTitle) {
      setValue("title", `${template.name} Performance`);
    }
  };

  const nextStep = () => {
    if (currentStep < steps.length - 1) {
      setCurrentStep(currentStep + 1);
    }
  };

  const prevStep = () => {
    if (currentStep > 0) {
      setCurrentStep(currentStep - 1);
    }
  };

  const handleFormSubmit = (data: MobileGigFormValues) => {
    onSubmit(data);
    onOpenChange(false);
    setCurrentStep(0);
    form.reset();
  };

  const isStepValid = (stepIndex: number) => {
    const stepFields = steps[stepIndex].fields;
    return stepFields.every(field => {
      const value = watchedValues[field as keyof MobileGigFormValues];
      if (field === "title" || field === "venueName") {
        return value && value.toString().trim().length > 0;
      }
      if (field === "date") {
        return value instanceof Date;
      }
      return true; // Optional fields
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-full max-w-md mx-auto h-[85vh] flex flex-col p-0 gap-0">
        {/* Header */}
          <DialogHeader className="px-6 py-4 border-b bg-gradient-to-r from-blue-50 to-purple-50">
            <DialogTitle className="text-lg font-semibold text-foreground">
              Add New Gig
            </DialogTitle>
          </DialogHeader>

        <ScrollArea className="flex-1 px-4">
          <form onSubmit={handleSubmit(handleFormSubmit)} className="space-y-4 pb-4">
            {currentStep === 0 && (
              <div className="space-y-4">
                {/* Quick Templates */}
                <div>
                  <Label className="text-sm font-medium mb-2 block">Quick Templates</Label>
                  <div className="grid grid-cols-2 gap-2">
                    {quickTemplates.map((template, index) => (
                      <Button
                        key={index}
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => applyTemplate(template)}
                        className="h-12 p-2 text-xs"
                      >
                        <div className="text-center">
                          <div className="font-medium">{template.name}</div>
                          <div className="text-muted-foreground">£{template.amount}</div>
                        </div>
                      </Button>
                    ))}
                  </div>
                </div>

                {/* Gig Title */}
                <div>
                  <Label htmlFor="title" className="text-sm font-medium">
                    Gig Title *
                  </Label>
                  <Input
                    id="title"
                    placeholder="e.g., Wedding at Rose Garden"
                    {...form.register("title")}
                    className="mt-1"
                  />
                  {errors.title && (
                    <p className="text-sm text-destructive mt-1">{errors.title.message}</p>
                  )}
                </div>

                {/* Venue */}
                <div>
                  <Label htmlFor="venueName" className="text-sm font-medium">
                    Venue Name *
                  </Label>
                  <Input
                    id="venueName"
                    placeholder="Venue name"
                    {...form.register("venueName")}
                    className="mt-1"
                  />
                  {errors.venueName && (
                    <p className="text-sm text-destructive mt-1">{errors.venueName.message}</p>
                  )}
                </div>

                {/* Date */}
                <div>
                  <Label className="text-sm font-medium">Date *</Label>
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button
                        variant="outline"
                        className="w-full justify-start text-left font-normal mt-1"
                      >
                        <CalendarIcon className="mr-2 h-4 w-4" />
                        {watchedValues.date ? format(watchedValues.date, "PPP") : "Pick a date"}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0" align="start">
                      <Calendar
                        mode="single"
                        selected={watchedValues.date}
                        onSelect={(date) => setValue("date", date || new Date())}
                        initialFocus
                      />
                    </PopoverContent>
                  </Popover>
                  {errors.date && (
                    <p className="text-sm text-destructive mt-1">{errors.date.message}</p>
                  )}
                </div>
              </div>
            )}

            {currentStep === 1 && (
              <div className="space-y-4">
                {/* Time */}
                <div>
                  <Label htmlFor="time" className="text-sm font-medium">
                    Start Time (24h)
                  </Label>
                  <Input
                    id="time"
                    type="time"
                    inputMode="time"
                    {...form.register("time")}
                    className="mt-1"
                    placeholder="14:30"
                  />
                </div>

                {/* End Time */}
                <div>
                  <Label htmlFor="endTime" className="text-sm font-medium">
                    End Time (Optional, 24h)
                  </Label>
                  <Input
                    id="endTime"
                    type="time"
                    inputMode="time"
                    {...form.register("endTime")}
                    className="mt-1"
                    placeholder="16:00"
                  />
                </div>

                {/* Amount */}
                <div>
                  <Label htmlFor="amount" className="text-sm font-medium">Invoice Amount</Label>
                  <div className="relative mt-1">
                    <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground">
                      £
                    </span>
                    <Input
                      id="amount"
                      placeholder="0.00"
                      className="pl-7"
                      {...form.register("amount")}
                    />
                  </div>
                </div>

                {/* Status */}
                <div>
                  <Label className="text-sm font-medium">Gig Status</Label>
                  <Select 
                    value={watchedValues.status} 
                    onValueChange={(value) => setValue("status", value as any)}
                  >
                    <SelectTrigger className="mt-1">
                      <SelectValue />
                    </SelectTrigger>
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
                </div>
              </div>
            )}

            {currentStep === 2 && (
              <div className="space-y-4">
                {/* Payment Status */}
                <div>
                  <Label className="text-sm font-medium">Payment Status</Label>
                  <Select 
                    value={watchedValues.paymentStatus} 
                    onValueChange={(value) => setValue("paymentStatus", value as any)}
                  >
                    <SelectTrigger className="mt-1">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="not_paid">Not Paid</SelectItem>
                      <SelectItem value="deposit_paid">Deposit Paid</SelectItem>
                      <SelectItem value="fully_paid">Fully Paid</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {/* Referral Source */}
                <div>
                  <Label className="text-sm font-medium">Referral Source (Optional)</Label>
                  <Select 
                    value={watchedValues.referralSource || ""} 
                    onValueChange={(value) => setValue("referralSource", value)}
                  >
                    <SelectTrigger className="mt-1">
                      <SelectValue placeholder="How did you hear about this gig?" />
                    </SelectTrigger>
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
                </div>

                {/* Notes */}
                <div>
                  <Label htmlFor="notes" className="text-sm font-medium">
                    Notes (Optional)
                  </Label>
                  <Textarea
                    id="notes"
                    placeholder="Event setup / soundcheck..."
                    rows={3}
                    {...form.register("notes")}
                    className="mt-1 resize-none"
                  />
                </div>

                {/* Summary */}
                <div className="bg-muted/50 rounded-lg p-3">
                  <h4 className="font-medium text-sm mb-2">Summary</h4>
                  <div className="space-y-1 text-sm">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Gig:</span>
                      <span>{watchedValues.title || "Untitled"}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Venue:</span>
                      <span>{watchedValues.venueName || "No venue"}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Date:</span>
                      <span>{watchedValues.date ? format(watchedValues.date, "MMM d, yyyy") : "No date"}</span>
                    </div>
                    {watchedValues.time && (
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Time:</span>
                        <span>
                          {watchedValues.time}
                          {watchedValues.endTime && ` - ${watchedValues.endTime}`}
                        </span>
                      </div>
                    )}
                    {watchedValues.amount && (
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Amount:</span>
                        <span>£{watchedValues.amount}</span>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}
          </form>
        </ScrollArea>

        {/* Navigation Buttons */}
        <div className="flex justify-between items-center p-4 border-t shrink-0">
          <Button
            type="button"
            variant="outline"
            onClick={prevStep}
            disabled={currentStep === 0}
            className="flex-1 mr-2"
          >
            Previous
          </Button>

          {currentStep < steps.length - 1 ? (
            <Button
              type="button"
              onClick={nextStep}
              disabled={!isStepValid(currentStep)}
              className="flex-1 ml-2"
            >
              Next
            </Button>
          ) : (
            <Button
              type="submit"
              onClick={handleSubmit(handleFormSubmit)}
              disabled={!isStepValid(currentStep)}
              className="flex-1 ml-2"
            >
              Create Gig
            </Button>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}