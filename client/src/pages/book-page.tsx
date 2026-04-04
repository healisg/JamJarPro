import { useState } from "react";
import { useParams } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { insertBookingEnquirySchema } from "@shared/schema";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Loader2, CheckCircle2, Music2, CalendarDays, Phone, Mail, MapPin, DollarSign, MessageSquare, User } from "lucide-react";

type BookingFormValues = z.infer<typeof insertBookingEnquirySchema>;

interface MusicianInfo {
  musicianName: string;
  username: string;
  bookingFormMessage: string | null;
}

export default function BookPage() {
  const { username } = useParams<{ username: string }>();
  const [submitted, setSubmitted] = useState(false);

  const { data: musicianInfo, isLoading, isError, error } = useQuery<MusicianInfo>({
    queryKey: ['/api/book', username],
    queryFn: async () => {
      const res = await fetch(`/api/book/${username}`);
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error || `${res.status}: ${res.statusText}`);
      }
      return res.json();
    },
    retry: false,
  });

  const form = useForm<BookingFormValues>({
    resolver: zodResolver(insertBookingEnquirySchema),
    defaultValues: {
      clientName: "",
      clientEmail: "",
      clientPhone: "",
      eventType: "",
      preferredDate: "",
      venue: "",
      estimatedBudget: "",
      message: "",
    },
  });

  const submitMutation = useMutation({
    mutationFn: async (data: BookingFormValues) => {
      const res = await fetch(`/api/book/${username}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok) {
        const body = await res.json();
        throw new Error(body.error || "Failed to submit enquiry");
      }
      return res.json();
    },
    onSuccess: () => {
      setSubmitted(true);
    },
  });

  const onSubmit = (data: BookingFormValues) => {
    submitMutation.mutate(data);
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-950 to-slate-900 flex items-center justify-center">
        <Loader2 className="h-10 w-10 animate-spin text-purple-400" />
      </div>
    );
  }

  if (isError) {
    const errMsg = error instanceof Error ? error.message : "";
    const notAccepting = errMsg.startsWith("403") || errMsg.includes("not_accepting_bookings");

    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-950 to-slate-900 flex items-center justify-center p-4">
        <div className="max-w-md w-full text-center">
          <div className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-2xl p-10">
            <Music2 className="h-14 w-14 text-purple-400 mx-auto mb-6" />
            <h1 className="text-2xl font-bold text-white mb-3">
              {notAccepting ? "Not Accepting Bookings" : "Page Not Found"}
            </h1>
            <p className="text-slate-300 leading-relaxed">
              {notAccepting
                ? `@${username} is not currently accepting booking enquiries. Please check back later or contact them directly.`
                : `We couldn't find a booking page for @${username}.`}
            </p>
          </div>
          <p className="mt-8 text-slate-500 text-sm">
            Powered by{" "}
            <a href="https://www.jamjarpro.com" className="text-purple-400 hover:text-purple-300 transition-colors" target="_blank" rel="noopener noreferrer">
              JamJar Pro
            </a>
          </p>
        </div>
      </div>
    );
  }

  if (submitted) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-950 to-slate-900 flex items-center justify-center p-4">
        <div className="max-w-md w-full text-center">
          <div className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-2xl p-10">
            <CheckCircle2 className="h-14 w-14 text-green-400 mx-auto mb-6" />
            <h1 className="text-2xl font-bold text-white mb-3">Enquiry Sent!</h1>
            <p className="text-slate-300 leading-relaxed">
              Thank you for reaching out to <strong className="text-white">{musicianInfo?.musicianName}</strong>. We've sent a confirmation to your email and they'll be in touch with you shortly.
            </p>
          </div>
          <p className="mt-8 text-slate-500 text-sm">
            Powered by{" "}
            <a href="https://www.jamjarpro.com" className="text-purple-400 hover:text-purple-300 transition-colors" target="_blank" rel="noopener noreferrer">
              JamJar Pro
            </a>
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-950 to-slate-900 py-12 px-4">
      <div className="max-w-2xl mx-auto">
        {/* Header */}
        <div className="text-center mb-10">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-purple-600/20 border border-purple-500/30 rounded-full mb-5">
            <Music2 className="h-8 w-8 text-purple-400" />
          </div>
          <h1 className="text-3xl font-bold text-white mb-2">{musicianInfo?.musicianName}</h1>
          <p className="text-purple-300 text-sm font-medium mb-4">@{musicianInfo?.username}</p>
          {musicianInfo?.bookingFormMessage && (
            <p className="text-slate-300 text-base leading-relaxed max-w-lg mx-auto bg-white/5 rounded-xl px-6 py-4 border border-white/10">
              {musicianInfo.bookingFormMessage}
            </p>
          )}
        </div>

        {/* Form Card */}
        <div className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-2xl p-8">
          <h2 className="text-lg font-semibold text-white mb-6">Send a Booking Enquiry</h2>

          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5">
              {/* Client Name & Email */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <FormField
                  control={form.control}
                  name="clientName"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-slate-200 flex items-center gap-2">
                        <User className="h-3.5 w-3.5" /> Your Name
                      </FormLabel>
                      <FormControl>
                        <Input
                          placeholder="Jane Smith"
                          className="bg-white/10 border-white/20 text-white placeholder:text-slate-400 focus:border-purple-400"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage className="text-red-400" />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="clientEmail"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-slate-200 flex items-center gap-2">
                        <Mail className="h-3.5 w-3.5" /> Email Address
                      </FormLabel>
                      <FormControl>
                        <Input
                          type="email"
                          placeholder="jane@example.com"
                          className="bg-white/10 border-white/20 text-white placeholder:text-slate-400 focus:border-purple-400"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage className="text-red-400" />
                    </FormItem>
                  )}
                />
              </div>

              {/* Phone */}
              <FormField
                control={form.control}
                name="clientPhone"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-slate-200 flex items-center gap-2">
                      <Phone className="h-3.5 w-3.5" /> Phone Number <span className="text-slate-500 font-normal text-xs">(optional)</span>
                    </FormLabel>
                    <FormControl>
                      <Input
                        placeholder="+44 7700 900123"
                        className="bg-white/10 border-white/20 text-white placeholder:text-slate-400 focus:border-purple-400"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage className="text-red-400" />
                  </FormItem>
                )}
              />

              {/* Event Type & Preferred Date */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <FormField
                  control={form.control}
                  name="eventType"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-slate-200 flex items-center gap-2">
                        <Music2 className="h-3.5 w-3.5" /> Event Type
                      </FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger className="bg-white/10 border-white/20 text-white focus:border-purple-400">
                            <SelectValue placeholder="Select event type" className="text-slate-400" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="Wedding">Wedding</SelectItem>
                          <SelectItem value="Corporate Event">Corporate Event</SelectItem>
                          <SelectItem value="Private Party">Private Party</SelectItem>
                          <SelectItem value="Festival">Festival</SelectItem>
                          <SelectItem value="Concert">Concert</SelectItem>
                          <SelectItem value="Bar / Pub Gig">Bar / Pub Gig</SelectItem>
                          <SelectItem value="Restaurant">Restaurant</SelectItem>
                          <SelectItem value="Birthday Party">Birthday Party</SelectItem>
                          <SelectItem value="Other">Other</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage className="text-red-400" />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="preferredDate"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-slate-200 flex items-center gap-2">
                        <CalendarDays className="h-3.5 w-3.5" /> Preferred Date
                      </FormLabel>
                      <FormControl>
                        <Input
                          type="date"
                          className="bg-white/10 border-white/20 text-white placeholder:text-slate-400 focus:border-purple-400"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage className="text-red-400" />
                    </FormItem>
                  )}
                />
              </div>

              {/* Venue & Budget */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <FormField
                  control={form.control}
                  name="venue"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-slate-200 flex items-center gap-2">
                        <MapPin className="h-3.5 w-3.5" /> Venue / Location <span className="text-slate-500 font-normal text-xs">(optional)</span>
                      </FormLabel>
                      <FormControl>
                        <Input
                          placeholder="The Grand Ballroom, London"
                          className="bg-white/10 border-white/20 text-white placeholder:text-slate-400 focus:border-purple-400"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage className="text-red-400" />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="estimatedBudget"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-slate-200 flex items-center gap-2">
                        <DollarSign className="h-3.5 w-3.5" /> Estimated Budget <span className="text-slate-500 font-normal text-xs">(optional)</span>
                      </FormLabel>
                      <FormControl>
                        <Input
                          placeholder="£500 – £1,000"
                          className="bg-white/10 border-white/20 text-white placeholder:text-slate-400 focus:border-purple-400"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage className="text-red-400" />
                    </FormItem>
                  )}
                />
              </div>

              {/* Message */}
              <FormField
                control={form.control}
                name="message"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-slate-200 flex items-center gap-2">
                      <MessageSquare className="h-3.5 w-3.5" /> Additional Details <span className="text-slate-500 font-normal text-xs">(optional)</span>
                    </FormLabel>
                    <FormControl>
                      <Textarea
                        placeholder="Tell us more about your event — set length, style, any specific requirements..."
                        className="bg-white/10 border-white/20 text-white placeholder:text-slate-400 focus:border-purple-400 resize-none min-h-[120px]"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage className="text-red-400" />
                  </FormItem>
                )}
              />

              {submitMutation.isError && (
                <p className="text-red-400 text-sm text-center">
                  {(submitMutation.error as Error)?.message || "Something went wrong. Please try again."}
                </p>
              )}

              <Button
                type="submit"
                disabled={submitMutation.isPending}
                className="w-full bg-purple-600 hover:bg-purple-500 text-white font-semibold py-3 text-base rounded-xl"
              >
                {submitMutation.isPending ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Sending Enquiry...
                  </>
                ) : (
                  "Send Booking Enquiry"
                )}
              </Button>
            </form>
          </Form>
        </div>

        {/* Footer */}
        <p className="mt-8 text-center text-slate-500 text-sm">
          Powered by{" "}
          <a href="https://www.jamjarpro.com" className="text-purple-400 hover:text-purple-300 transition-colors" target="_blank" rel="noopener noreferrer">
            JamJar Pro
          </a>{" "}
          — the musician's back office
        </p>
      </div>
    </div>
  );
}
