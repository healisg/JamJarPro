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
import { Loader2 } from "lucide-react";

const resetSchema = z.object({
  password: z.string().min(8, "Password must be at least 8 characters"),
  confirmPassword: z.string(),
}).refine(data => data.password === data.confirmPassword, {
  message: "Passwords do not match",
  path: ["confirmPassword"],
});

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
    if (!token) {
      navigate("/auth");
    }
  }, [token, navigate]);

  const onSubmit = (data: z.infer<typeof resetSchema>) => {
    resetMutation.mutate(data);
  };

  return (
    <div className="min-h-screen bg-slate-100 flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: "easeOut" }}
        className="w-full max-w-md bg-white rounded-3xl shadow-2xl shadow-slate-200/80 overflow-hidden"
      >
        <div className="bg-[#0f1c2e] px-8 py-6 text-center">
          <img src="/jamjarpro-logo.png" alt="JamJar Pro" className="h-8 mx-auto brightness-0 invert" />
          <h1 className="mt-2 text-white text-lg font-semibold">Set a new password</h1>
        </div>

        <div className="px-8 py-8">
          {success ? (
            <div className="text-center space-y-3">
              <div className="rounded-xl bg-green-50 border border-green-200 p-5">
                <p className="text-sm font-medium text-green-800">Password updated!</p>
                <p className="mt-1 text-sm text-green-700">
                  Your password has been reset. Redirecting you to sign in…
                </p>
              </div>
            </div>
          ) : resetMutation.isError ? (
            <div className="space-y-4">
              <div className="rounded-xl bg-red-50 border border-red-200 p-5 text-center">
                <p className="text-sm font-medium text-red-800">
                  {(resetMutation.error as Error).message}
                </p>
                <p className="mt-1 text-sm text-red-700">
                  The link may have expired. Please request a new one.
                </p>
              </div>
              <button
                onClick={() => navigate("/auth")}
                className="w-full text-center text-sm font-semibold text-slate-900 hover:underline"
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
                      <FormLabel className="text-sm text-slate-700">New password</FormLabel>
                      <FormControl>
                        <Input
                          type="password"
                          placeholder="min. 8 characters"
                          className="rounded-xl bg-slate-50 border-slate-200 focus:bg-white h-11"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="confirmPassword"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-sm text-slate-700">Confirm new password</FormLabel>
                      <FormControl>
                        <Input
                          type="password"
                          placeholder="••••••••"
                          className="rounded-xl bg-slate-50 border-slate-200 focus:bg-white h-11"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <Button
                  type="submit"
                  className="w-full h-11 rounded-xl bg-[#0f1c2e] hover:bg-[#1a2f4a] text-white font-medium text-sm transition-colors"
                  disabled={resetMutation.isPending}
                >
                  {resetMutation.isPending ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : null}
                  Reset password
                </Button>

                <p className="text-center text-sm text-slate-500">
                  <button type="button" onClick={() => navigate("/auth")} className="font-semibold text-slate-900 hover:underline">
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
