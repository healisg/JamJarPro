import { useState, useEffect } from "react";
import { useLocation, useSearch } from "wouter";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { motion } from "framer-motion";
import { useMutation } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Loader2, CheckCircle2 } from "lucide-react";

const resetSchema = z.object({
  password: z.string().min(8, "Password must be at least 8 characters"),
  confirmPassword: z.string(),
}).refine(data => data.password === data.confirmPassword, {
  message: "Passwords do not match",
  path: ["confirmPassword"],
});

function EditorialWordmark() {
  return (
    <span className="flex items-baseline gap-1.5" aria-label="JamJar Pro">
      <span className="font-['Playfair_Display'] text-[#f5f5dc] text-[26px] leading-none font-normal tracking-tight">JamJar</span>
      <span className="font-['Playfair_Display'] italic text-amber-400 text-[26px] leading-none font-normal tracking-tight">Pro</span>
      <span className="font-['Playfair_Display'] text-amber-400 text-[26px] leading-none -ml-0.5">.</span>
    </span>
  );
}

const inputClass =
  "rounded-sm bg-white/[0.03] border border-white/10 text-[#f5f5dc] placeholder-[#f5f5dc]/25 px-4 h-11 text-sm font-mono focus:outline-none focus:border-amber-400/60 focus-visible:ring-0 focus-visible:ring-offset-0 transition-colors";

export default function ResetPasswordPage() {
  const [, navigate] = useLocation();
  const search = useSearch();
  const params = new URLSearchParams(search);
  const token = params.get("token") ?? "";

  const [success, setSuccess] = useState(false);

  const resetMutation = useMutation({
    mutationFn: async (data: z.infer<typeof resetSchema>) => {
      const res = await apiRequest("POST", "/api/auth/reset-password", {
        token,
        password: data.password,
      });
      if (!res.ok) {
        const body = await res.json();
        throw new Error(body.error || "Failed to reset password");
      }
      return res.json();
    },
    onSuccess: () => {
      setSuccess(true);
      setTimeout(() => navigate("/auth"), 2500);
    },
  });

  const form = useForm<z.infer<typeof resetSchema>>({
    resolver: zodResolver(resetSchema),
    defaultValues: { password: "", confirmPassword: "" },
  });

  useEffect(() => {
    if (!token) navigate("/auth");
  }, [token, navigate]);

  const onSubmit = (data: z.infer<typeof resetSchema>) => {
    resetMutation.mutate(data);
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-[#0a0a0f]"
      style={{ background: "radial-gradient(ellipse at 30% 40%, #14101a 0%, #0a0a0f 60%, #050507 100%)" }}
    >
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: "easeOut" }}
        className="w-full max-w-sm bg-[#0a0a0f] border border-white/10 overflow-hidden"
        style={{ boxShadow: "0 32px 64px -16px rgba(0,0,0,0.8), 0 0 0 1px rgba(245,158,11,0.05)" }}
      >
        {/* Header */}
        <div className="px-8 pt-8 pb-6 border-b border-white/8">
          <a href="/" className="inline-block hover:opacity-80 transition-opacity">
            <EditorialWordmark />
          </a>
          <div className="mt-3 h-px w-10 bg-amber-400/40" />
          <p className="mt-3 text-[10px] font-mono uppercase tracking-[0.3em] text-[#f5f5dc]/40">
            Set a new password
          </p>
        </div>

        {/* Body */}
        <div className="px-8 py-7">
          {success ? (
            <div className="flex flex-col items-center gap-3 py-4 text-center">
              <CheckCircle2 className="h-9 w-9 text-green-500" />
              <p className="text-sm font-medium text-[#f5f5dc]">Password updated</p>
              <p className="text-xs text-[#f5f5dc]/50">Redirecting you to sign in…</p>
            </div>
          ) : resetMutation.isError ? (
            <div className="space-y-4">
              <div className="border border-red-500/30 bg-red-500/10 rounded-sm p-4 text-center">
                <p className="text-sm font-medium text-red-400">
                  {(resetMutation.error as Error).message}
                </p>
                <p className="mt-1 text-xs text-[#f5f5dc]/50">
                  The link may have expired. Please request a new one.
                </p>
              </div>
              <button
                onClick={() => navigate("/auth")}
                className="w-full text-center text-xs font-mono uppercase tracking-[0.2em] text-[#f5f5dc]/50 hover:text-[#f5f5dc] transition-colors"
              >
                Back to sign in
              </button>
            </div>
          ) : (
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <FormField
                  control={form.control}
                  name="password"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-[10px] font-mono uppercase tracking-[0.3em] text-[#f5f5dc]/55">
                        New password
                      </FormLabel>
                      <FormControl>
                        <Input
                          type="password"
                          placeholder="min. 8 characters"
                          className={inputClass}
                          {...field}
                        />
                      </FormControl>
                      <FormMessage className="text-xs text-red-400" />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="confirmPassword"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-[10px] font-mono uppercase tracking-[0.3em] text-[#f5f5dc]/55">
                        Confirm new password
                      </FormLabel>
                      <FormControl>
                        <Input
                          type="password"
                          placeholder="••••••••"
                          className={inputClass}
                          {...field}
                        />
                      </FormControl>
                      <FormMessage className="text-xs text-red-400" />
                    </FormItem>
                  )}
                />

                <div className="pt-1">
                  <button
                    type="submit"
                    disabled={resetMutation.isPending}
                    className="w-full inline-flex items-center justify-center gap-2 h-11 bg-amber-500 hover:bg-amber-400 text-[#0a0a0f] text-xs font-mono uppercase tracking-[0.3em] disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                    style={{ clipPath: "polygon(0 0, calc(100% - 10px) 0, 100% 10px, 100% 100%, 10px 100%, 0 calc(100% - 10px))" }}
                  >
                    {resetMutation.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
                    Reset password
                  </button>
                </div>

                <p className="text-center">
                  <button
                    type="button"
                    onClick={() => navigate("/auth")}
                    className="text-[10px] font-mono uppercase tracking-[0.25em] text-[#f5f5dc]/40 hover:text-amber-400/80 transition-colors"
                  >
                    Back to sign in
                  </button>
                </p>
              </form>
            </Form>
          )}
        </div>
      </motion.div>
    </div>
  );
}
