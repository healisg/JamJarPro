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
import { Loader2, ArrowRight } from "lucide-react";
import { FcGoogle } from "react-icons/fc";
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

const ALBUM_BARCODE = [
  2, 1, 3, 1, 2, 1, 1, 2, 3, 1, 1, 2, 2, 1, 3, 1, 2, 2, 1, 1, 3, 2, 1, 2, 1,
  3, 1, 2, 1, 1, 2, 3, 1, 2, 2, 1, 3, 1, 1, 2, 2, 1, 1, 3, 2,
];

const PAPER_GRAIN =
  'url("data:image/svg+xml,%3Csvg viewBox=%220 0 400 400%22 xmlns=%22http://www.w3.org/2000/svg%22%3E%3Cfilter id=%22n%22%3E%3CfeTurbulence type=%22fractalNoise%22 baseFrequency=%220.85%22 numOctaves=%222%22 stitchTiles=%22stitch%22/%3E%3C/filter%3E%3Crect width=%22100%25%22 height=%22100%25%22 filter=%22url(%23n)%22/%3E%3C/svg%3E")';

function EditorialWordmark({ size = "md" }: { size?: "sm" | "md" | "lg" }) {
  const sz = size === "lg" ? "text-[34px]" : size === "sm" ? "text-base" : "text-[26px]";
  return (
    <span className="flex items-baseline gap-1.5" aria-label="JamJar Pro">
      <span className={`font-['Playfair_Display'] text-[#f5f5dc] ${sz} leading-none font-normal tracking-tight`}>JamJar</span>
      <span className={`font-['Playfair_Display'] italic text-amber-400 ${sz} leading-none font-normal tracking-tight`}>Pro</span>
      <span className={`font-['Playfair_Display'] text-amber-400 ${sz} leading-none -ml-0.5`}>.</span>
    </span>
  );
}

function FieldLabel({ children }: { children: React.ReactNode }) {
  return (
    <FormLabel className="text-[10px] font-mono uppercase tracking-[0.3em] text-[#f5f5dc]/55">
      {children}
    </FormLabel>
  );
}

const inputClass =
  "rounded-sm bg-white/[0.03] border border-white/8 text-[#f5f5dc] placeholder-[#f5f5dc]/25 px-4 h-11 text-sm font-mono focus:outline-none focus:border-amber-400/60 focus-visible:ring-0 focus-visible:ring-offset-0 transition-colors";

const primaryBtn =
  "w-full inline-flex items-center justify-center gap-2 px-7 h-11 bg-amber-500 hover:bg-amber-400 text-[#0a0a0f] text-xs font-mono uppercase tracking-[0.3em] disabled:opacity-40 disabled:cursor-not-allowed transition-colors";
const primaryBtnClip = {
  clipPath: "polygon(0 0, calc(100% - 10px) 0, 100% 10px, 100% 100%, 10px 100%, 0 calc(100% - 10px))",
};

function GoogleButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="w-full flex items-center justify-center gap-2.5 rounded-sm border border-white/10 bg-white/[0.03] hover:bg-white/[0.06] hover:border-white/20 px-4 h-11 text-sm text-[#f5f5dc]/85 font-mono uppercase tracking-[0.2em] transition-colors"
    >
      <FcGoogle className="h-4 w-4" />
      {label}
    </button>
  );
}

