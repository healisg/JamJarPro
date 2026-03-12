import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { JamJarLogo } from "@/components/ui/jamjar-logo";
import { WaitlistForm } from "@/components/waitlist-form";
import { SuccessNotification } from "@/components/ui/success-notification";
import { analytics } from "@/lib/analytics";
import { 
  Music4,
  CalendarCheck2,
  ReceiptText,
  LineChart,
  Users,
  CreditCard,
  Ticket,
  Scan,
  MessagesSquare,
  Mic2,
  ScanLine,
  Receipt,
  Calendar,
  ArrowRight,
  Menu,
  Wallet,
  Percent,
  Send,
  Clock,
  FileText,
  DollarSign,
  AlertTriangle,
  Search,
  PoundSterling
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { DemoDashboard } from "@/components/demo-dashboard";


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
  
  // Performance and accessibility states
  const [splineLoaded, setSplineLoaded] = useState(false);
  const [splineError, setSplineError] = useState(false);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);
  const [isMobile, setIsMobile] = useState(false);

  const handleGetStarted = () => {
    analytics.trackHeroCTA('get_started');
    setIsModalOpen(true);
  };

  const handleTryDashboard = () => {
    analytics.trackHeroCTA('try_dashboard');
    setIsDashboardPreviewOpen(true);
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
      const response = await fetch('/api/waitlist', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email: heroEmail,
          role: heroRole,
          source: 'hero_section'
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        if (response.status === 409) {
          setError(data.message || "You're already on our waitlist!");
        } else {
          setError(data.error || 'Failed to join waitlist');
        }
        return;
      }

      // Success - Track conversion
      analytics.trackWaitlistSignup('hero_section', heroRole);
      
      setShowNotification(true);
      setHeroEmail('');
      setHeroRole('artist');
      setHeroConsent(false);

      console.log('Hero waitlist signup successful:', data);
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
      const response = await fetch('/api/waitlist', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email: modalEmail,
          role: modalRole,
          source: 'nav_button'
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        if (response.status === 409) {
          setModalError(data.message || "You're already on our waitlist!");
        } else {
          setModalError(data.error || 'Failed to join waitlist');
        }
        return;
      }

      // Success - Track conversion
      analytics.trackWaitlistSignup('nav_button', modalRole);
      
      setShowNotification(true);
      setModalEmail('');
      setModalRole('artist');
      setModalConsent(false);
      setIsModalOpen(false);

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

  const painPointStats = [
    { value: "73%", label: "of freelance musicians have no system for tracking income", icon: <DollarSign className="h-5 w-5 text-violet-600" /> },
    { value: "£2,400", label: "average unclaimed expenses per musician, per year", icon: <PoundSterling className="h-5 w-5 text-emerald-600" /> },
    { value: "6hrs", label: "wasted every month chasing invoices and sorting receipts", icon: <Clock className="h-5 w-5 text-amber-600" /> },
  ];

  // Determine if we should show 3D background
  const should3DLoad = !prefersReducedMotion && !isMobile && !splineError;

  return (
    <>
      {/* Optimized Background System */}
      <div className="fixed top-0 left-0 w-full h-full" style={{ zIndex: -1000 }}>
        {/* Fallback gradient background - always present */}
        <div 
          className="absolute inset-0 bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50"
          style={{
            opacity: splineLoaded && should3DLoad ? 0.3 : 1,
            transition: 'opacity 1s ease-in-out'
          }}
        />
        
        {/* Loading indicator */}
        {should3DLoad && !splineLoaded && !splineError && (
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="text-center">
              <div className="w-8 h-8 border-2 border-indigo-200 border-t-indigo-600 rounded-full animate-spin mx-auto mb-2"></div>
              <p className="text-sm text-indigo-600 font-medium">Loading 3D background...</p>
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
      <div className="antialiased bg-transparent text-neutral-900 min-h-screen relative" style={{ fontFamily: 'Inter, ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, Helvetica, Arial, Apple Color Emoji, Segoe UI Emoji' }}>
        {/* Background effects */}
        <div aria-hidden="true" className="pointer-events-none fixed inset-0" style={{ zIndex: -999 }}>
          <div className="absolute -top-24 -left-24 h-[420px] w-[420px] rounded-full bg-amber-400/10 blur-3xl"></div>
          <div className="absolute -bottom-24 -right-24 h-[480px] w-[480px] rounded-full bg-indigo-400/10 blur-3xl"></div>
        </div>

      {/* Hero */}
      <section className="relative w-full sm:px-6 md:px-10 max-w-7xl mt-12 mr-auto mb-12 ml-auto pr-4 pl-4">
        <div className="relative -mt-2 w-full shadow-[0_30px_80px_-30px_rgba(0,0,0,0.25)] bg-white/90 border-neutral-200/70 rounded-[40px] border-t backdrop-blur-xl">
          <div className="sm:px-6 md:px-10 pt-8 pr-4 pb-10 pl-4">
            {/* Nav */}
            <header className="flex gap-4 w-full mb-8 items-center justify-between">
              <div className="flex items-center">
                <img src="/jamjarpro-logo.png" alt="JamJar Pro" className="h-10 w-auto" />
              </div>
              <nav className="hidden md:flex items-center gap-6 text-sm text-neutral-700">
                <a href="#painpoints" className="hover:text-black transition-colors font-medium">Why JamJar</a>
                <a href="#preview" className="hover:text-black transition-colors font-medium">Preview</a>
                <a href="#features" className="hover:text-black transition-colors font-medium">Features</a>
              </nav>
              <div className="flex items-center gap-3">
                <button className="md:hidden inline-flex items-center justify-center h-10 w-10 rounded-lg ring-1 ring-black/20 bg-black text-white hover:bg-neutral-800 transition-colors" aria-label="Menu">
                  <Menu className="h-5 w-5" />
                </button>
                <Button 
                  onClick={handleGetStarted}
                  className="inline-flex items-center justify-center text-sm font-medium text-white bg-gradient-to-r from-neutral-800 to-neutral-900 rounded-full px-6 py-2.5 shadow-sm ring-1 ring-black/10 hover:from-neutral-700 hover:to-neutral-800 transition-all duration-200 focus:outline-none focus:ring-4 focus:ring-black/20"
                >Join Waitlist</Button>
              </div>
            </header>

            {/* Headline */}
            <h1 className="max-w-3xl mx-auto sm:text-5xl md:text-6xl lg:text-7xl leading-[1.05] text-4xl transition ease-in text-neutral-900 tracking-tighter text-center mt-7 transform duration-500 hover:-translate-y-1">
              Stop chasing payments. Start playing music.
            </h1>

            {/* Subcopy */}
            <p className="sm:text-lg max-w-2xl mx-auto text-base text-neutral-600 mt-6 text-center">
              JamJar Pro handles the gig admin that keeps you up at night — invoices, receipts, tax, and expenses — so you can focus on the music.
            </p>

            {/* Simplified waitlist form */}
            <form onSubmit={handleHeroWaitlistSubmit} className="flex flex-col sm:flex-row gap-3 max-w-md mt-8 mx-auto">
              <input
                type="email"
                placeholder="you@email.com"
                value={heroEmail}
                onChange={(e) => setHeroEmail(e.target.value)}
                className="flex-1 px-4 py-3 rounded-full border border-neutral-200 bg-white text-sm placeholder:text-neutral-500 focus:outline-none focus:ring-2 focus:ring-neutral-900 focus:border-transparent"
                required
                disabled={isSubmitting}
              />
              <input type="hidden" value={heroRole} />
              <Button
                type="submit"
                data-testid="demo-join-waitlist-cta"
                disabled={isSubmitting || !heroConsent}
                className="inline-flex gap-2 shadow-neutral-900/20 ring-1 ring-black/10 transition duration-150 ease-out hover:-translate-y-0.5 text-sm font-medium text-white bg-gradient-to-tr from-neutral-900 to-neutral-800 rounded-full pt-3 pr-6 pb-3 pl-6 shadow-lg items-center justify-center whitespace-nowrap disabled:opacity-50"
              >
                {isSubmitting ? 'Joining...' : 'Get early access'}
                {!isSubmitting && <ArrowRight className="w-4 h-4 text-white" />}
              </Button>
            </form>
            
            {/* Privacy consent */}
            <div className="flex items-start gap-3 max-w-md mt-3 mx-auto">
              <input
                type="checkbox"
                id="hero-consent"
                checked={heroConsent}
                onChange={(e) => setHeroConsent(e.target.checked)}
                className="mt-0.5 h-4 w-4 text-neutral-900 focus:ring-neutral-900 border-neutral-300 rounded"
                disabled={isSubmitting}
              />
              <label htmlFor="hero-consent" className="text-xs text-neutral-500 leading-relaxed">
                I agree to the <a href="/privacy" target="_blank" rel="noopener noreferrer" className="text-neutral-700 underline hover:text-neutral-900">Privacy Policy</a> and consent to receiving JamJar Pro updates.
              </label>
            </div>
            {error && (
              <p className="text-xs text-red-500 mt-2 text-center">{error}</p>
            )}
            {!error && (
              <p className="text-xs text-neutral-400 mt-2 text-center">No spam, unsubscribe anytime</p>
            )}
          </div>
        </div>
      </section>

      {/* Pain Points Section — Editorial Scroll Layout */}
      <section id="painpoints" className="bg-white">
        {/* Row 1: Problem statement with accent visual */}
        <div className="py-20 md:py-28">
          <div className="container mx-auto px-4">
            <div className="grid md:grid-cols-2 gap-12 md:gap-16 items-center max-w-6xl mx-auto">
              <div>
                <span className="inline-block text-sm font-semibold text-violet-600 tracking-wide uppercase mb-4">The problem</span>
                <h2 className="text-3xl md:text-5xl font-bold text-gray-900 leading-tight mb-6">
                  Musicians shouldn't need an accountant to get paid.
                </h2>
                <p className="text-lg text-gray-500 leading-relaxed mb-8 max-w-lg">
                  You got into music to play — not to chase invoices, hoard receipts, or panic about tax deadlines. But right now, the admin is winning.
                </p>
                <div className="flex flex-wrap gap-3">
                  <span className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-rose-50 text-rose-700 text-sm font-medium">
                    <FileText className="h-4 w-4" /> Receipts everywhere
                  </span>
                  <span className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-amber-50 text-amber-700 text-sm font-medium">
                    <Clock className="h-4 w-4" /> Late payments
                  </span>
                  <span className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-orange-50 text-orange-700 text-sm font-medium">
                    <AlertTriangle className="h-4 w-4" /> Tax panic
                  </span>
                </div>
              </div>
              <div className="relative">
                <div className="aspect-square rounded-3xl bg-gradient-to-br from-violet-100 via-rose-50 to-amber-50 flex items-center justify-center overflow-hidden">
                  <div className="space-y-4 w-full max-w-xs px-6">
                    <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100 transform -rotate-2 transition-transform hover:rotate-0 duration-300">
                      <div className="flex items-center gap-3 mb-2">
                        <div className="w-8 h-8 rounded-lg bg-rose-100 flex items-center justify-center"><FileText className="h-4 w-4 text-rose-600" /></div>
                        <span className="text-sm font-medium text-gray-700">Receipt from last gig</span>
                      </div>
                      <div className="h-2 w-3/4 bg-gray-100 rounded-full" />
                    </div>
                    <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100 transform rotate-1 transition-transform hover:rotate-0 duration-300">
                      <div className="flex items-center gap-3 mb-2">
                        <div className="w-8 h-8 rounded-lg bg-amber-100 flex items-center justify-center"><Clock className="h-4 w-4 text-amber-600" /></div>
                        <span className="text-sm font-medium text-gray-700">Invoice overdue — 23 days</span>
                      </div>
                      <div className="h-2 w-1/2 bg-red-100 rounded-full" />
                    </div>
                    <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100 transform -rotate-1 transition-transform hover:rotate-0 duration-300">
                      <div className="flex items-center gap-3 mb-2">
                        <div className="w-8 h-8 rounded-lg bg-violet-100 flex items-center justify-center"><DollarSign className="h-4 w-4 text-violet-600" /></div>
                        <span className="text-sm font-medium text-gray-700">What did I earn in March?</span>
                      </div>
                      <div className="h-2 w-2/3 bg-gray-100 rounded-full" />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Row 2: Stats strip */}
        <div className="border-y border-gray-100 bg-gray-50/50">
          <div className="container mx-auto px-4">
            <div className="grid md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-gray-200 max-w-5xl mx-auto">
              {painPointStats.map((stat, index) => (
                <div key={index} className="flex items-start gap-4 py-10 md:py-14 md:px-8 first:md:pl-0 last:md:pr-0">
                  <div className="w-10 h-10 rounded-xl bg-white border border-gray-200 flex items-center justify-center shrink-0 shadow-sm">
                    {stat.icon}
                  </div>
                  <div>
                    <div className="text-3xl md:text-4xl font-bold text-gray-900 mb-1">{stat.value}</div>
                    <p className="text-sm text-gray-500 leading-relaxed">{stat.label}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Row 3: Solution teaser with CTA */}
        <div className="py-20 md:py-28">
          <div className="container mx-auto px-4">
            <div className="grid md:grid-cols-2 gap-12 md:gap-16 items-center max-w-6xl mx-auto">
              <div className="order-2 md:order-1 relative">
                <div className="aspect-[4/3] rounded-3xl bg-gradient-to-br from-emerald-50 via-sky-50 to-violet-50 flex items-center justify-center overflow-hidden">
                  <div className="w-full max-w-sm px-6">
                    <div className="bg-white rounded-2xl p-6 shadow-lg border border-gray-100">
                      <div className="flex items-center justify-between mb-6">
                        <span className="text-sm font-semibold text-gray-900">This month</span>
                        <span className="text-xs text-emerald-600 font-medium bg-emerald-50 px-2 py-1 rounded-full">+12% vs last month</span>
                      </div>
                      <div className="space-y-4">
                        <div>
                          <div className="flex justify-between text-sm mb-1.5">
                            <span className="text-gray-500">Gig income</span>
                            <span className="font-semibold text-gray-900">£2,340</span>
                          </div>
                          <div className="h-2 bg-gray-100 rounded-full overflow-hidden"><div className="h-full w-4/5 bg-violet-500 rounded-full" /></div>
                        </div>
                        <div>
                          <div className="flex justify-between text-sm mb-1.5">
                            <span className="text-gray-500">Expenses tracked</span>
                            <span className="font-semibold text-gray-900">£680</span>
                          </div>
                          <div className="h-2 bg-gray-100 rounded-full overflow-hidden"><div className="h-full w-2/5 bg-emerald-500 rounded-full" /></div>
                        </div>
                        <div>
                          <div className="flex justify-between text-sm mb-1.5">
                            <span className="text-gray-500">Tax set aside</span>
                            <span className="font-semibold text-gray-900">£468</span>
                          </div>
                          <div className="h-2 bg-gray-100 rounded-full overflow-hidden"><div className="h-full w-1/4 bg-sky-500 rounded-full" /></div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
              <div className="order-1 md:order-2">
                <span className="inline-block text-sm font-semibold text-emerald-600 tracking-wide uppercase mb-4">The fix</span>
                <h2 className="text-3xl md:text-5xl font-bold text-gray-900 leading-tight mb-6">
                  One app. Total clarity. Zero stress.
                </h2>
                <p className="text-lg text-gray-500 leading-relaxed mb-8 max-w-lg">
                  JamJar tracks your gigs, invoices, receipts, and tax — automatically. So you always know what you've earned, what you're owed, and what to set aside.
                </p>
                <button
                  onClick={() => document.getElementById('hero')?.scrollIntoView({ behavior: 'smooth' })}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-gray-900 text-white text-sm font-semibold hover:bg-gray-800 transition-colors duration-200"
                >
                  Join the waitlist
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Product Preview — Moved here for better flow */}
      <section id="preview" className="bg-zinc-950 py-16 md:py-24">
        <div className="container mx-auto px-4">
          <div className="max-w-6xl mx-auto">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-16 items-start">
              <div className="flex flex-col justify-start">
                <span className="text-sm font-semibold text-violet-400 tracking-wide uppercase mb-4">See it in action</span>
                <h2 className="text-3xl sm:text-5xl lg:text-6xl leading-[0.95] font-bold text-zinc-100 tracking-tight mb-6">Finance built for the road.</h2>
                <p className="text-base text-zinc-400 leading-relaxed mb-8 max-w-md">
                  Income, expenses, and profit update as you log gigs and receipts. Quick actions, offline-friendly, and built for life on tour.
                </p>

                <div className="hidden sm:grid grid-cols-3 gap-6 mb-8">
                  <div className="flex items-center gap-2">
                    <Wallet className="w-4 h-4 text-zinc-500" />
                    <span className="text-sm text-zinc-500">Multi-currency</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Percent className="w-4 h-4 text-zinc-500" />
                    <span className="text-sm text-zinc-500">Tax-ready</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Send className="w-4 h-4 text-zinc-500" />
                    <span className="text-sm text-zinc-500">Fast payouts</span>
                  </div>
                </div>

                <Button 
                  onClick={handleTryDashboard}
                  data-testid="preview-live-demo-button"
                  className="inline-flex items-center gap-2 h-11 px-6 rounded-full bg-white text-zinc-900 text-sm font-semibold hover:bg-zinc-200 transition w-fit"
                >
                  Try the live demo
                  <ArrowRight className="w-4 h-4" />
                </Button>
              </div>

              <div className="grid grid-cols-1 gap-4">
                <div className="grid grid-cols-2 gap-4">
                  <article className="relative overflow-hidden h-[160px] bg-gradient-to-br from-zinc-800 to-zinc-900 border border-zinc-800 rounded-2xl">
                    <div className="absolute inset-0 bg-center hover:scale-105 transition-transform duration-500 bg-[url('https://images.unsplash.com/photo-1526478806334-5fd488fcaabc?w=800&q=80')] bg-cover"></div>
                    <div className="absolute top-3 left-3">
                      <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-zinc-100/90 text-zinc-900 border border-zinc-700">
                        <CreditCard className="h-3.5 w-3.5" />
                      </span>
                    </div>
                    <div className="absolute top-3 right-3">
                      <span className="px-2 py-1 rounded-md bg-zinc-900/60 backdrop-blur text-[11px] text-zinc-300 font-normal border border-zinc-800">Payouts</span>
                    </div>
                    <div className="absolute bottom-3 left-3 right-3">
                      <p className="text-white text-lg font-medium tracking-tight leading-tight">Invoicing</p>
                    </div>
                  </article>

                  <article className="relative overflow-hidden h-[160px] bg-gradient-to-br from-zinc-800 to-zinc-900 border border-zinc-800 rounded-2xl">
                    <div className="absolute inset-0 bg-center hover:scale-105 transition-transform duration-500 bg-[url('https://hoirqrkdgbmvpwutwuwj-all.supabase.co/storage/v1/object/public/assets/assets/505c271d-dcff-4180-9d38-3016188e3a95_800w.jpg')] bg-cover"></div>
                    <div className="absolute top-3 left-3">
                      <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-zinc-100/90 text-zinc-900 border border-zinc-700">
                        <Ticket className="h-3.5 w-3.5" />
                      </span>
                    </div>
                    <div className="absolute top-3 right-3">
                      <span className="px-2 py-1 rounded-md bg-zinc-900/60 backdrop-blur text-[11px] text-zinc-300 font-normal border border-zinc-800">Pipeline</span>
                    </div>
                    <div className="absolute bottom-3 left-3 right-3">
                      <p className="text-white text-lg font-medium tracking-tight leading-tight">Gig manager</p>
                    </div>
                  </article>

                  <article className="relative overflow-hidden h-[160px] bg-gradient-to-br from-zinc-800 to-zinc-900 border border-zinc-800 rounded-2xl">
                    <div className="absolute inset-0 bg-center hover:scale-105 transition-transform duration-500 bg-[url('https://images.unsplash.com/photo-1648823161626-0e839927401b?w=800&q=80')] bg-cover"></div>
                    <div className="absolute top-3 left-3">
                      <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-zinc-100/90 text-zinc-900 border border-zinc-700">
                        <Scan className="h-3.5 w-3.5" />
                      </span>
                    </div>
                    <div className="absolute top-3 right-3">
                      <span className="px-2 py-1 rounded-md bg-zinc-900/60 backdrop-blur text-[11px] text-zinc-300 font-normal border border-zinc-800">OCR</span>
                    </div>
                    <div className="absolute bottom-3 left-3 right-3">
                      <p className="text-white text-lg font-medium tracking-tight leading-tight">Expense Tracking</p>
                    </div>
                  </article>

                  <article className="relative overflow-hidden h-[160px] bg-gradient-to-br from-zinc-800 to-zinc-900 border border-zinc-800 rounded-2xl">
                    <div className="absolute inset-0 bg-center hover:scale-105 transition-transform duration-500 bg-[url('https://images.unsplash.com/photo-1520942559232-80c4daf60325?w=800&q=80')] bg-cover"></div>
                    <div className="absolute top-3 left-3">
                      <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-zinc-100/90 text-zinc-900 border border-zinc-700">
                        <MessagesSquare className="h-3.5 w-3.5" />
                      </span>
                    </div>
                    <div className="absolute top-3 right-3">
                      <span className="px-2 py-1 rounded-md bg-zinc-900/60 backdrop-blur text-[11px] text-zinc-300 font-normal border border-zinc-800">Shared</span>
                    </div>
                    <div className="absolute bottom-3 left-3 right-3">
                      <p className="leading-tight text-lg font-medium text-white tracking-tight">Team Collaboration</p>
                    </div>
                  </article>
                </div>

                <article className="relative overflow-hidden bg-gradient-to-br from-zinc-800 to-zinc-900 border-zinc-800 border rounded-2xl">
                  <div className="absolute top-3 left-4 z-10">
                    <div className="flex items-center gap-2">
                      <span className="inline-flex h-7 px-2 items-center rounded-md bg-green-900/60 backdrop-blur text-[11px] text-green-300 font-normal border border-green-800">DEMO</span>
                      <p className="text-white text-lg font-medium tracking-tight">Dashboard Preview</p>
                    </div>
                  </div>
                  <div className="absolute top-3 right-4 z-10">
                    <div className="inline-flex items-center gap-2 text-[11px] text-zinc-400">
                      <Calendar className="h-3.5 w-3.5" />
                      Sample Data
                    </div>
                  </div>
                  <div className="mt-12 relative overflow-hidden rounded-lg">
                    <img 
                      src="/demo-dashboard-glimpse.png" 
                      alt="JamJar Pro Dashboard - Quick overview of gigs, income, and expenses"
                      className="w-full h-auto rounded-lg shadow-lg"
                      loading="lazy"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-zinc-900/30 to-transparent pointer-events-none"></div>
                  </div>
                  <div className="absolute bottom-3 left-4 right-4 z-10">
                    <button 
                      onClick={handleTryDashboard}
                      data-testid="card-live-demo-button"
                      className="w-full inline-flex items-center justify-center gap-2 rounded-lg text-sm font-medium px-4 py-3 hover:bg-white transition-all duration-300 ease-out hover:scale-105 bg-[#4d648d] text-[#ffffff]"
                    >
                      <ArrowRight className="w-4 h-4" />
                      Live demo
                    </button>
                  </div>
                </article>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section — Editorial Layout */}
      <section id="features" className="bg-neutral-50">
        <div className="py-20 md:py-28">
          <div className="container mx-auto px-4">
            <div className="max-w-6xl mx-auto">
              <div className="text-center mb-16 md:mb-20">
                <span className="inline-block text-sm font-semibold text-violet-600 tracking-wide uppercase mb-4">How it works</span>
                <h2 className="text-3xl md:text-5xl font-bold text-gray-900 leading-tight mb-4">
                  Built around how you actually work.
                </h2>
                <p className="text-lg text-gray-500 max-w-xl mx-auto">
                  Four tools that replace the spreadsheet, the shoebox, and the midnight panic.
                </p>
              </div>

              <div className="grid md:grid-cols-2 gap-6 md:gap-8">
                <div className="group relative p-8 md:p-10 rounded-2xl bg-white border border-gray-200 transition-all duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-gray-200/50 hover:border-gray-300">
                  <div className="flex items-center gap-4 mb-5">
                    <div className="w-12 h-12 rounded-xl bg-violet-100 flex items-center justify-center shrink-0">
                      <CalendarCheck2 className="h-6 w-6 text-violet-600" />
                    </div>
                    <div>
                      <h3 className="text-lg font-bold text-gray-900">Gig Pipeline</h3>
                      <p className="text-sm text-gray-400">Never double-book again</p>
                    </div>
                  </div>
                  <p className="text-gray-500 leading-relaxed mb-6">Track every booking from enquiry to payment. See your schedule, chase confirmations, and log set lists — all from one timeline.</p>
                  <div className="flex gap-2 flex-wrap">
                    <span className="text-xs px-3 py-1.5 rounded-full bg-violet-50 text-violet-600 font-medium">Calendar sync</span>
                    <span className="text-xs px-3 py-1.5 rounded-full bg-violet-50 text-violet-600 font-medium">Venue history</span>
                    <span className="text-xs px-3 py-1.5 rounded-full bg-violet-50 text-violet-600 font-medium">Set lists</span>
                  </div>
                </div>

                <div className="group relative p-8 md:p-10 rounded-2xl bg-white border border-gray-200 transition-all duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-gray-200/50 hover:border-gray-300">
                  <div className="flex items-center gap-4 mb-5">
                    <div className="w-12 h-12 rounded-xl bg-rose-100 flex items-center justify-center shrink-0">
                      <ReceiptText className="h-6 w-6 text-rose-600" />
                    </div>
                    <div>
                      <h3 className="text-lg font-bold text-gray-900">Expense Tracking</h3>
                      <p className="text-sm text-gray-400">Snap it, sort it, claim it</p>
                    </div>
                  </div>
                  <p className="text-gray-500 leading-relaxed mb-6">Photograph receipts and let OCR do the rest. Expenses are categorised automatically and ready for your tax return.</p>
                  <div className="flex gap-2 flex-wrap">
                    <span className="text-xs px-3 py-1.5 rounded-full bg-rose-50 text-rose-600 font-medium">OCR scanning</span>
                    <span className="text-xs px-3 py-1.5 rounded-full bg-rose-50 text-rose-600 font-medium">Auto-categorise</span>
                    <span className="text-xs px-3 py-1.5 rounded-full bg-rose-50 text-rose-600 font-medium">Tax-ready</span>
                  </div>
                </div>

                <div className="group relative p-8 md:p-10 rounded-2xl bg-white border border-gray-200 transition-all duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-gray-200/50 hover:border-gray-300">
                  <div className="flex items-center gap-4 mb-5">
                    <div className="w-12 h-12 rounded-xl bg-sky-100 flex items-center justify-center shrink-0">
                      <LineChart className="h-6 w-6 text-sky-600" />
                    </div>
                    <div>
                      <h3 className="text-lg font-bold text-gray-900">Financial Insights</h3>
                      <p className="text-sm text-gray-400">Know your numbers</p>
                    </div>
                  </div>
                  <p className="text-gray-500 leading-relaxed mb-6">See what you earned, what you spent, and what to set aside for tax — updated in real time, not at year end.</p>
                  <div className="flex gap-2 flex-wrap">
                    <span className="text-xs px-3 py-1.5 rounded-full bg-sky-50 text-sky-600 font-medium">Live dashboard</span>
                    <span className="text-xs px-3 py-1.5 rounded-full bg-sky-50 text-sky-600 font-medium">Tax estimates</span>
                    <span className="text-xs px-3 py-1.5 rounded-full bg-sky-50 text-sky-600 font-medium">Trends</span>
                  </div>
                </div>

                <div className="group relative p-8 md:p-10 rounded-2xl bg-white border border-gray-200 transition-all duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-gray-200/50 hover:border-gray-300">
                  <div className="flex items-center gap-4 mb-5">
                    <div className="w-12 h-12 rounded-xl bg-amber-100 flex items-center justify-center shrink-0">
                      <Users className="h-6 w-6 text-amber-600" />
                    </div>
                    <div>
                      <h3 className="text-lg font-bold text-gray-900">Team & Band</h3>
                      <p className="text-sm text-gray-400">Everyone on the same page</p>
                    </div>
                  </div>
                  <p className="text-gray-500 leading-relaxed mb-6">Invite band members or your manager. Share finances, split payments, and keep everyone in the loop without group chats.</p>
                  <div className="flex gap-2 flex-wrap">
                    <span className="text-xs px-3 py-1.5 rounded-full bg-amber-50 text-amber-600 font-medium">Shared access</span>
                    <span className="text-xs px-3 py-1.5 rounded-full bg-amber-50 text-amber-600 font-medium">Payment splits</span>
                    <span className="text-xs px-3 py-1.5 rounded-full bg-amber-50 text-amber-600 font-medium">Roles</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Social Proof Strip */}
      <section className="bg-white border-y border-gray-100">
        <div className="container mx-auto px-4 py-16 md:py-20">
          <div className="max-w-4xl mx-auto text-center">
            <p className="text-sm font-semibold text-violet-600 tracking-wide uppercase mb-8">Trusted by musicians</p>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8 md:gap-12">
              <div className="flex flex-col items-center">
                <div className="w-12 h-12 rounded-full bg-gradient-to-br from-violet-100 to-rose-100 flex items-center justify-center mb-4">
                  <Mic2 className="h-5 w-5 text-violet-600" />
                </div>
                <blockquote className="text-gray-600 text-sm leading-relaxed italic mb-3">"I used to dread January. Now my tax return basically does itself."</blockquote>
                <p className="text-sm font-semibold text-gray-900">Session musician, London</p>
              </div>
              <div className="flex flex-col items-center">
                <div className="w-12 h-12 rounded-full bg-gradient-to-br from-amber-100 to-orange-100 flex items-center justify-center mb-4">
                  <Music4 className="h-5 w-5 text-amber-600" />
                </div>
                <blockquote className="text-gray-600 text-sm leading-relaxed italic mb-3">"Finally, an app that gets how chaotic gigging life actually is."</blockquote>
                <p className="text-sm font-semibold text-gray-900">Function band leader, Manchester</p>
              </div>
              <div className="flex flex-col items-center">
                <div className="w-12 h-12 rounded-full bg-gradient-to-br from-sky-100 to-emerald-100 flex items-center justify-center mb-4">
                  <Users className="h-5 w-5 text-sky-600" />
                </div>
                <blockquote className="text-gray-600 text-sm leading-relaxed italic mb-3">"Split payments used to cause arguments. Now it's just automatic."</blockquote>
                <p className="text-sm font-semibold text-gray-900">Band manager, Bristol</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section — Final commitment */}
      <section className="relative overflow-hidden bg-gray-950 text-white">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-violet-900/20 via-transparent to-transparent" />
        <div className="relative py-24 md:py-32">
          <div className="container mx-auto px-4">
            <div className="max-w-3xl mx-auto text-center">
              <span className="inline-block text-sm font-semibold text-violet-400 tracking-wide uppercase mb-6">Early access</span>
              <h2 className="text-3xl md:text-5xl font-bold leading-tight mb-6">
                Your music career deserves better than a spreadsheet.
              </h2>
              <p className="text-lg text-gray-400 leading-relaxed mb-10 max-w-xl mx-auto">
                Join the waitlist and be first in line when JamJar launches. No spam — just early access and a head start.
              </p>
              <WaitlistForm onSubmit={handleWaitlistSubmit} />
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-gray-950 border-t border-gray-800/50">
        <div className="container mx-auto px-4 py-10">
          <div className="flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <span className="text-lg font-bold text-white">JamJar Pro</span>
              <span className="text-xs text-gray-600">|</span>
              <span className="text-sm text-gray-500">Built for musicians, by musicians.</span>
            </div>
            <div className="flex items-center gap-6">
              <a href="/privacy" className="text-sm text-gray-500 hover:text-gray-300 transition-colors">Privacy</a>
              <span className="text-sm text-gray-600">© 2025 JamJar Pro</span>
            </div>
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