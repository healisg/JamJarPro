import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { JamJarLogo } from "@/components/ui/jamjar-logo";
import { SuccessNotification } from "@/components/ui/success-notification";
import { analytics } from "@/lib/analytics";
import { 
  Music4,
  CalendarCheck2,
  ReceiptText,
  LineChart,
  TrendingUp,
  Users,
  Mic2,
  Receipt,
  Calendar,
  ArrowRight,
  Menu,
  Clock,
  DollarSign,
  PoundSterling,
  AlertTriangle,
  Car,
  Home,
  Guitar,
  Wifi,
  Building2
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { DemoDashboard } from "@/components/demo-dashboard";
import concertStageImage from "@assets/stock_images/concert_stage_live_m_bf7e4d9c.jpg";


export default function LandingPage() {
  const [, setLocation] = useLocation();
  const [showNotification, setShowNotification] = useState(false);
  const [heroEmail, setHeroEmail] = useState('');
  const [heroRole, setHeroRole] = useState('artist');
  const [heroConsent, setHeroConsent] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');
  
  // Modal form states
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalEmail, setModalEmail] = useState('');
  const [modalRole, setModalRole] = useState('artist');
  const [modalConsent, setModalConsent] = useState(false);
  const [isModalSubmitting, setIsModalSubmitting] = useState(false);
  const [modalError, setModalError] = useState('');
  
  // Dashboard preview modal state
  const [isDashboardPreviewOpen, setIsDashboardPreviewOpen] = useState(false);

  // CTA section inline form states
  const [ctaEmail, setCtaEmail] = useState('');
  const [ctaRole, setCtaRole] = useState('artist');
  const [ctaConsent, setCtaConsent] = useState(false);
  const [isCtaSubmitting, setIsCtaSubmitting] = useState(false);
  const [ctaError, setCtaError] = useState('');
  
  // Performance and accessibility states
  const [splineLoaded, setSplineLoaded] = useState(false);
  const [splineError, setSplineError] = useState(false);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);
  const [isMobile, setIsMobile] = useState(false);

  // Referral code from URL
  const refCode = new URLSearchParams(window.location.search).get('ref') || '';

  const handleGetStarted = () => {
    analytics.trackHeroCTA('get_started');
    setIsModalOpen(true);
  };

  const handleTryDashboard = () => {
    analytics.trackHeroCTA('try_dashboard');
    setIsDashboardPreviewOpen(true);
  };

  const submitWaitlist = async (email: string, role: string, source: string) => {
    const response = await fetch('/api/waitlist', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, role, source, ...(refCode ? { refCode } : {}) }),
    });
    const data = await response.json();
    return { response, data };
  };

  const handleHeroWaitlistSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setError('');
    
    if (!heroConsent) {
      setError('Please agree to the privacy policy to continue');
      setIsSubmitting(false);
      return;
    }
    
    try {
      const { response, data } = await submitWaitlist(heroEmail, heroRole, 'hero_section');

      if (!response.ok) {
        if (response.status === 409) {
          setError(data.message || "You're already on our waitlist!");
          if (data.referralCode) {
            setTimeout(() => setLocation(`/waitlist/confirmed?code=${data.referralCode}`), 1500);
          }
        } else {
          setError(data.error || 'Failed to join waitlist');
        }
        return;
      }

      analytics.trackWaitlistSignup('hero_section', heroRole);
      setHeroEmail('');
      setHeroRole('artist');
      setHeroConsent(false);
      if (data.referralCode) {
        setLocation(`/waitlist/confirmed?code=${data.referralCode}`);
      } else {
        setShowNotification(true);
      }
    } catch (error) {
      console.error('Hero waitlist signup failed:', error);
      setError('Network error. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleModalWaitlistSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsModalSubmitting(true);
    setModalError('');
    
    if (!modalConsent) {
      setModalError('Please agree to the privacy policy to continue');
      setIsModalSubmitting(false);
      return;
    }
    
    try {
      const { response, data } = await submitWaitlist(modalEmail, modalRole, 'nav_button');

      if (!response.ok) {
        if (response.status === 409) {
          setModalError(data.message || "You're already on our waitlist!");
          if (data.referralCode) {
            setTimeout(() => setLocation(`/waitlist/confirmed?code=${data.referralCode}`), 1500);
          }
        } else {
          setModalError(data.error || 'Failed to join waitlist');
        }
        return;
      }

      analytics.trackWaitlistSignup('nav_button', modalRole);
      setModalEmail('');
      setModalRole('artist');
      setModalConsent(false);
      setIsModalOpen(false);
      if (data.referralCode) {
        setLocation(`/waitlist/confirmed?code=${data.referralCode}`);
      } else {
        setShowNotification(true);
      }

      console.log('Modal waitlist signup successful:', data);
    } catch (error) {
      console.error('Modal waitlist signup failed:', error);
      setModalError('Network error. Please try again.');
    } finally {
      setIsModalSubmitting(false);
    }
  };

  const handleWaitlistSubmit = () => {
    setShowNotification(true);
  };

  const handleCtaWaitlistSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsCtaSubmitting(true);
    setCtaError('');

    if (!ctaConsent) {
      setCtaError('Please agree to the privacy policy to continue');
      setIsCtaSubmitting(false);
      return;
    }

    try {
      const { response, data } = await submitWaitlist(ctaEmail, ctaRole, 'cta_section');

      if (!response.ok) {
        if (response.status === 409) {
          setCtaError(data.message || "You're already on our waitlist!");
          if (data.referralCode) {
            setTimeout(() => setLocation(`/waitlist/confirmed?code=${data.referralCode}`), 1500);
          }
        } else {
          setCtaError(data.error || 'Failed to join waitlist');
        }
        return;
      }

      analytics.trackWaitlistSignup('cta_section', ctaRole);
      setCtaEmail('');
      setCtaRole('artist');
      setCtaConsent(false);
      if (data.referralCode) {
        setLocation(`/waitlist/confirmed?code=${data.referralCode}`);
      } else {
        handleWaitlistSubmit();
      }
    } catch (err) {
      setCtaError('Network error. Please try again.');
    } finally {
      setIsCtaSubmitting(false);
    }
  };

  const handleCloseNotification = () => {
    setShowNotification(false);
    setError('');
  };

  const handleModalClose = () => {
    setIsModalOpen(false);
    setModalError('');
    setModalEmail('');
    setModalRole('artist');
    setModalConsent(false);
  };

  const handleDashboardPreviewClose = () => {
    setIsDashboardPreviewOpen(false);
  };

  // Performance and accessibility detection + Analytics
  useEffect(() => {
    // Track page view
    analytics.pageView('landing_page', 'JamJar Pro - Gig Management for Musicians');

    // Check for reduced motion preference
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    setPrefersReducedMotion(mediaQuery.matches);

    // Check if mobile device
    const checkMobile = () => {
      setIsMobile(window.innerWidth <= 768 || /Android|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent));
    };
    
    checkMobile();
    window.addEventListener('resize', checkMobile);

    // Listen for reduced motion changes
    const handleMotionChange = (e: MediaQueryListEvent) => setPrefersReducedMotion(e.matches);
    mediaQuery.addEventListener('change', handleMotionChange);

    // Scroll depth tracking
    let maxScrollDepth = 0;
    const trackScrollDepth = () => {
      const scrollTop = window.pageYOffset;
      const docHeight = document.body.scrollHeight;
      const winHeight = window.innerHeight;
      const scrollPercent = Math.round((scrollTop / (docHeight - winHeight)) * 100);
      
      if (scrollPercent > maxScrollDepth) {
        maxScrollDepth = scrollPercent;
        
        // Track at key milestones
        if (scrollPercent >= 25 && maxScrollDepth < 25) {
          analytics.trackScrollDepth(25, 'landing_page');
        } else if (scrollPercent >= 50 && maxScrollDepth < 50) {
          analytics.trackScrollDepth(50, 'landing_page');
        } else if (scrollPercent >= 75 && maxScrollDepth < 75) {
          analytics.trackScrollDepth(75, 'landing_page');
        } else if (scrollPercent >= 90 && maxScrollDepth < 90) {
          analytics.trackScrollDepth(90, 'landing_page');
        }
      }
    };

    window.addEventListener('scroll', trackScrollDepth, { passive: true });

    // Time on page tracking
    const startTime = Date.now();
    
    const handleBeforeUnload = () => {
      const timeOnPage = Date.now() - startTime;
      analytics.trackTimeOnPage(timeOnPage, 'landing_page');
    };

    window.addEventListener('beforeunload', handleBeforeUnload);

    return () => {
      window.removeEventListener('resize', checkMobile);
      mediaQuery.removeEventListener('change', handleMotionChange);
      window.removeEventListener('scroll', trackScrollDepth);
      window.removeEventListener('beforeunload', handleBeforeUnload);
      
      // Track session duration on unmount
      const sessionDuration = Date.now() - startTime;
      analytics.trackSessionDuration(sessionDuration);
    };
  }, []);

  // Handle Spline iframe load events
  const handleSplineLoad = () => {
    setSplineLoaded(true);
    setSplineError(false);
  };

  const handleSplineError = () => {
    setSplineError(true);
    setSplineLoaded(false);
  };



  // Determine if we should show 3D background
  const should3DLoad = !prefersReducedMotion && !isMobile && !splineError;

  return (
    <>
      {/* Optimized Background System */}
      <div className="fixed top-0 left-0 w-full h-full" style={{ zIndex: -1000 }}>
        {/* Fallback gradient background - always present */}
        <div 
          className="absolute inset-0 bg-[#0a0a0f]"
          style={{
            opacity: splineLoaded && should3DLoad ? 0.3 : 1,
            transition: 'opacity 1s ease-in-out'
          }}
        />
        
        {/* Loading indicator */}
        {should3DLoad && !splineLoaded && !splineError && (
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="text-center">
              <div className="w-8 h-8 border-2 border-zinc-700 border-t-amber-500 rounded-full animate-spin mx-auto mb-2"></div>
              <p className="text-sm text-amber-400 font-medium">Loading 3D background...</p>
            </div>
          </div>
        )}
        
        {/* 3D Spline background - conditionally loaded */}
        {should3DLoad && (
          <iframe 
            src="https://my.spline.design/glasswave-6HLEnvJfCRsq1aKT2xqlgme7" 
            frameBorder="0" 
            width="100%" 
            height="100%" 
            style={{ 
              border: 'none', 
              pointerEvents: 'none',
              position: 'absolute',
              top: 0,
              left: 0,
              width: '100%',
              height: '100%',
              opacity: splineLoaded ? 1 : 0,
              transition: 'opacity 1s ease-in-out'
            }}
            title="3D Glass Wave Background"
            onLoad={handleSplineLoad}
            onError={handleSplineError}
            loading="lazy"
          />
        )}
        
        {/* Error state message (only in dev/for debugging) */}
        {splineError && process.env.NODE_ENV === 'development' && (
          <div className="absolute bottom-4 left-4 bg-red-100 text-red-700 px-3 py-2 rounded text-xs">
            3D background failed to load
          </div>
        )}
      </div>
      <div className="antialiased bg-[#0a0a0f] text-white min-h-screen relative" style={{ fontFamily: 'Inter, ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, Helvetica, Arial, Apple Color Emoji, Segoe UI Emoji' }}>
        {/* Background effects */}
        <div aria-hidden="true" className="pointer-events-none fixed inset-0" style={{ zIndex: -999 }}>
          <div className="absolute -top-24 -left-24 h-[420px] w-[420px] rounded-full bg-amber-400/8 blur-3xl"></div>
          <div className="absolute -bottom-24 -right-24 h-[480px] w-[480px] rounded-full bg-violet-500/8 blur-3xl"></div>
        </div>

      {/* Hero */}
      <section className="relative w-full min-h-[90vh] flex flex-col overflow-hidden">
        {/* Concert full-bleed background */}
        <div
          className="absolute inset-0 bg-cover bg-center bg-no-repeat"
          style={{ backgroundImage: `url(${concertStageImage})` }}
        />
        {/* Dark overlay — ~35% so photo breathes */}
        <div className="absolute inset-0" style={{ background: 'rgba(0,0,0,0.35)' }} />
        {/* Bottom gradient fade into dark section */}
        <div className="absolute bottom-0 inset-x-0 h-[15%] bg-gradient-to-b from-transparent to-[#0f0f1f] pointer-events-none" />

        {/* Frosted glass content panel */}
        <div className="relative z-10 flex flex-col flex-1 w-full px-4 py-8 sm:py-10 md:py-12 max-w-4xl mx-auto">
          <div className="w-full rounded-2xl backdrop-blur-md bg-black/25 border border-white/15 px-6 sm:px-10 md:px-14 pt-8 pb-14">
            {/* Nav */}
            <header className="flex gap-4 w-full mb-16 items-center justify-between">
              <div className="flex items-center">
                <img src="/jamjarpro-logo.png" alt="JamJar Pro" className="h-10 w-auto brightness-0 invert" />
              </div>
              <nav className="hidden md:flex items-center gap-7 text-sm text-white/70">
                <a href="#painpoints" className="hover:text-white transition-colors">Why JamJar</a>
                <a href="#preview" className="hover:text-white transition-colors">Preview</a>
                <a href="#features" className="hover:text-white transition-colors">Features</a>
              </nav>
              <div className="flex items-center gap-3">
                <button className="md:hidden text-white" aria-label="Menu">
                  <Menu className="h-5 w-5" />
                </button>
                <Button
                  onClick={handleGetStarted}
                  className="bg-white text-black hover:bg-white/90 rounded-full px-5 py-2 text-sm font-medium h-auto"
                >
                  Join Waitlist
                </Button>
              </div>
            </header>

            {/* Hero content */}
            <div className="text-center max-w-3xl mx-auto">
              <h1 className="text-5xl sm:text-6xl md:text-7xl font-bold text-white leading-[1.05] tracking-tight transition-transform duration-300 hover:translate-y-[-3px] cursor-pointer">
                Most freelance musicians are leaving money on the table.<br />
                <span className="text-amber-300">Don't be one of them.</span>
              </h1>
              <p className="mt-6 text-base sm:text-lg text-white/65 max-w-xl mx-auto leading-relaxed">
                JamJar Pro tracks your gigs, invoices, and expenses — and makes sure every deduction you're entitled to is claimed when tax season comes around.
              </p>

              {/* Incentives */}
              <div className="flex flex-wrap justify-center gap-3 mt-5">
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/10 border border-white/20 text-white/80 text-xs font-medium backdrop-blur-sm">
                  🎁 Free Tax Deduction Checklist on signup
                </span>
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/10 border border-white/20 text-white/80 text-xs font-medium backdrop-blur-sm">
                  🎸 Refer 3 musicians → 6 months Pro free
                </span>
              </div>

              {/* Email form */}
              <form onSubmit={handleHeroWaitlistSubmit} className="flex flex-col gap-2 max-w-md mx-auto mt-6 w-full px-4 sm:flex-row sm:max-w-2xl">
                <input
                  type="email"
                  placeholder="you@email.com"
                  value={heroEmail}
                  onChange={(e) => setHeroEmail(e.target.value)}
                  className="flex-1 px-5 py-3 rounded-full bg-white/10 border border-white/25 text-white placeholder:text-white/40 text-sm focus:outline-none focus:ring-1 focus:ring-white/40 backdrop-blur-sm"
                  required
                  disabled={isSubmitting}
                />
                <Button
                  type="submit"
                  data-testid="demo-join-waitlist-cta"
                  disabled={isSubmitting || !heroConsent}
                  className="bg-zinc-700/80 hover:bg-zinc-600/80 text-white rounded-full px-5 py-3 text-sm font-medium h-auto border border-white/10 backdrop-blur-sm disabled:opacity-40 whitespace-normal sm:whitespace-nowrap"
                >
                  {isSubmitting ? 'Joining...' : 'Stop leaving money on the table →'}
                </Button>
              </form>

              {/* Privacy consent */}
              <div className="flex items-start gap-2.5 max-w-xs mx-auto mt-4 text-left">
                <input
                  type="checkbox"
                  id="hero-consent"
                  checked={heroConsent}
                  onChange={(e) => setHeroConsent(e.target.checked)}
                  className="mt-0.5 h-3.5 w-3.5 rounded border-white/30 accent-white"
                  disabled={isSubmitting}
                />
                <label htmlFor="hero-consent" className="text-xs text-white/50 leading-relaxed">
                  I agree to the <a href="/privacy" target="_blank" rel="noopener noreferrer" className="text-white/70 underline hover:text-white">Privacy Policy</a> and consent to receiving JamJar Pro updates.
                </label>
              </div>
              {error && <p className="text-xs text-red-400 mt-2">{error}</p>}
              <p className="text-xs text-white/35 mt-3">No spam, unsubscribe anytime</p>
            </div>
          </div>
        </div>
      </section>

      {/* Tax Stat Callout — promoted above the fold */}
      <section className="bg-[#0f0f1f] py-10 px-4">
        <div className="max-w-4xl mx-auto">
          {/* Bold stat banner */}
          <div className="rounded-2xl bg-amber-500/10 border border-amber-500/25 flex flex-col md:flex-row items-center gap-6 px-8 py-7">
            <div className="flex-shrink-0 flex items-center justify-center w-16 h-16 rounded-full bg-amber-500/15 border border-amber-500/30">
              <TrendingUp className="h-8 w-8 text-amber-400" />
            </div>
            <div className="text-center md:text-left flex-1">
              <p className="text-4xl font-extrabold text-white leading-none">
                1 in 2 musicians <span className="text-amber-400">overpays taxes</span> every year.
              </p>
              <p className="mt-2 text-zinc-300 text-base">
                Not through bad luck — through missed deductions. Most are simple to claim if you know what to look for.
              </p>
              <p className="text-xs text-zinc-500 mt-1">Source: Pirate.com, 2024</p>
            </div>
          </div>

          {/* Deduction breakdown */}
          <div className="mt-8">
            <p className="text-center text-sm font-semibold uppercase tracking-widest text-zinc-500 mb-5">Commonly missed deductions musicians leave on the table</p>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
              <div className="flex items-start gap-3 bg-zinc-900/80 border border-zinc-800 rounded-xl p-4">
                <div className="flex-shrink-0 w-9 h-9 rounded-lg bg-blue-500/15 flex items-center justify-center">
                  <Car className="h-4 w-4 text-blue-400" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-white">Mileage</p>
                  <p className="text-xs text-zinc-400">Travel to gigs, rehearsals & studios</p>
                </div>
              </div>
              <div className="flex items-start gap-3 bg-zinc-900/80 border border-zinc-800 rounded-xl p-4">
                <div className="flex-shrink-0 w-9 h-9 rounded-lg bg-violet-500/15 flex items-center justify-center">
                  <Home className="h-4 w-4 text-violet-400" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-white">Home studio</p>
                  <p className="text-xs text-zinc-400">Use-of-home allowance for practice space</p>
                </div>
              </div>
              <div className="flex items-start gap-3 bg-zinc-900/80 border border-zinc-800 rounded-xl p-4">
                <div className="flex-shrink-0 w-9 h-9 rounded-lg bg-pink-500/15 flex items-center justify-center">
                  <Guitar className="h-4 w-4 text-pink-400" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-white">Instruments</p>
                  <p className="text-xs text-zinc-400">Purchase, repair & depreciation</p>
                </div>
              </div>
              <div className="flex items-start gap-3 bg-zinc-900/80 border border-zinc-800 rounded-xl p-4">
                <div className="flex-shrink-0 w-9 h-9 rounded-lg bg-emerald-500/15 flex items-center justify-center">
                  <Wifi className="h-4 w-4 text-emerald-400" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-white">Broadband</p>
                  <p className="text-xs text-zinc-400">Business portion of your internet bill</p>
                </div>
              </div>
              <div className="flex items-start gap-3 bg-zinc-900/80 border border-zinc-800 rounded-xl p-4">
                <div className="flex-shrink-0 w-9 h-9 rounded-lg bg-amber-500/15 flex items-center justify-center">
                  <Users className="h-4 w-4 text-amber-400" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-white">Union & membership fees</p>
                  <p className="text-xs text-zinc-400">AFM, MU, and other professional bodies</p>
                </div>
              </div>
              <div className="flex items-start gap-3 bg-zinc-900/80 border border-zinc-800 rounded-xl p-4">
                <div className="flex-shrink-0 w-9 h-9 rounded-lg bg-orange-500/15 flex items-center justify-center">
                  <Building2 className="h-4 w-4 text-orange-400" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-white">Practice space</p>
                  <p className="text-xs text-zinc-400">Studio hire and rehearsal rooms</p>
                </div>
              </div>
            </div>
            <p className="text-center text-sm text-zinc-500 mt-6">
              JamJar Pro tracks all of these automatically — so nothing gets missed when tax season rolls around.
            </p>
          </div>
        </div>
      </section>

      {/* Pain Points Section */}
      <section id="painpoints" className="py-20 bg-[#0f0f1f] pt-[60px] pb-[60px]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-12 md:gap-16 items-center">
            {/* Left: Copy Column */}
            <div className="min-w-0">
              <span className="inline-block text-xs font-semibold tracking-widest uppercase text-amber-400 mb-4">
                The Problem
              </span>
              <h2 className="text-3xl md:text-4xl font-bold text-white mb-5 leading-tight">
                Musicians shouldn't need an accountant to get paid.
              </h2>
              <p className="text-lg text-zinc-300 mb-8">
                You're brilliant at your craft — but keeping track of gig money, invoices, and tax is a full-time job you never signed up for.
              </p>
              <div className="flex flex-wrap gap-3">
                <span className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-zinc-800 border border-zinc-700 text-zinc-300 text-sm font-medium">
                  <Receipt className="h-4 w-4" />
                  Receipts everywhere
                </span>
                <span className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-amber-500/15 border border-amber-500/25 text-amber-300 text-sm font-medium">
                  <Clock className="h-4 w-4" />
                  Late payments
                </span>
                <span className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-red-500/15 border border-red-500/25 text-red-300 text-sm font-medium">
                  <AlertTriangle className="h-4 w-4" />
                  Tax panic
                </span>
              </div>
            </div>

            {/* Right: Dark Visual Card */}
            <div className="min-w-0">
              <div
                className="w-full max-w-sm md:max-w-none mx-auto rounded-3xl p-8 flex flex-col gap-4 border border-zinc-800"
                style={{ background: "linear-gradient(135deg, #1a1028 0%, #1e1230 50%, #1a1820 100%)" }}
              >
                {/* Floating card 1 */}
                <div className="bg-zinc-900 border border-zinc-800 rounded-2xl px-5 py-4 flex items-center gap-4 shadow-sm">
                  <div className="flex-shrink-0 w-10 h-10 rounded-xl bg-red-500/15 flex items-center justify-center">
                    <Receipt className="h-5 w-5 text-red-400" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-white">Receipt from last gig</p>
                    <p className="text-xs text-zinc-500">Untracked · £45.00</p>
                  </div>
                </div>

                {/* Floating card 2 */}
                <div className="bg-zinc-900 border border-zinc-800 rounded-2xl px-5 py-4 flex items-center gap-4 shadow-sm">
                  <div className="flex-shrink-0 w-10 h-10 rounded-xl bg-amber-500/15 flex items-center justify-center">
                    <Clock className="h-5 w-5 text-amber-400" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-white">Invoice overdue — 23 days</p>
                    <p className="text-xs text-zinc-500">The Jazz Lounge · £200.00</p>
                  </div>
                </div>

                {/* Floating card 3 */}
                <div className="bg-zinc-900 border border-zinc-800 rounded-2xl px-5 py-4 flex items-center gap-4 shadow-sm">
                  <div className="flex-shrink-0 w-10 h-10 rounded-xl bg-blue-500/15 flex items-center justify-center">
                    <DollarSign className="h-5 w-5 text-blue-400" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-white">What did I earn in March?</p>
                    <p className="text-xs text-zinc-500">No idea · Check your notes?</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="py-20 bg-[#0a0a0f]">
        <div className="container mx-auto px-4">

          {/* Stat Cards Row */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-16">
            {/* Stat 1 */}
            <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-8">
              <div className="flex items-start gap-4 mb-3">
                <div className="bg-violet-500/15 p-2 rounded-lg flex-shrink-0">
                  <DollarSign className="h-5 w-5 text-violet-400" />
                </div>
                <span className="text-5xl font-extrabold text-white">75%</span>
              </div>
              <p className="text-zinc-200 font-medium mb-1">of self-employed musicians don't use accounting software</p>
              <p className="text-zinc-500 text-sm">Pirate.com, 2024</p>
            </div>

            {/* Stat 2 */}
            <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-8">
              <div className="flex items-start gap-4 mb-3">
                <div className="bg-violet-500/15 p-2 rounded-lg flex-shrink-0">
                  <PoundSterling className="h-5 w-5 text-violet-400" />
                </div>
                <span className="text-5xl font-extrabold text-white">50%</span>
              </div>
              <p className="text-zinc-200 font-medium mb-1">of music artists overpay tax due to unclaimed deductions</p>
              <p className="text-zinc-500 text-sm">Pirate.com, 2024</p>
            </div>

            {/* Stat 3 */}
            <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-8">
              <div className="flex items-start gap-4 mb-3">
                <div className="bg-orange-500/15 p-2 rounded-lg flex-shrink-0">
                  <Clock className="h-5 w-5 text-orange-400" />
                </div>
                <span className="text-5xl font-extrabold text-white">48%</span>
              </div>
              <p className="text-zinc-200 font-medium mb-1">of musicians say expenses are their biggest tax return hurdle</p>
              <p className="text-zinc-500 text-sm">Encore Musicians, 2024</p>
            </div>
          </div>

          {/* Two-column "The Fix" block */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-12 items-center">
            {/* Left: Mock financial summary card */}
            <div className="rounded-3xl p-8 border border-zinc-800" style={{ background: "linear-gradient(135deg, #0d1a16 0%, #0f1a1f 60%, #0a0a0f 100%)" }}>
              <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6 shadow-sm max-w-sm mx-auto">
                <div className="flex items-center justify-between mb-5">
                  <span className="font-semibold text-white">This month</span>
                  <span className="text-emerald-400 text-sm font-medium">+12% vs last month</span>
                </div>

                {/* Gig income row */}
                <div className="mb-4">
                  <div className="flex justify-between mb-1">
                    <span className="text-zinc-400 text-sm">Gig income</span>
                    <span className="font-semibold text-white text-sm">£2,340</span>
                  </div>
                  <div className="h-2 bg-zinc-800 rounded-full overflow-hidden">
                    <div className="h-full bg-violet-500 rounded-full" style={{ width: "78%" }} />
                  </div>
                </div>

                {/* Expenses tracked row */}
                <div className="mb-4">
                  <div className="flex justify-between mb-1">
                    <span className="text-zinc-400 text-sm">Expenses tracked</span>
                    <span className="font-semibold text-white text-sm">£680</span>
                  </div>
                  <div className="h-2 bg-zinc-800 rounded-full overflow-hidden">
                    <div className="h-full bg-emerald-500 rounded-full" style={{ width: "45%" }} />
                  </div>
                </div>

                {/* Tax set aside row */}
                <div>
                  <div className="flex justify-between mb-1">
                    <span className="text-zinc-400 text-sm">Tax set aside</span>
                    <span className="font-semibold text-white text-sm">£468</span>
                  </div>
                  <div className="h-2 bg-zinc-800 rounded-full overflow-hidden">
                    <div className="h-full bg-blue-400 rounded-full" style={{ width: "32%" }} />
                  </div>
                </div>
              </div>
            </div>

            {/* Right: Headline + CTA */}
            <div>
              <p className="text-amber-400 text-sm font-semibold uppercase tracking-wider mb-3">THE FIX</p>
              <h2 className="text-4xl md:text-5xl font-extrabold text-white leading-tight mb-5">
                One app. Total clarity. Zero stress.
              </h2>
              <p className="text-zinc-300 text-lg mb-8">
                JamJar tracks your gigs, invoices, receipts, and tax — automatically. So you always know what you've earned, what you're owed, and what to set aside.
              </p>
              <Button
                onClick={() => setIsModalOpen(true)}
                className="inline-flex items-center gap-2 bg-amber-500 text-black px-7 py-3 rounded-full font-semibold hover:bg-amber-400 transition-colors"
              >
                Get early access and stop overpaying <ArrowRight className="h-4 w-4" />
              </Button>
            </div>
          </div>

        </div>
      </section>

      {/* Preview Panel */}
      <section id="preview" className="w-full bg-black py-16 px-4 sm:px-6">
        <div className="max-w-6xl mx-auto">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-16 items-center">
            {/* Left: Copy column */}
            <div className="flex flex-col gap-6">
              <span className="text-xs font-semibold tracking-widest uppercase text-violet-400">See it in action</span>
              <h2 className="text-4xl sm:text-5xl lg:text-6xl font-medium text-white leading-tight tracking-tight">Finance built for the road.</h2>
              <p className="text-zinc-400 text-base leading-relaxed">
                Income, expenses, and profit update as you log gigs and receipts. Quick actions, offline-friendly, and built for life on tour.
              </p>
              <div>
                <button
                  onClick={handleTryDashboard}
                  data-testid="preview-live-demo-button"
                  className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full border border-zinc-600 text-zinc-200 text-sm font-normal hover:border-zinc-400 hover:text-white transition-colors"
                >
                  Try the live demo <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Right: Dashboard preview card */}
            <div className="relative overflow-hidden bg-zinc-900 border border-zinc-800 rounded-2xl">
              <div className="flex items-center justify-between px-4 pt-4 pb-3">
                <div className="flex items-center gap-2">
                  <span className="inline-flex h-6 px-2 items-center rounded-md bg-green-900/60 text-[11px] text-green-300 font-normal border border-green-800">DEMO</span>
                  <span className="text-white text-sm font-medium tracking-tight">Dashboard Preview</span>
                </div>
                <div className="inline-flex items-center gap-1.5 text-[11px] text-zinc-400">
                  <Calendar className="h-3.5 w-3.5" />
                  Sample Data
                </div>
              </div>

              <div className="relative overflow-hidden">
                <img
                  src="/demo-dashboard-glimpse.png"
                  alt="JamJar Pro Dashboard - Quick overview of gigs, income, and expenses"
                  className="w-full h-auto"
                  loading="lazy"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-zinc-900/40 to-transparent pointer-events-none"></div>
              </div>

              <div className="px-4 pb-4 pt-3">
                <button
                  onClick={handleTryDashboard}
                  data-testid="card-live-demo-button"
                  className="w-full inline-flex items-center justify-center gap-2 rounded-lg text-sm font-medium px-4 py-3 bg-zinc-800 text-zinc-100 hover:bg-zinc-700 transition-colors"
                >
                  <ArrowRight className="w-4 h-4" />
                  Live demo
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works Section */}
      <section className="w-full bg-[#0f0f1f] py-20 px-4 sm:px-6">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-12">
            <span className="text-xs font-semibold tracking-widest uppercase text-amber-400">How It Works</span>
            <h2 className="mt-3 text-3xl sm:text-4xl font-bold text-white leading-tight">Built around how you actually work.</h2>
            <p className="mt-4 text-zinc-400 text-base max-w-xl mx-auto">Four tools that replace the spreadsheet, the shoebox, and the midnight panic.</p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            {/* Card 1: Gig Pipeline */}
            <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6 flex flex-col gap-4">
              <div className="inline-flex items-center justify-center w-11 h-11 rounded-xl bg-violet-500/15 text-violet-400">
                <Calendar className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-lg font-semibold text-white">Gig Pipeline</h3>
                <p className="mt-1 text-zinc-400 text-sm">Never double-book again</p>
              </div>
              <div className="flex flex-wrap gap-2">
                <span className="px-3 py-1 rounded-full bg-violet-500/10 border border-violet-500/20 text-violet-300 text-xs font-medium">Calendar sync</span>
                <span className="px-3 py-1 rounded-full bg-violet-500/10 border border-violet-500/20 text-violet-300 text-xs font-medium">Venue history</span>
                <span className="px-3 py-1 rounded-full bg-violet-500/10 border border-violet-500/20 text-violet-300 text-xs font-medium">Set lists</span>
              </div>
            </div>
            {/* Card 2: Expense Tracking */}
            <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6 flex flex-col gap-4">
              <div className="inline-flex items-center justify-center w-11 h-11 rounded-xl bg-pink-500/15 text-pink-400">
                <Receipt className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-lg font-semibold text-white">Expense Tracking</h3>
                <p className="mt-1 text-zinc-400 text-sm">Snap it, sort it, claim it</p>
              </div>
              <div className="flex flex-wrap gap-2">
                <span className="px-3 py-1 rounded-full bg-pink-500/10 border border-pink-500/20 text-pink-300 text-xs font-medium">OCR scanning</span>
                <span className="px-3 py-1 rounded-full bg-pink-500/10 border border-pink-500/20 text-pink-300 text-xs font-medium">Auto-categorise</span>
                <span className="px-3 py-1 rounded-full bg-pink-500/10 border border-pink-500/20 text-pink-300 text-xs font-medium">Tax-ready</span>
              </div>
            </div>
            {/* Card 3: Financial Insights */}
            <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6 flex flex-col gap-4">
              <div className="inline-flex items-center justify-center w-11 h-11 rounded-xl bg-blue-500/15 text-blue-400">
                <TrendingUp className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-lg font-semibold text-white">Financial Insights</h3>
                <p className="mt-1 text-zinc-400 text-sm">Know your numbers</p>
              </div>
              <div className="flex flex-wrap gap-2">
                <span className="px-3 py-1 rounded-full bg-blue-500/10 border border-blue-500/20 text-blue-300 text-xs font-medium">Live dashboard</span>
                <span className="px-3 py-1 rounded-full bg-blue-500/10 border border-blue-500/20 text-blue-300 text-xs font-medium">Tax estimates</span>
                <span className="px-3 py-1 rounded-full bg-blue-500/10 border border-blue-500/20 text-blue-300 text-xs font-medium">Trends</span>
              </div>
            </div>
            {/* Card 4: Team & Band */}
            <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6 flex flex-col gap-4">
              <div className="inline-flex items-center justify-center w-11 h-11 rounded-xl bg-amber-500/15 text-amber-400">
                <Users className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-lg font-semibold text-white">Team &amp; Band</h3>
                <p className="mt-1 text-zinc-400 text-sm">Everyone on the same page</p>
              </div>
              <div className="flex flex-wrap gap-2">
                <span className="px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/20 text-amber-300 text-xs font-medium">Shared access</span>
                <span className="px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/20 text-amber-300 text-xs font-medium">Payment splits</span>
                <span className="px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/20 text-amber-300 text-xs font-medium">Roles</span>
              </div>
            </div>

            {/* UK Bonus — full width */}
            <div className="sm:col-span-2 bg-blue-500/8 border border-blue-500/20 rounded-2xl p-6 flex flex-col sm:flex-row gap-5 items-start">
              <div className="flex-shrink-0 flex items-center justify-center w-12 h-12 rounded-xl bg-blue-500/15 text-2xl">
                🇬🇧
              </div>
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-1">
                  <h3 className="text-lg font-semibold text-white">HMRC-ready for UK musicians</h3>
                  <span className="px-2 py-0.5 rounded-full bg-blue-500/15 border border-blue-500/25 text-blue-300 text-xs font-semibold">UK bonus</span>
                </div>
                <p className="text-zinc-400 text-sm mb-3">
                  Based in the UK? JamJar also handles self-assessment prep, HMRC mileage rates, UK tax year tracking, and more — all built in, no extra setup.
                </p>
                <div className="flex flex-wrap gap-2">
                  <span className="px-3 py-1 rounded-full bg-blue-500/10 border border-blue-500/20 text-blue-300 text-xs font-medium">Self-assessment</span>
                  <span className="px-3 py-1 rounded-full bg-blue-500/10 border border-blue-500/20 text-blue-300 text-xs font-medium">45p/mile HMRC rate</span>
                  <span className="px-3 py-1 rounded-full bg-blue-500/10 border border-blue-500/20 text-blue-300 text-xs font-medium">UK tax year</span>
                  <span className="px-3 py-1 rounded-full bg-blue-500/10 border border-blue-500/20 text-blue-300 text-xs font-medium">Income tax estimates</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-24 bg-[#0a0a0f] text-white">
        <div className="container mx-auto px-4 text-center max-w-3xl">
          <p className="text-xs font-semibold tracking-[0.25em] uppercase text-violet-400 mb-4">Early Access</p>
          <h2 className="text-3xl md:text-5xl font-bold mb-5 leading-tight">
            Stop leaving money on the table every tax year.
          </h2>
          <p className="text-base md:text-lg text-gray-400 mb-10 max-w-xl mx-auto">
            Get early access and make sure you're claiming every deduction you're owed — mileage, instruments, home studio, and more.
          </p>
          {/* Incentive callouts */}
          <div className="flex flex-wrap justify-center gap-3 mb-8">
            <span className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-violet-700/50 bg-violet-900/30 text-violet-300 text-sm font-medium">
              🎁 Free Musician's Tax Deduction Checklist PDF — yours instantly on signup
            </span>
            <span className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-violet-700/50 bg-violet-900/30 text-violet-300 text-sm font-medium">
              🎸 Refer 3 musicians → 6 months of Pro free
            </span>
          </div>
          <form onSubmit={handleCtaWaitlistSubmit} noValidate>
            <div className="flex flex-col sm:flex-row gap-3 justify-center mb-4">
              <input
                type="email"
                required
                placeholder="you@artistmail.com"
                value={ctaEmail}
                onChange={(e) => setCtaEmail(e.target.value)}
                className="flex-1 min-w-0 max-w-xs rounded-lg bg-[#1a1a2e] border border-gray-700 text-white placeholder-gray-500 px-4 py-3 text-sm focus:outline-none focus:border-violet-500"
              />
              <select
                value={ctaRole}
                onChange={(e) => setCtaRole(e.target.value)}
                className="rounded-lg bg-[#1a1a2e] border border-gray-700 text-white px-4 py-3 text-sm focus:outline-none focus:border-violet-500"
              >
                <option value="artist">Artist</option>
                <option value="manager">Manager</option>
                <option value="venue">Venue</option>
                <option value="agent">Agent</option>
                <option value="other">Other</option>
              </select>
              <button
                type="submit"
                disabled={isCtaSubmitting}
                className="rounded-lg bg-violet-600 hover:bg-violet-700 disabled:opacity-60 text-white font-semibold px-6 py-3 text-sm whitespace-nowrap transition-colors"
              >
                {isCtaSubmitting ? 'Joining...' : 'Get early access →'}
              </button>
            </div>
            <div className="flex items-start justify-center gap-2 mb-3">
              <input
                type="checkbox"
                id="cta-consent"
                checked={ctaConsent}
                onChange={(e) => setCtaConsent(e.target.checked)}
                className="mt-0.5 accent-violet-500 cursor-pointer"
              />
              <label htmlFor="cta-consent" className="text-xs text-gray-400 text-left cursor-pointer">
                I agree to the{' '}
                <a href="/privacy" className="underline hover:text-gray-200">privacy policy</a>
                {' '}and consent to receiving product updates.
              </label>
            </div>
            {ctaError && (
              <p className="text-red-400 text-xs mb-2">{ctaError}</p>
            )}
            <p className="text-xs text-zinc-500">Early access rolling out soon • No spam, unsubscribe anytime</p>
          </form>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-[#0a0a0f] text-white py-8 border-t border-white/5">
        <div className="max-w-7xl mx-auto px-6 flex items-center justify-between">
          <div className="flex items-center gap-6">
            <span className="text-base font-semibold">JamJar Pro</span>
            <div className="h-4 w-px bg-white/20"></div>
            <span className="text-sm text-gray-400">Built for musicians, by musicians.</span>
          </div>
          <div className="flex items-center gap-8">
            <a href="/privacy" className="text-sm text-gray-400 hover:text-white transition-colors">Privacy</a>
            <span className="text-sm text-gray-400">© 2026 JamJar Pro</span>
          </div>
        </div>
      </footer>
      
      <SuccessNotification
        isVisible={showNotification}
        onClose={handleCloseNotification}
        title="Welcome to JamJar Pro!"
        message="Thanks for joining our waitlist! We'll notify you as soon as early access is available. Get ready to take control of your music career."
      />

      {/* Join Waitlist Modal */}
      <Dialog open={isModalOpen} onOpenChange={handleModalClose}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Join the Waitlist</DialogTitle>
          </DialogHeader>
          
          {/* Incentives */}
          <div className="space-y-2 pb-1">
            <div className="flex items-start gap-2.5 p-3 rounded-lg bg-green-50 border border-green-100">
              <span className="text-base flex-shrink-0">🎁</span>
              <div>
                <p className="text-xs font-semibold text-green-800">Free on signup</p>
                <p className="text-xs text-green-700">Musician's Tax Deduction Checklist PDF — sent to your inbox instantly</p>
              </div>
            </div>
            <div className="flex items-start gap-2.5 p-3 rounded-lg bg-violet-50 border border-violet-100">
              <span className="text-base flex-shrink-0">🎸</span>
              <div>
                <p className="text-xs font-semibold text-violet-800">Refer 3 musicians</p>
                <p className="text-xs text-violet-700">Get 6 months of JamJar Pro free when 3 friends sign up using your link</p>
              </div>
            </div>
          </div>

          <form onSubmit={handleModalWaitlistSubmit} className="space-y-4">
            <div>
              <Input
                type="email"
                placeholder="you@email.com"
                value={modalEmail}
                onChange={(e) => setModalEmail(e.target.value)}
                className="w-full"
                required
                disabled={isModalSubmitting}
              />
            </div>
            
            <div>
              <Select value={modalRole} onValueChange={setModalRole} disabled={isModalSubmitting}>
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="artist">Artist</SelectItem>
                  <SelectItem value="band">Band</SelectItem>
                  <SelectItem value="manager">Manager</SelectItem>
                  <SelectItem value="producer">Producer</SelectItem>
                  <SelectItem value="other">Other</SelectItem>
                </SelectContent>
              </Select>
            </div>
            
            <div className="flex items-start gap-3">
              <input
                type="checkbox"
                id="modal-consent"
                checked={modalConsent}
                onChange={(e) => setModalConsent(e.target.checked)}
                className="mt-1 h-4 w-4 text-neutral-900 focus:ring-neutral-900 border-neutral-300 rounded"
                disabled={isModalSubmitting}
              />
              <label htmlFor="modal-consent" className="text-xs text-neutral-500 leading-relaxed">
                I agree to the <a href="/privacy" target="_blank" rel="noopener noreferrer" className="text-neutral-700 underline hover:text-neutral-900">Privacy Policy</a> and consent to my email being stored and used to notify me about JamJar Pro updates and early access.
              </label>
            </div>
            
            {modalError && (
              <p className="text-xs text-red-500">{modalError}</p>
            )}
            
            <Button
              type="submit"
              disabled={isModalSubmitting || !modalConsent}
              className="w-full"
            >
              {isModalSubmitting ? 'Joining...' : 'Join the waitlist'}
            </Button>
            
            {!modalError && (
              <p className="text-xs text-neutral-500 text-center">
                Early access rolling out soon • No spam, unsubscribe anytime
              </p>
            )}
          </form>
        </DialogContent>
      </Dialog>

      {/* Dashboard Preview Modal */}
      <Dialog open={isDashboardPreviewOpen} onOpenChange={handleDashboardPreviewClose}>
        <DialogContent className="max-w-[95vw] max-h-[95vh] overflow-y-auto p-0 [&>button]:hidden">
          <DemoDashboard 
            onClose={handleDashboardPreviewClose}
            onJoinWaitlist={() => {
              setIsDashboardPreviewOpen(false);
              setIsModalOpen(true);
            }}
          />
        </DialogContent>
      </Dialog>
    </div>
    </>
  );
}