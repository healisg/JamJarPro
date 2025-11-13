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
  DollarSign
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";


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

  const painPoints = [
    {
      icon: <Clock className="h-6 w-6 text-red-500" />,
      title: "Late nights, racing thoughts",
      description: "Staring at the ceiling, replaying receipts tumbling from your gig bag, wondering if you remembered to chase that £70 payment."
    },
    {
      icon: <FileText className="h-6 w-6 text-orange-500" />,
      title: "Crumpled paper chaos",
      description: "Stuffing bits of paper into your wallet, hoping they'll magically organize themselves into a coherent tax return."
    },
    {
      icon: <DollarSign className="h-6 w-6 text-yellow-500" />,
      title: "Financial fog",
      description: "Piecing together what you actually earned last month versus what you spent, feeling like you're always behind."
    }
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
              <div className="flex items-center gap-3">
                <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-neutral-900 text-white ring-1 ring-black/10">
                  <Music4 className="h-5 w-5" />
                </span>
                <span className="text-xl font-semibold text-black tracking-tight">JamJar Pro</span>
              </div>
              <nav className="hidden md:flex items-center gap-6 text-sm text-neutral-700">
                <a href="#features" className="hover:text-black transition-colors font-medium">Features</a>
                <a href="#preview" className="hover:text-black transition-colors font-medium">Preview</a>
                <a href="#painpoints" className="hover:text-black transition-colors font-medium">Why JamJar</a>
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
            <h1 className="max-w-3xl sm:text-5xl md:text-6xl lg:text-7xl leading-[1.05] text-4xl transition ease-in text-neutral-900 tracking-tighter text-left mt-7 transform duration-500 hover:-translate-y-1">
              Your music, your money, one clear picture.
            </h1>

            {/* Subcopy */}
            <p className="sm:text-lg max-w-[85ch] text-base text-neutral-600 mt-6">
              Track gigs, manage expenses, and see real-time insights to grow your career. Built for musicians who want to professionalize their careers, whether you're flying solo or working with a team.
            </p>

            {/* Feature badges */}
            <div className="flex flex-wrap justify-center gap-2.5 text-center mt-6 mx-auto w-fit">
              <span className="inline-flex items-center gap-2 rounded-full bg-neutral-100 text-neutral-800 text-xs px-3 py-1.5 ring-1 ring-neutral-200">
                <CalendarCheck2 className="w-3.5 h-3.5 text-neutral-600" />
                Gig tracking
              </span>
              <span className="inline-flex items-center gap-2 rounded-full bg-neutral-100 text-neutral-800 text-xs px-3 py-1.5 ring-1 ring-neutral-200">
                <ReceiptText className="w-3.5 h-3.5 text-neutral-600" />
                Smart expenses
              </span>
              <span className="inline-flex items-center gap-2 rounded-full bg-neutral-100 text-neutral-800 text-xs px-3 py-1.5 ring-1 ring-neutral-200">
                <LineChart className="w-3.5 h-3.5 text-neutral-600" />
                Real-time analytics
              </span>
              <span className="inline-flex items-center gap-2 rounded-full bg-neutral-100 text-neutral-800 text-xs px-3 py-1.5 ring-1 ring-neutral-200">
                <Users className="w-3.5 h-3.5 text-neutral-600" />
                Team collaboration
              </span>
            </div>

            {/* Waitlist form */}
            <form onSubmit={handleHeroWaitlistSubmit} className="flex flex-col sm:flex-row gap-3 sm:gap-4 max-w-xl mt-8 mx-auto">
              <input
                type="email"
                placeholder="you@email.com"
                value={heroEmail}
                onChange={(e) => setHeroEmail(e.target.value)}
                className="flex-1 px-4 py-3 rounded-full border border-neutral-200 bg-white text-sm placeholder:text-neutral-500 focus:outline-none focus:ring-2 focus:ring-neutral-900 focus:border-transparent"
                required
                disabled={isSubmitting}
              />
              <Select value={heroRole} onValueChange={setHeroRole} disabled={isSubmitting}>
                <SelectTrigger className="px-4 py-3 rounded-full border border-neutral-200 bg-white text-sm text-neutral-700 focus:outline-none focus:ring-2 focus:ring-neutral-900 focus:border-transparent">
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
              <Button
                type="submit"
                data-testid="demo-join-waitlist-cta"
                disabled={isSubmitting || !heroConsent}
                className="inline-flex gap-2 shadow-neutral-900/20 ring-1 ring-black/10 transition duration-150 ease-out hover:-translate-y-0.5 text-sm font-medium text-white bg-gradient-to-tr from-neutral-900 to-neutral-800 rounded-full pt-3 pr-6 pb-3 pl-6 shadow-lg items-center justify-center whitespace-nowrap disabled:opacity-50"
              >
                {isSubmitting ? 'Joining...' : 'Join the waitlist'}
                {!isSubmitting && <ArrowRight className="w-4 h-4 text-white" />}
              </Button>
            </form>
            
            {/* Privacy consent */}
            <div className="flex items-start gap-3 max-w-xl mx-auto mt-4">
              <input
                type="checkbox"
                id="hero-consent"
                checked={heroConsent}
                onChange={(e) => setHeroConsent(e.target.checked)}
                className="mt-1 h-4 w-4 text-neutral-900 focus:ring-neutral-900 border-neutral-300 rounded"
                disabled={isSubmitting}
              />
              <label htmlFor="hero-consent" className="text-xs text-neutral-500 leading-relaxed">
                I agree to the <a href="/privacy" target="_blank" rel="noopener noreferrer" className="text-neutral-700 underline hover:text-neutral-900">Privacy Policy</a> and consent to my email being stored and used to notify me about JamJar Pro updates and early access.
              </label>
            </div>
            {error && (
              <p className="text-xs text-red-500 text-center mt-2">{error}</p>
            )}
            {!error && (
              <p className="text-xs text-neutral-500 text-center mt-2">Early access rolling out soon • No spam, unsubscribe anytime</p>
            )}
            
            {/* Live demo link */}
            <div className="text-center mt-4">
              <button
                onClick={handleTryDashboard}
                data-testid="hero-live-demo-link"
                className="text-sm text-neutral-600 hover:text-neutral-900 transition-colors duration-200 font-medium underline underline-offset-4 hover:underline-offset-2"
              >
                Live demo
              </button>
            </div>

            {/* Dark preview panel */}
            <section id="preview" className="sm:p-8 relative overflow-hidden bg-zinc-900 border-zinc-800 border rounded-3xl mt-8 pt-6 pr-6 pb-6 pl-6">
              {/* Background dividers */}
              <div className="absolute inset-0 opacity-10 pointer-events-none">
                <div className="absolute top-1/4 left-0 right-0 h-px bg-gradient-to-r from-transparent via-zinc-600 to-transparent"></div>
                <div className="absolute top-3/4 left-0 right-0 h-px bg-gradient-to-r from-transparent via-zinc-600 to-transparent"></div>
                <div className="absolute top-0 bottom-0 left-1/3 w-px bg-gradient-to-b from-transparent via-zinc-600 to-transparent"></div>
                <div className="absolute top-0 bottom-0 right-1/3 w-px bg-gradient-to-b from-transparent via-zinc-600 to-transparent"></div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 sm:gap-10 relative z-10 items-start">
                {/* Left: Heading + copy */}
                <div className="flex flex-col min-h-full justify-start">
                  <div className="items-center justify-center">
                    <span className="text-sm font-normal text-zinc-500">Real-time overview</span>
                    <h2 className="text-[44px] sm:text-6xl lg:text-7xl leading-[0.9] font-medium text-zinc-100 tracking-tighter mt-2">Finance built for the road.</h2>

                    {/* markers with divider */}
                    <div className="mt-8 relative">
                      <div className="absolute inset-0 flex items-center">
                        <div className="w-full h-px bg-gradient-to-r from-zinc-800 via-zinc-700 to-zinc-800"></div>
                      </div>
                      <div className="hidden sm:grid grid-cols-3 gap-6 text-zinc-600 bg-zinc-900 px-4 relative">
                        <div className="flex items-center gap-2">
                          <Wallet className="w-[16px] h-[16px] text-gray-400" />
                          <span className="text-sm font-normal text-gray-400">Multi-currency</span>
                        </div>
                        <div className="flex gap-2 items-center">
                          <Percent className="w-[16px] h-[16px] text-gray-400" />
                          <span className="text-sm font-normal text-gray-400">Tax-ready</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <Send className="w-[16px] h-[16px] text-gray-400" />
                          <span className="text-sm font-normal text-gray-400">Fast payouts</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 gap-8">
                    <div>
                      <p className="text-sm text-zinc-100 font-medium tracking-tight">Experience the clarity</p>
                      <p className="mt-1 text-sm text-zinc-400">Income, expenses, and profit update as you log gigs and receipts — no spreadsheets required.</p>
                      <Button 
                        onClick={handleTryDashboard}
                        data-testid="preview-live-demo-button"
                        className="mt-4 inline-flex items-center gap-2 h-10 px-4 rounded-full bg-zinc-100 text-zinc-900 text-sm font-normal hover:bg-zinc-200 transition"
                      >
                        Live demo
                        <span className="inline-flex h-2 w-2 rounded-full bg-zinc-900"></span>
                      </Button>
                    </div>
                    <div className="relative">
                      <div className="absolute left-0 top-0 bottom-0 w-px bg-gradient-to-b from-transparent via-zinc-700 to-transparent sm:block hidden"></div>
                      <p className="leading-relaxed sm:text-right sm:pl-8 text-sm text-zinc-300">
                        JamJar Pro is designed with touring life in mind — quick actions, offline-friendly notes, and permissions for your whole team.
                      </p>
                    </div>
                  </div>
                </div>

                {/* Right: Live snapshot card */}
                <div className="grid grid-cols-1 gap-4">
                  {/* Modules */}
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

                  {/* Secure Demo Dashboard Preview */}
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

                    {/* Static Dashboard Preview */}
                    <div className="mt-12 relative overflow-hidden rounded-lg bg-white">
                      <div className="p-4 space-y-3">
                        {/* Demo Header */}
                        <div className="flex items-center justify-between">
                          <h3 className="text-lg font-semibold text-gray-900">Upcoming Gigs</h3>
                          <span className="text-sm text-gray-500">December 2024</span>
                        </div>
                        
                        {/* Demo Gig Entries */}
                        <div className="space-y-2">
                          <div className="flex items-center justify-between p-3 bg-blue-50 border border-blue-200 rounded-lg">
                            <div className="flex items-center gap-3">
                              <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                              <div>
                                <p className="font-medium text-gray-900">Jazz Night at Blue Note</p>
                                <p className="text-sm text-gray-600">Dec 15 • 8:00 PM</p>
                              </div>
                            </div>
                            <span className="text-sm font-semibold text-green-700">£450</span>
                          </div>
                          
                          <div className="flex items-center justify-between p-3 bg-amber-50 border border-amber-200 rounded-lg">
                            <div className="flex items-center gap-3">
                              <div className="w-2 h-2 bg-amber-500 rounded-full"></div>
                              <div>
                                <p className="font-medium text-gray-900">Wedding Reception</p>
                                <p className="text-sm text-gray-600">Dec 18 • 7:00 PM</p>
                              </div>
                            </div>
                            <span className="text-sm font-semibold text-green-700">£800</span>
                          </div>
                          
                          <div className="flex items-center justify-between p-3 bg-purple-50 border border-purple-200 rounded-lg">
                            <div className="flex items-center gap-3">
                              <div className="w-2 h-2 bg-purple-500 rounded-full"></div>
                              <div>
                                <p className="font-medium text-gray-900">Corporate Event</p>
                                <p className="text-sm text-gray-600">Dec 22 • 6:30 PM</p>
                              </div>
                            </div>
                            <span className="text-sm font-semibold text-green-700">£650</span>
                          </div>
                        </div>
                        
                        {/* Demo Stats */}
                        <div className="flex items-center justify-between pt-2 border-t border-gray-200">
                          <span className="text-sm text-gray-600">Total This Month</span>
                          <span className="text-lg font-bold text-green-700">£1,900</span>
                        </div>
                      </div>
                      <div className="absolute inset-0 bg-gradient-to-t from-zinc-900/20 to-transparent pointer-events-none"></div>
                    </div>

                    {/* Call to action overlay */}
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
            </section>
          </div>
        </div>
      </section>

      {/* Pain Points Section */}
      <section id="painpoints" className="py-20 bg-white pt-[60px] pb-[60px]">
        <div className="container mx-auto px-4">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">
              Does This Sound Familiar?
            </h2>
            <p className="text-xl text-gray-600 max-w-2xl mx-auto">
              You're not alone. Every musician faces these challenges...
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-8">
            {painPoints.map((point, index) => (
              <div
                key={index}
                className="bg-gray-50 p-6 rounded-lg shadow-sm border"
              >
                <div className="flex items-center mb-4">
                  {point.icon}
                  <h3 className="text-lg font-semibold ml-3">{point.title}</h3>
                </div>
                <p className="text-gray-600">{point.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="py-20 bg-neutral-50">
        <div className="container mx-auto px-4">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">
              Everything You Need to Succeed
            </h2>
            <p className="text-xl text-gray-600 max-w-2xl mx-auto">
              Built by musicians, for musicians. Every feature solves a real problem you face.
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8">
            <div className="text-center p-6 rounded-lg hover:shadow-lg transition-shadow bg-white">
              <div className="bg-primary/10 p-3 rounded-full w-fit mx-auto mb-4">
                <CalendarCheck2 className="h-6 w-6" />
              </div>
              <h3 className="text-lg font-semibold mb-2">Smart Gig Management</h3>
              <p className="text-gray-600">Never double-book again. Track venues, payments, and performance notes in one place.</p>
            </div>

            <div className="text-center p-6 rounded-lg hover:shadow-lg transition-shadow bg-white">
              <div className="bg-primary/10 p-3 rounded-full w-fit mx-auto mb-4">
                <ReceiptText className="h-6 w-6" />
              </div>
              <h3 className="text-lg font-semibold mb-2">Expense Tracking</h3>
              <p className="text-gray-600">Snap photos of receipts, categorize expenses, and maximize your tax deductions.</p>
            </div>

            <div className="text-center p-6 rounded-lg hover:shadow-lg transition-shadow bg-white">
              <div className="bg-primary/10 p-3 rounded-full w-fit mx-auto mb-4">
                <LineChart className="h-6 w-6" />
              </div>
              <h3 className="text-lg font-semibold mb-2">Financial Insights</h3>
              <p className="text-gray-600">Understand your earning patterns and make data-driven decisions about your career.</p>
            </div>

            <div className="text-center p-6 rounded-lg hover:shadow-lg transition-shadow bg-white">
              <div className="bg-primary/10 p-3 rounded-full w-fit mx-auto mb-4">
                <Users className="h-6 w-6" />
              </div>
              <h3 className="text-lg font-semibold mb-2">Team Collaboration</h3>
              <p className="text-gray-600">Share access with band members and managers for seamless collaboration.</p>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 bg-gradient-to-r from-neutral-800 to-neutral-900 text-white">
        <div className="container mx-auto px-4 text-center">
          <h2 className="text-3xl md:text-4xl font-bold mb-4">Still Using Spreadsheets? There's a Better Way</h2>
          <p className="text-xl opacity-90 mb-8 max-w-2xl mx-auto">Professional musicians deserve professional tools. See why artists are ditching Excel for purpose-built gig management.</p>
          {/* This WaitlistForm needs to be updated to call handleWaitlistSubmit */}
          <WaitlistForm onSubmit={handleWaitlistSubmit} />
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-gray-900 text-white py-12">
        <div className="container mx-auto px-4">
          <div className="flex flex-col md:flex-row items-center justify-between">
            <div className="flex items-center mb-4 md:mb-0">
              <span className="text-lg font-bold">JamJar Pro</span>
            </div>
            <div className="text-sm text-gray-400">
              © 2025 JamJar Pro. Built for musicians, by musicians.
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
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <span className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-neutral-900 text-white">
                <Music4 className="h-3 w-3" />
              </span>
              JamJar Pro Dashboard Preview
            </DialogTitle>
          </DialogHeader>
          
          <div className="space-y-6">
            {/* Header Stats */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div 
                data-testid="demo-stat-income"
                className="bg-gradient-to-r from-blue-50 to-blue-100 p-4 rounded-lg border border-blue-200 transition-all duration-300 ease-out hover:-translate-y-1 hover:shadow-lg hover:shadow-blue-200/50 cursor-pointer"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-blue-800">This Month</p>
                    <p className="text-2xl font-bold text-blue-900">£2,450</p>
                  </div>
                  <DollarSign className="h-8 w-8 text-blue-600" />
                </div>
              </div>
              
              <div 
                data-testid="demo-stat-gigs"
                className="bg-gradient-to-r from-green-50 to-green-100 p-4 rounded-lg border border-green-200 transition-all duration-300 ease-out hover:-translate-y-1 hover:shadow-lg hover:shadow-green-200/50 cursor-pointer"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-green-800">Upcoming Gigs</p>
                    <p className="text-2xl font-bold text-green-900">8</p>
                  </div>
                  <Calendar className="h-8 w-8 text-green-600" />
                </div>
              </div>
              
              <div 
                data-testid="demo-stat-expenses"
                className="bg-gradient-to-r from-orange-50 to-orange-100 p-4 rounded-lg border border-orange-200 transition-all duration-300 ease-out hover:-translate-y-1 hover:shadow-lg hover:shadow-orange-200/50 cursor-pointer"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-orange-800">Expenses</p>
                    <p className="text-2xl font-bold text-orange-900">£380</p>
                  </div>
                  <Receipt className="h-8 w-8 text-orange-600" />
                </div>
              </div>
              
              <div 
                data-testid="demo-stat-profit"
                className="bg-gradient-to-r from-purple-50 to-purple-100 p-4 rounded-lg border border-purple-200 transition-all duration-300 ease-out hover:-translate-y-1 hover:shadow-lg hover:shadow-purple-200/50 cursor-pointer"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-purple-800">Net Profit</p>
                    <p className="text-2xl font-bold text-purple-900">£2,070</p>
                  </div>
                  <LineChart className="h-8 w-8 text-purple-600" />
                </div>
              </div>
            </div>

            {/* Main Dashboard Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Upcoming Gigs */}
              <div className="bg-white border border-gray-200 rounded-lg p-6">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-semibold text-gray-900">Upcoming Gigs</h3>
                  <span className="text-sm text-gray-500">December 2024</span>
                </div>
                
                <div className="space-y-3">
                  <div 
                    data-testid="demo-gig-jazz"
                    className="flex items-center justify-between p-3 bg-blue-50 border border-blue-200 rounded-lg transition-all duration-300 ease-out hover:-translate-y-1 hover:shadow-md hover:shadow-blue-200/50 cursor-pointer group"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-3 h-3 bg-blue-500 rounded-full transition-transform duration-300 group-hover:scale-125"></div>
                      <div>
                        <p className="font-medium text-gray-900">Jazz Night at Blue Note</p>
                        <p className="text-sm text-gray-600">Dec 15 • 8:00 PM • London</p>
                      </div>
                    </div>
                    <span className="text-sm font-semibold text-green-700">£450</span>
                  </div>
                  
                  <div 
                    data-testid="demo-gig-wedding"
                    className="flex items-center justify-between p-3 bg-amber-50 border border-amber-200 rounded-lg transition-all duration-300 ease-out hover:-translate-y-1 hover:shadow-md hover:shadow-amber-200/50 cursor-pointer group"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-3 h-3 bg-amber-500 rounded-full transition-transform duration-300 group-hover:scale-125"></div>
                      <div>
                        <p className="font-medium text-gray-900">Wedding Reception</p>
                        <p className="text-sm text-gray-600">Dec 18 • 7:00 PM • Brighton</p>
                      </div>
                    </div>
                    <span className="text-sm font-semibold text-green-700">£800</span>
                  </div>
                  
                  <div 
                    data-testid="demo-gig-corporate"
                    className="flex items-center justify-between p-3 bg-purple-50 border border-purple-200 rounded-lg transition-all duration-300 ease-out hover:-translate-y-1 hover:shadow-md hover:shadow-purple-200/50 cursor-pointer group"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-3 h-3 bg-purple-500 rounded-full transition-transform duration-300 group-hover:scale-125"></div>
                      <div>
                        <p className="font-medium text-gray-900">Corporate Event</p>
                        <p className="text-sm text-gray-600">Dec 22 • 6:30 PM • Manchester</p>
                      </div>
                    </div>
                    <span className="text-sm font-semibold text-green-700">£650</span>
                  </div>
                </div>
              </div>

              {/* Recent Expenses */}
              <div className="bg-white border border-gray-200 rounded-lg p-6">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-semibold text-gray-900">Recent Expenses</h3>
                  <span className="text-sm text-gray-500">This week</span>
                </div>
                
                <div className="space-y-3">
                  <div 
                    data-testid="demo-expense-fuel"
                    className="flex items-center justify-between p-3 bg-red-50 border border-red-200 rounded-lg transition-all duration-300 ease-out hover:-translate-y-1 hover:shadow-md hover:shadow-red-200/50 cursor-pointer group"
                  >
                    <div className="flex items-center gap-3">
                      <div className="bg-red-100 p-2 rounded-full transition-transform duration-300 group-hover:scale-110">
                        <Scan className="h-4 w-4 text-red-600" />
                      </div>
                      <div>
                        <p className="font-medium text-gray-900">Fuel - Travel to Brighton</p>
                        <p className="text-sm text-gray-600">Dec 10 • Transport</p>
                      </div>
                    </div>
                    <span className="text-sm font-semibold text-red-700">-£45</span>
                  </div>
                  
                  <div 
                    data-testid="demo-expense-cable"
                    className="flex items-center justify-between p-3 bg-orange-50 border border-orange-200 rounded-lg transition-all duration-300 ease-out hover:-translate-y-1 hover:shadow-md hover:shadow-orange-200/50 cursor-pointer group"
                  >
                    <div className="flex items-center gap-3">
                      <div className="bg-orange-100 p-2 rounded-full transition-transform duration-300 group-hover:scale-110">
                        <Mic2 className="h-4 w-4 text-orange-600" />
                      </div>
                      <div>
                        <p className="font-medium text-gray-900">XLR Cable</p>
                        <p className="text-sm text-gray-600">Dec 8 • Equipment</p>
                      </div>
                    </div>
                    <span className="text-sm font-semibold text-red-700">-£25</span>
                  </div>
                  
                  <div 
                    data-testid="demo-expense-music"
                    className="flex items-center justify-between p-3 bg-yellow-50 border border-yellow-200 rounded-lg transition-all duration-300 ease-out hover:-translate-y-1 hover:shadow-md hover:shadow-yellow-200/50 cursor-pointer group"
                  >
                    <div className="flex items-center gap-3">
                      <div className="bg-yellow-100 p-2 rounded-full transition-transform duration-300 group-hover:scale-110">
                        <FileText className="h-4 w-4 text-yellow-600" />
                      </div>
                      <div>
                        <p className="font-medium text-gray-900">Sheet Music</p>
                        <p className="text-sm text-gray-600">Dec 7 • Materials</p>
                      </div>
                    </div>
                    <span className="text-sm font-semibold text-red-700">-£12</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Quick Actions */}
            <div className="bg-gradient-to-r from-neutral-50 to-gray-50 p-6 rounded-lg border border-gray-200">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Quick Actions</h3>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                <Button 
                  variant="outline" 
                  data-testid="demo-action-add-gig"
                  className="flex items-center gap-2 h-auto p-4 flex-col transition-all duration-300 ease-out hover:-translate-y-1 hover:shadow-md hover:border-blue-400"
                >
                  <CalendarCheck2 className="h-5 w-5 text-blue-600" />
                  <span className="text-sm">Add Gig</span>
                </Button>
                <Button 
                  variant="outline" 
                  data-testid="demo-action-add-expense"
                  className="flex items-center gap-2 h-auto p-4 flex-col transition-all duration-300 ease-out hover:-translate-y-1 hover:shadow-md hover:border-orange-400"
                >
                  <ReceiptText className="h-5 w-5 text-orange-600" />
                  <span className="text-sm">Add Expense</span>
                </Button>
                <Button 
                  variant="outline" 
                  data-testid="demo-action-create-invoice"
                  className="flex items-center gap-2 h-auto p-4 flex-col transition-all duration-300 ease-out hover:-translate-y-1 hover:shadow-md hover:border-green-400"
                >
                  <CreditCard className="h-5 w-5 text-green-600" />
                  <span className="text-sm">Create Invoice</span>
                </Button>
                <Button 
                  variant="outline" 
                  data-testid="demo-action-view-reports"
                  className="flex items-center gap-2 h-auto p-4 flex-col transition-all duration-300 ease-out hover:-translate-y-1 hover:shadow-md hover:border-purple-400"
                >
                  <LineChart className="h-5 w-5 text-purple-600" />
                  <span className="text-sm">View Reports</span>
                </Button>
              </div>
            </div>

            {/* Call to Action */}
            <div className="bg-gradient-to-r from-neutral-800 to-neutral-900 p-6 rounded-lg text-center text-white">
              <h3 className="text-xl font-semibold mb-2">Ready to Get Started?</h3>
              <p className="text-neutral-300 mb-4">Join the waitlist to get early access to JamJar Pro</p>
              <Button 
                onClick={() => {
                  setIsDashboardPreviewOpen(false);
                  setIsModalOpen(true);
                }}
                data-testid="demo-modal-join-waitlist-cta"
                className="bg-white text-neutral-900 hover:bg-gray-100 transition-all duration-300 ease-out hover:scale-105"
              >
                Join Waitlist Now
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
    </>
  );
}