function OrDivider({ label }: { label: string }) {
  return (
    <div className="relative my-1">
      <div className="absolute inset-0 flex items-center">
        <div className="w-full h-px bg-white/8" />
      </div>
      <div className="relative flex justify-center">
        <span className="bg-[#0a0a0f] px-3 text-[10px] font-mono uppercase tracking-[0.3em] text-[#f5f5dc]/35">{label}</span>
      </div>
    </div>
  );
}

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
      <div className="flex items-center justify-center min-h-screen bg-[#0a0a0f]">
        <Loader2 className="h-8 w-8 animate-spin text-amber-400/70" />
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
    <div
      className="min-h-screen w-full flex items-center justify-center p-4 sm:p-6 md:p-10 antialiased font-['Inter']"
      style={{
        background:
          "radial-gradient(ellipse at 30% 40%, #14101a 0%, #0a0a0f 60%, #050507 100%)",
      }}
    >
      {/* Page-wide grain */}
      <div
        aria-hidden="true"
        className="fixed inset-0 pointer-events-none opacity-[0.05] mix-blend-overlay z-0"
        style={{ backgroundImage: PAPER_GRAIN }}
      />
      {/* Soft warm glow */}
      <div
        aria-hidden="true"
        className="fixed -left-32 top-1/3 w-[600px] h-[600px] rounded-full pointer-events-none z-0"
        style={{
          background: "radial-gradient(circle, rgba(245,158,11,0.12) 0%, rgba(245,158,11,0) 60%)",
          filter: "blur(40px)",
        }}
      />

      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: "easeOut" }}
        className="relative z-10 w-full max-w-5xl bg-[#0a0a0f] border border-white/10 overflow-hidden flex flex-col md:flex-row min-h-[640px]"
        style={{ boxShadow: "0 40px 80px -20px rgba(0,0,0,0.7), 0 0 0 1px rgba(245,158,11,0.04)" }}
      >
        {/* === LEFT PANEL — Album sleeve aesthetic === */}
        <div
          className="relative md:w-[44%] flex flex-col justify-between p-8 md:p-10 border-b md:border-b-0 md:border-r border-white/8"
          style={{
            background:
              "linear-gradient(180deg, #14101a 0%, #0f0c14 60%, #0a0810 100%)",
          }}
        >
          {/* Cardboard grain */}
          <div
            aria-hidden="true"
            className="absolute inset-0 pointer-events-none opacity-[0.06] mix-blend-overlay"
            style={{ backgroundImage: PAPER_GRAIN }}
          />
          {/* Faint vinyl ring */}
          <div
            aria-hidden="true"
            className="absolute -right-32 -bottom-32 w-[420px] h-[420px] rounded-full pointer-events-none opacity-40"
            style={{
              background:
                "repeating-radial-gradient(circle at center, transparent 0px, transparent 4px, rgba(245, 215, 175, 0.06) 4px, rgba(245, 215, 175, 0.06) 5px)",
              maskImage: "radial-gradient(circle at center, black 30%, transparent 70%)",
              WebkitMaskImage: "radial-gradient(circle at center, black 30%, transparent 70%)",
            }}
          />

          {/* Top: catalog mark + logo */}
          <div className="relative z-10">
            <div className="flex items-center justify-between mb-10">
              <p className="text-[9px] text-amber-400/70 tracking-[0.4em] uppercase font-mono">JJP · 001</p>
              <p className="text-[9px] text-[#f5f5dc]/35 tracking-[0.3em] uppercase font-mono">Side A</p>
            </div>

            <a href="/" className="inline-block hover:opacity-80 transition-opacity">
              <EditorialWordmark size="lg" />
            </a>

            <motion.div
              className="mt-12"
              initial={{ opacity: 0, x: -16 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.5, delay: 0.2, ease: "easeOut" }}
            >
              <p className="text-[10px] font-mono uppercase tracking-[0.4em] text-amber-400/80 mb-4">
                A working musician's record
              </p>
              <h2 className="font-['Playfair_Display'] text-3xl md:text-[40px] text-[#f5f5dc] leading-[1.05] tracking-tight">
                Stop chasing payments.<br />
                <span className="italic font-light text-amber-400">Start playing music.</span>
              </h2>
              <p
                className="mt-5 text-[#f5f5dc]/60 text-sm leading-relaxed italic max-w-[34ch]"
                style={{ fontFamily: "'Cormorant Garamond', Georgia, serif" }}
              >
                "Gigs, invoices, expenses, and tax — pressed into one calm, year-round record. So you can get back to the only side that matters."
              </p>
            </motion.div>
          </div>

          {/* Bottom: tracklist + barcode */}
          <motion.div
            className="relative z-10 mt-10"
            initial={{ opacity: 0, x: -16 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.5, delay: 0.4, ease: "easeOut" }}
          >
            <div className="flex items-baseline justify-between border-b border-white/10 pb-1.5 mb-3">
              <p className="text-[9px] text-amber-400/80 tracking-[0.3em] font-mono uppercase">Tracklist</p>
              <p className="text-[8px] text-[#f5f5dc]/30 tracking-[0.2em] font-mono uppercase">3 sides</p>
            </div>
            <ul className="space-y-1.5 text-[12px] text-[#f5f5dc]/85 mb-7">
              {[
                { n: "01", t: "Gig pipeline", d: "Smart scheduling" },
                { n: "02", t: "Expense tracking", d: "Tax-ready" },
                { n: "03", t: "Financial insights", d: "Real-time" },
              ].map((row) => (
                <li key={row.n} className="flex items-baseline gap-3">
                  <span className="font-mono text-[10px] tracking-widest text-[#f5f5dc]/40">{row.n}</span>
                  <span className="flex-1 text-[#f5f5dc]/85">{row.t}</span>
                  <span className="text-[10px] text-[#f5f5dc]/40 font-mono uppercase tracking-[0.2em]">{row.d}</span>
                </li>
              ))}
            </ul>

            {/* Barcode */}
            <div className="pt-5 border-t border-white/10 flex items-end justify-between gap-4">
              <div className="flex flex-col">
                <div className="flex items-end h-7 gap-[2px]" aria-hidden="true">
                  {ALBUM_BARCODE.slice(0, 30).map((w, i) => (
                    <div key={i} className="bg-[#f5f5dc]/70" style={{ width: `${w}px`, height: "100%" }} />
                  ))}
                </div>
                <p className="text-[8px] text-[#f5f5dc]/40 tracking-[0.3em] font-mono mt-1">5 060123 456789</p>
              </div>
              <p className="text-[8px] text-[#f5f5dc]/30 tracking-[0.3em] font-mono uppercase whitespace-nowrap">33⅓ · Stereo</p>
            </div>
          </motion.div>
        </div>

        {/* === RIGHT PANEL — Form === */}
        <div className="flex-1 flex flex-col justify-center px-7 sm:px-10 md:px-12 py-10 md:py-12 bg-[#0a0a0f]">
          {isLogin && !isForgotPassword ? (
            <>
              <p className="text-[10px] font-mono uppercase tracking-[0.4em] text-amber-400/80 mb-3">
                Side B · Sign in
              </p>
              <h1 className="font-['Playfair_Display'] text-3xl md:text-[36px] text-[#f5f5dc] leading-tight tracking-tight">
                Welcome <span className="italic font-light text-amber-400">back.</span>
              </h1>
              <p className="mt-2 text-sm text-[#f5f5dc]/55">Pick up where you left off.</p>

              <div className="mt-8 space-y-4">
                <GoogleButton
                  label="Continue with Google"
                  onClick={() => {
                    analytics.track("google_login_click", { category: "auth" });
                    window.location.href = "/api/auth/google";
                  }}
                />
                <OrDivider label="or with email" />

                <Form {...loginForm}>
                  <form onSubmit={loginForm.handleSubmit(onLoginSubmit)} className="space-y-4">
                    <FormField
                      control={loginForm.control}
                      name="username"
                      render={({ field }) => (
                        <FormItem>
                          <FieldLabel>Username or email</FieldLabel>
                          <FormControl>
                            <Input placeholder="you@email.com" className={inputClass} {...field} />
                          </FormControl>
                          <FormMessage className="text-amber-300 text-xs" />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={loginForm.control}
                      name="password"
                      render={({ field }) => (
                        <FormItem>
                          <FieldLabel>Password</FieldLabel>
                          <FormControl>
                            <Input type="password" placeholder="••••••••" className={inputClass} {...field} />
                          </FormControl>
                          <FormMessage className="text-amber-300 text-xs" />
                          <div className="flex justify-end">
                            <button
                              type="button"
                              onClick={showForgotPassword}
                              className="text-[10px] font-mono uppercase tracking-[0.25em] text-[#f5f5dc]/50 hover:text-amber-300 transition-colors"
                            >
                              Forgot password?
                            </button>
                          </div>
                        </FormItem>
                      )}
                    />
                    <Button
                      type="submit"
                      className={primaryBtn}
                      style={primaryBtnClip}
                      disabled={loginMutation.isPending}
                    >
                      {loginMutation.isPending ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <>
                          Sign in
                          <ArrowRight className="h-3.5 w-3.5" />
                        </>
                      )}
                    </Button>
                  </form>
                </Form>

                <p className="text-center text-sm text-[#f5f5dc]/55 pt-1">
                  Need an account?{" "}
                  <button onClick={switchToRegister} className="font-medium text-amber-300 hover:text-amber-200 underline-offset-4 hover:underline">
                    Register
                  </button>
                </p>
              </div>
            </>
          ) : isLogin && isForgotPassword ? (
            <>
              <p className="text-[10px] font-mono uppercase tracking-[0.4em] text-amber-400/80 mb-3">
                Side B · Reset
              </p>
              <h1 className="font-['Playfair_Display'] text-3xl md:text-[36px] text-[#f5f5dc] leading-tight tracking-tight">
                Reset your <span className="italic font-light text-amber-400">password.</span>
              </h1>
              <p className="mt-2 text-sm text-[#f5f5dc]/55">
                Enter your email and we'll send you a reset link.
              </p>

              <div className="mt-8 space-y-4">
                {forgotPasswordSent ? (
                  <div className="rounded-sm border border-amber-400/30 bg-amber-400/[0.04] p-5">
                    <p className="text-[10px] font-mono uppercase tracking-[0.3em] text-amber-400/80 mb-2">Check your inbox</p>
                    <p className="text-sm text-[#f5f5dc]/75 leading-relaxed">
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
                            <FieldLabel>Email address</FieldLabel>
                            <FormControl>
                              <Input type="email" placeholder="you@email.com" className={inputClass} {...field} />
                            </FormControl>
                            <FormMessage className="text-amber-300 text-xs" />
                          </FormItem>
                        )}
                      />
                      {forgotPasswordMutation.isError && (
                        <p className="text-xs text-amber-300">Something went wrong. Please try again.</p>
                      )}
                      <Button
                        type="submit"
                        className={primaryBtn}
                        style={primaryBtnClip}
                        disabled={forgotPasswordMutation.isPending}
                      >
                        {forgotPasswordMutation.isPending ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <>
                            Send reset link
                            <ArrowRight className="h-3.5 w-3.5" />
                          </>
                        )}
                      </Button>
                    </form>
                  </Form>
                )}

                <p className="text-center text-sm text-[#f5f5dc]/55 pt-1">
                  <button onClick={switchToLogin} className="font-medium text-amber-300 hover:text-amber-200 underline-offset-4 hover:underline">
                    Back to sign in
                  </button>
                </p>
              </div>
            </>
          ) : (
            <>
              <p className="text-[10px] font-mono uppercase tracking-[0.4em] text-amber-400/80 mb-3">
                Side B · Get on the record
              </p>
              <h1 className="font-['Playfair_Display'] text-3xl md:text-[36px] text-[#f5f5dc] leading-tight tracking-tight">
                Create an <span className="italic font-light text-amber-400">account.</span>
              </h1>
              <p className="mt-2 text-sm text-[#f5f5dc]/55">Get started with JamJar Pro today.</p>

              <div className="mt-8 space-y-4">
                <GoogleButton
                  label="Sign up with Google"
                  onClick={() => {
                    analytics.track("google_signup_click", { category: "auth" });
                    window.location.href = "/api/auth/google";
                  }}
                />
                <OrDivider label="or with email" />

                <Form {...registerForm}>
                  <form onSubmit={registerForm.handleSubmit(onRegisterSubmit)} className="space-y-3">
                    <div className="grid grid-cols-2 gap-3">
                      <FormField
                        control={registerForm.control}
                        name="username"
                        render={({ field }) => (
                          <FormItem>
                            <FieldLabel>Username</FieldLabel>
                            <FormControl>
                              <Input placeholder="username" className={inputClass} {...field} />
                            </FormControl>
                            <FormMessage className="text-amber-300 text-xs" />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={registerForm.control}
                        name="fullName"
                        render={({ field }) => (
                          <FormItem>
                            <FieldLabel>Full name</FieldLabel>
                            <FormControl>
                              <Input placeholder="Optional" className={inputClass} {...field} />
                            </FormControl>
                            <FormMessage className="text-amber-300 text-xs" />
                          </FormItem>
                        )}
                      />
                    </div>
                    <FormField
                      control={registerForm.control}
                      name="email"
                      render={({ field }) => (
                        <FormItem>
                          <FieldLabel>Email</FieldLabel>
                          <FormControl>
                            <Input type="email" placeholder="you@email.com" className={inputClass} {...field} />
                          </FormControl>
                          <FormMessage className="text-amber-300 text-xs" />
                        </FormItem>
                      )}
                    />
                    <div className="grid grid-cols-2 gap-3">
                      <FormField
                        control={registerForm.control}
                        name="password"
                        render={({ field }) => (
                          <FormItem>
                            <FieldLabel>Password</FieldLabel>
                            <FormControl>
                              <Input type="password" placeholder="min. 8 chars" className={inputClass} {...field} />
                            </FormControl>
                            <FormMessage className="text-amber-300 text-xs" />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={registerForm.control}
                        name="confirmPassword"
                        render={({ field }) => (
                          <FormItem>
                            <FieldLabel>Confirm</FieldLabel>
                            <FormControl>
                              <Input type="password" placeholder="••••••••" className={inputClass} {...field} />
                            </FormControl>
                            <FormMessage className="text-amber-300 text-xs" />
                          </FormItem>
                        )}
                      />
                    </div>
                    <Button
                      type="submit"
                      className={primaryBtn + " mt-2"}
                      style={primaryBtnClip}
                      disabled={registerMutation.isPending}
                    >
                      {registerMutation.isPending ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <>
                          Create account
                          <ArrowRight className="h-3.5 w-3.5" />
                        </>
                      )}
                    </Button>
                  </form>
                </Form>

                <p className="text-center text-sm text-[#f5f5dc]/55 pt-1">
                  Already have an account?{" "}
                  <button onClick={switchToLogin} className="font-medium text-amber-300 hover:text-amber-200 underline-offset-4 hover:underline">
                    Sign in
                  </button>
                </p>
              </div>
            </>
          )}

          <p className="mt-8 text-center text-[10px] font-mono uppercase tracking-[0.25em] text-[#f5f5dc]/30">
            By continuing, you agree to our{" "}
            <a href="/terms" className="hover:text-amber-300 underline underline-offset-4">Terms</a>
            {" "}and{" "}
            <a href="/privacy" className="hover:text-amber-300 underline underline-offset-4">Privacy</a>
          </p>
        </div>
      </motion.div>
    </div>
  );
}
