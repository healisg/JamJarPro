import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { motion } from "framer-motion";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Loader2, CalendarCheck2, ReceiptText, PieChart } from "lucide-react";
import { FcGoogle } from "react-icons/fc";
import { Separator } from "@/components/ui/separator";
import { analytics } from "@/lib/analytics";
import { useMutation } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";

const loginSchema = z.object({
  username: z.string().min(1, "Username is required"),
  password: z.string().min(1, "Password is required"),
});

const forgotPasswordSchema = z.object({
  email: z.string().email("Please enter a valid email address"),
});

const registerSchema = z.object({
  username: z.string().min(3, "Username must be at least 3 characters"),
  email: z.string().email("Please enter a valid email address"),
  fullName: z.string().optional(),
  password: z.string().min(8, "Password must be at least 8 characters"),
  confirmPassword: z.string(),
}).refine(data => data.password === data.confirmPassword, {
  message: "Passwords do not match",
  path: ["confirmPassword"],
});

export default function AuthPage() {
  const [isLogin, setIsLogin] = useState(true);
  const [isForgotPassword, setIsForgotPassword] = useState(false);
  const [forgotPasswordSent, setForgotPasswordSent] = useState(false);
  const [, navigate] = useLocation();
  const { user, isLoading, loginMutation, registerMutation } = useAuth();

  const forgotPasswordMutation = useMutation({
    mutationFn: async (data: z.infer<typeof forgotPasswordSchema>) => {
      const res = await apiRequest("POST", "/api/auth/forgot-password", data);
      return res.json();
    },
    onSuccess: () => {
      setForgotPasswordSent(true);
    },
  });

  const loginForm = useForm<z.infer<typeof loginSchema>>({
    resolver: zodResolver(loginSchema),
    defaultValues: { username: "", password: "" },
  });

  const forgotPasswordForm = useForm<z.infer<typeof forgotPasswordSchema>>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: "" },
  });

  const registerForm = useForm<z.infer<typeof registerSchema>>({
    resolver: zodResolver(registerSchema),
    defaultValues: { username: "", email: "", fullName: "", password: "", confirmPassword: "" },
  });

  const onLoginSubmit = (data: z.infer<typeof loginSchema>) => {
    loginMutation.mutate(data);
  };

  const onRegisterSubmit = (data: z.infer<typeof registerSchema>) => {
    registerMutation.mutate(data);
  };

  useEffect(() => {
    analytics.pageView("auth_page", isLogin ? "Login Page" : "Registration Page");
    if (user && !isLoading) navigate("/app");
  }, [user, isLoading, isLogin, navigate]);

  if (isLoading || user) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-slate-100">
        <Loader2 className="h-8 w-8 animate-spin text-slate-400" />
      </div>
    );
  }

  const onForgotPasswordSubmit = (data: z.infer<typeof forgotPasswordSchema>) => {
    forgotPasswordMutation.mutate(data);
  };

  const switchToRegister = () => {
    setIsLogin(false);
    setIsForgotPassword(false);
    setForgotPasswordSent(false);
    analytics.track("auth_tab_switch", { category: "user_interaction", tab: "register" });
  };

  const switchToLogin = () => {
    setIsLogin(true);
    setIsForgotPassword(false);
    setForgotPasswordSent(false);
    analytics.track("auth_tab_switch", { category: "user_interaction", tab: "login" });
  };

  const showForgotPassword = () => {
    setIsForgotPassword(true);
    setForgotPasswordSent(false);
    forgotPasswordForm.reset();
  };

  return (
    <div className="min-h-screen bg-slate-100 flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: "easeOut" }}
        className="w-full max-w-4xl bg-white rounded-3xl shadow-2xl shadow-slate-200/80 overflow-hidden flex flex-col md:flex-row min-h-[580px]"
      >

        {/* Left panel */}
        <div className="relative md:w-[42%] bg-[#0f1c2e] flex flex-col justify-between p-8 md:p-10">
          {/* Subtle background texture */}
          <div className="absolute inset-0 opacity-[0.04] pointer-events-none"
            style={{ backgroundImage: "radial-gradient(circle at 30% 20%, #ffffff 1px, transparent 1px), radial-gradient(circle at 70% 60%, #ffffff 1px, transparent 1px)", backgroundSize: "40px 40px" }}
          />

          <div className="relative z-10">
            {/* Logo */}
            <motion.img
              src="/jamjarpro-logo.png"
              alt="JamJar Pro"
              className="h-9 w-auto brightness-0 invert opacity-90"
              initial={{ opacity: 0, x: -16 }}
              animate={{ opacity: 0.9, x: 0 }}
              transition={{ duration: 0.5, delay: 0.2, ease: "easeOut" }}
            />

            {/* Headline */}
            <motion.div
              className="mt-12"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.5, delay: 0.35, ease: "easeOut" }}
            >
              <h2 className="text-3xl md:text-4xl font-bold text-white leading-tight tracking-tight">
                Your music,<br />your money,<br />
                <span className="text-slate-400">one clear picture.</span>
              </h2>
              <p className="mt-4 text-slate-400 text-sm leading-relaxed">
                The end-to-end back office for gigging musicians — gig management, expenses, invoicing, and insights in one place.
              </p>
            </motion.div>
          </div>

          {/* Feature pills */}
          <motion.div
            className="relative z-10 mt-10"
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.5, delay: 0.5, ease: "easeOut" }}
          >
            <div className="flex items-stretch gap-0 divide-x divide-slate-700">
              <div className="flex-1 pr-4">
                <div className="flex items-center gap-1.5 mb-0.5">
                  <CalendarCheck2 className="h-3.5 w-3.5 text-slate-300" />
                  <span className="text-xs font-semibold text-white">Gigs</span>
                </div>
                <span className="text-[11px] text-slate-500">Smart scheduling</span>
              </div>
              <div className="flex-1 px-4">
                <div className="flex items-center gap-1.5 mb-0.5">
                  <ReceiptText className="h-3.5 w-3.5 text-slate-300" />
                  <span className="text-xs font-semibold text-white">Expenses</span>
                </div>
                <span className="text-[11px] text-slate-500">Tax-ready tracking</span>
              </div>
              <div className="flex-1 pl-4">
                <div className="flex items-center gap-1.5 mb-0.5">
                  <PieChart className="h-3.5 w-3.5 text-slate-300" />
                  <span className="text-xs font-semibold text-white">Insights</span>
                </div>
                <span className="text-[11px] text-slate-500">Real-time analytics</span>
              </div>
            </div>
          </motion.div>
        </div>

        {/* Right panel */}
        <div className="flex-1 flex flex-col justify-center px-8 md:px-12 py-10">
          {isLogin && !isForgotPassword ? (
            <>
              <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Welcome back</h1>
              <p className="mt-1 text-sm text-slate-500">Sign in to your JamJar Pro account.</p>

              <div className="mt-8 space-y-4">
                {/* Google */}
                <button
                  type="button"
                  onClick={() => {
                    analytics.track("google_login_click", { category: "auth" });
                    window.location.href = "/api/auth/google";
                  }}
                  className="w-full flex items-center justify-center gap-2.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors shadow-sm"
                >
                  <FcGoogle className="h-5 w-5" />
                  Continue with Google
                </button>

                <div className="relative">
                  <div className="absolute inset-0 flex items-center">
                    <Separator className="w-full" />
                  </div>
                  <div className="relative flex justify-center text-xs">
                    <span className="bg-white px-3 text-slate-400">or continue with email</span>
                  </div>
                </div>

                <Form {...loginForm}>
                  <form onSubmit={loginForm.handleSubmit(onLoginSubmit)} className="space-y-4">
                    <FormField
                      control={loginForm.control}
                      name="username"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-sm text-slate-700">Username or Email</FormLabel>
                          <FormControl>
                            <Input
                              placeholder="Enter username or email"
                              className="rounded-xl bg-slate-50 border-slate-200 focus:bg-white h-11"
                              {...field}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={loginForm.control}
                      name="password"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-sm text-slate-700">Password</FormLabel>
                          <FormControl>
                            <Input
                              type="password"
                              placeholder="••••••••"
                              className="rounded-xl bg-slate-50 border-slate-200 focus:bg-white h-11"
                              {...field}
                            />
                          </FormControl>
                          <FormMessage />
                          <div className="flex justify-end">
                            <button
                              type="button"
                              onClick={showForgotPassword}
                              className="text-xs text-slate-500 hover:text-slate-800 hover:underline"
                            >
                              Forgot password?
                            </button>
                          </div>
                        </FormItem>
                      )}
                    />
                    <Button
                      type="submit"
                      className="w-full h-11 rounded-xl bg-[#0f1c2e] hover:bg-[#1a2f4a] text-white font-medium text-sm transition-colors"
                      disabled={loginMutation.isPending}
                    >
                      {loginMutation.isPending ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : null}
                      Sign in
                    </Button>
                  </form>
                </Form>

                <p className="text-center text-sm text-slate-500">
                  Need an account?{" "}
                  <button onClick={switchToRegister} className="font-semibold text-slate-900 hover:underline">
                    Register
                  </button>
                </p>
              </div>
            </>
          ) : isLogin && isForgotPassword ? (
            <>
              <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Reset your password</h1>
              <p className="mt-1 text-sm text-slate-500">
                Enter your email and we'll send you a link to reset your password.
              </p>

              <div className="mt-8 space-y-4">
                {forgotPasswordSent ? (
                  <div className="rounded-xl bg-green-50 border border-green-200 p-5 text-center">
                    <p className="text-sm font-medium text-green-800">Check your inbox</p>
                    <p className="mt-1 text-sm text-green-700">
                      If an account exists for that email, a reset link has been sent. It expires in 1 hour.
                    </p>
                  </div>
                ) : (
                  <Form {...forgotPasswordForm}>
                    <form onSubmit={forgotPasswordForm.handleSubmit(onForgotPasswordSubmit)} className="space-y-4">
                      <FormField
                        control={forgotPasswordForm.control}
                        name="email"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel className="text-sm text-slate-700">Email address</FormLabel>
                            <FormControl>
                              <Input
                                type="email"
                                placeholder="you@email.com"
                                className="rounded-xl bg-slate-50 border-slate-200 focus:bg-white h-11"
                                {...field}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      {forgotPasswordMutation.isError && (
                        <p className="text-sm text-red-600">Something went wrong. Please try again.</p>
                      )}
                      <Button
                        type="submit"
                        className="w-full h-11 rounded-xl bg-[#0f1c2e] hover:bg-[#1a2f4a] text-white font-medium text-sm transition-colors"
                        disabled={forgotPasswordMutation.isPending}
                      >
                        {forgotPasswordMutation.isPending ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : null}
                        Send reset link
                      </Button>
                    </form>
                  </Form>
                )}

                <p className="text-center text-sm text-slate-500">
                  <button onClick={switchToLogin} className="font-semibold text-slate-900 hover:underline">
                    Back to sign in
                  </button>
                </p>
              </div>
            </>
          ) : (
            <>
              <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Create an account</h1>
              <p className="mt-1 text-sm text-slate-500">Get started with JamJar Pro today.</p>

              <div className="mt-8 space-y-4">
                {/* Google */}
                <button
                  type="button"
                  onClick={() => {
                    analytics.track("google_signup_click", { category: "auth" });
                    window.location.href = "/api/auth/google";
                  }}
                  className="w-full flex items-center justify-center gap-2.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors shadow-sm"
                >
                  <FcGoogle className="h-5 w-5" />
                  Sign up with Google
                </button>

                <div className="relative">
                  <div className="absolute inset-0 flex items-center">
                    <Separator className="w-full" />
                  </div>
                  <div className="relative flex justify-center text-xs">
                    <span className="bg-white px-3 text-slate-400">or sign up with email</span>
                  </div>
                </div>

                <Form {...registerForm}>
                  <form onSubmit={registerForm.handleSubmit(onRegisterSubmit)} className="space-y-3">
                    <div className="grid grid-cols-2 gap-3">
                      <FormField
                        control={registerForm.control}
                        name="username"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel className="text-sm text-slate-700">Username</FormLabel>
                            <FormControl>
                              <Input
                                placeholder="username"
                                className="rounded-xl bg-slate-50 border-slate-200 focus:bg-white h-10"
                                {...field}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={registerForm.control}
                        name="fullName"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel className="text-sm text-slate-700">Full Name</FormLabel>
                            <FormControl>
                              <Input
                                placeholder="Optional"
                                className="rounded-xl bg-slate-50 border-slate-200 focus:bg-white h-10"
                                {...field}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>
                    <FormField
                      control={registerForm.control}
                      name="email"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-sm text-slate-700">Email</FormLabel>
                          <FormControl>
                            <Input
                              type="email"
                              placeholder="you@email.com"
                              className="rounded-xl bg-slate-50 border-slate-200 focus:bg-white h-10"
                              {...field}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <div className="grid grid-cols-2 gap-3">
                      <FormField
                        control={registerForm.control}
                        name="password"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel className="text-sm text-slate-700">Password</FormLabel>
                            <FormControl>
                              <Input
                                type="password"
                                placeholder="min. 8 chars"
                                className="rounded-xl bg-slate-50 border-slate-200 focus:bg-white h-10"
                                {...field}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={registerForm.control}
                        name="confirmPassword"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel className="text-sm text-slate-700">Confirm</FormLabel>
                            <FormControl>
                              <Input
                                type="password"
                                placeholder="••••••••"
                                className="rounded-xl bg-slate-50 border-slate-200 focus:bg-white h-10"
                                {...field}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>
                    <Button
                      type="submit"
                      className="w-full h-11 rounded-xl bg-[#0f1c2e] hover:bg-[#1a2f4a] text-white font-medium text-sm transition-colors"
                      disabled={registerMutation.isPending}
                    >
                      {registerMutation.isPending ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : null}
                      Create account
                    </Button>
                  </form>
                </Form>

                <p className="text-center text-sm text-slate-500">
                  Already have an account?{" "}
                  <button onClick={switchToLogin} className="font-semibold text-slate-900 hover:underline">
                    Sign in
                  </button>
                </p>
              </div>
            </>
          )}

          <p className="mt-8 text-center text-xs text-slate-400">
            By continuing, you agree to our{" "}
            <a href="/terms" className="hover:text-slate-600 underline">Terms</a>
            {" "}and{" "}
            <a href="/privacy" className="hover:text-slate-600 underline">Privacy Policy</a>
          </p>
        </div>
      </motion.div>
    </div>
  );
}
