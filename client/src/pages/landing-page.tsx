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
  DollarSign,
  PoundSterling,
  AlertTriangle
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
      <section className="relative w-full sm:px-4 md:px-6 max-w-6xl mt-8 mr-auto mb-0 ml-auto px-4">
        <div className="relative w-full rounded-[32px] overflow-hidden">
          {/* Concert background */}
          <div
            className="absolute inset-0 bg-cover bg-center bg-no-repeat"
            style={{ backgroundImage: `url(${concertStageImage})` }}
          />
          {/* Dark overlay */}
          <div className="absolute inset-0" style={{ background: 'rgba(0,0,0,0.68)' }} />

          {/* Content */}
          <div className="relative z-10 px-6 sm:px-10 md:px-14 pt-8 pb-16">
            {/* Nav */}
            <header className="flex gap-4 w-full mb-16 items-center justify-between">
              <div className="flex items-center">
                <img src="/jamjarpro-logo.png" alt="JamJar Pro" className="h-8 w-auto brightness-0 invert" />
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
                Stop chasing payments.<br />Start playing music.
              </h1>
              <p className="mt-6 text-base sm:text-lg text-white/65 max-w-xl mx-auto leading-relaxed">
                JamJar Pro handles the gig admin that keeps you up at night — invoices, receipts, tax, and expenses — so you can focus on the music.
              </p>

              {/* Email form */}
              <form onSubmit={handleHeroWaitlistSubmit} className="flex items-center gap-2 max-w-sm mx-auto mt-8">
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
                  className="bg-zinc-700/80 hover:bg-zinc-600/80 text-white rounded-full px-5 py-3 text-sm font-medium h-auto whitespace-nowrap border border-white/10 backdrop-blur-sm disabled:opacity-40"
                >
                  {isSubmitting ? 'Joining...' : 'Get early access →'}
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

      {/* Preview Panel */}
      <section id="preview" className="relative w-full sm:px-4 md:px-6 max-w-6xl mt-4 mr-auto mb-0 ml-auto px-4">
        <div className="sm:p-8 relative overflow-hidden bg-zinc-900 border-zinc-800 border rounded-3xl pt-6 pr-6 pb-6 pl-6">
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
                          <span className="text-sm font-normal text-gray-400">Online payments</span>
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

                  <div className="mt-12 relative">
                    <svg viewBox="0 0 700 320" className="w-full h-auto">
                      <defs>
                        <filter id="dotGlow">
                          <feGaussianBlur stdDeviation="2" result="coloredBlur"/>
                          <feMerge>
                            <feMergeNode in="coloredBlur"/>
                            <feMergeNode in="SourceGraphic"/>
                          </feMerge>
                        </filter>
                      </defs>

                      {/* Guitar strings - horizontal lines */}
                      <line x1="0" y1="80" x2="700" y2="80" stroke="#52525b" strokeWidth="1" />
                      <line x1="0" y1="120" x2="700" y2="120" stroke="#52525b" strokeWidth="1" />
                      <line x1="0" y1="160" x2="700" y2="160" stroke="#71717a" strokeWidth="1.5" />
                      <line x1="0" y1="200" x2="700" y2="200" stroke="#71717a" strokeWidth="1.5" />
                      <line x1="0" y1="240" x2="700" y2="240" stroke="#52525b" strokeWidth="1" />

                      {/* Frets - vertical lines */}
                      <line x1="80" y1="60" x2="80" y2="260" stroke="#3f3f46" strokeWidth="1" />
                      <line x1="200" y1="60" x2="200" y2="260" stroke="#3f3f46" strokeWidth="1" />
                      <line x1="320" y1="60" x2="320" y2="260" stroke="#3f3f46" strokeWidth="1" />
                      <line x1="440" y1="60" x2="440" y2="260" stroke="#3f3f46" strokeWidth="1" />
                      <line x1="560" y1="60" x2="560" y2="260" stroke="#3f3f46" strokeWidth="1" />
                      <line x1="680" y1="60" x2="680" y2="260" stroke="#3f3f46" strokeWidth="1" />

                      {/* Flowing connection path - curves up and down between strings */}
                      <path 
                        d="M 80 240 
                           C 120 240, 140 200, 200 200 
                           C 260 200, 280 120, 320 120 
                           C 360 120, 380 160, 440 160 
                           C 500 160, 520 80, 560 80"
                        stroke="#fafafa" 
                        strokeWidth="2.5" 
                        fill="none"
                        strokeLinecap="round"
                      />

                      {/* Step 1 - Log your gig (bottom string) */}
                      <circle cx="80" cy="240" r="6" fill="#3f3f46" stroke="#52525b" strokeWidth="1" />
                      <circle cx="80" cy="240" r="10" fill="hsl(var(--primary))" filter="url(#dotGlow)" />

                      {/* Step 2 - Track expenses */}
                      <circle cx="200" cy="200" r="10" fill="hsl(var(--primary))" filter="url(#dotGlow)" />

                      {/* Step 3 - Send invoice (center emphasis) */}
                      <circle cx="320" cy="120" r="12" fill="hsl(var(--primary))" filter="url(#dotGlow)" />

                      {/* Step 4 - Get paid online */}
                      <circle cx="440" cy="160" r="10" fill="hsl(var(--primary))" filter="url(#dotGlow)" />

                      {/* Step 5 - View insights (top string) */}
                      <circle cx="560" cy="80" r="10" fill="hsl(var(--primary))" filter="url(#dotGlow)" />

                      {/* Labels - positioned above or below dots */}
                      <text x="80" y="275" textAnchor="middle" fontSize="12" fontWeight="600" fill="#fafafa">Log your gig</text>
                      <text x="80" y="290" textAnchor="middle" fontSize="10" fill="#a1a1aa">Venue, date, rate</text>

                      <text x="200" y="230" textAnchor="middle" fontSize="12" fontWeight="600" fill="#fafafa">Track expenses</text>
                      <text x="200" y="245" textAnchor="middle" fontSize="10" fill="#a1a1aa">Snap, categorize</text>

                      <text x="320" y="90" textAnchor="middle" fontSize="12" fontWeight="600" fill="#fafafa">Send invoice</text>
                      <text x="320" y="105" textAnchor="middle" fontSize="10" fill="#a1a1aa">One-click send</text>

                      <text x="440" y="190" textAnchor="middle" fontSize="12" fontWeight="600" fill="#fafafa">Get paid online</text>
                      <text x="440" y="205" textAnchor="middle" fontSize="10" fill="#a1a1aa">Stripe payment</text>

                      <text x="560" y="55" textAnchor="middle" fontSize="12" fontWeight="600" fill="#fafafa">View insights</text>
                      <text x="560" y="70" textAnchor="middle" fontSize="10" fill="#a1a1aa">Income & taxes</text>
                    </svg>

                    <Button 
                      onClick={handleTryDashboard}
                      data-testid="preview-live-demo-button"
                      className="mt-6 inline-flex items-center gap-2 h-10 px-4 rounded-full bg-zinc-100 text-zinc-900 text-sm font-normal hover:bg-zinc-200 transition"
                    >
                      Live demo
                      <span className="inline-flex h-2 w-2 rounded-full bg-zinc-900"></span>
                    </Button>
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
                      <div 
                        className="absolute inset-0 bg-center hover:scale-105 transition-transform duration-500 bg-cover"
                        style={{ backgroundImage: `url(${concertStageImage})` }}
                      ></div>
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

                    {/* Real Dashboard Preview Screenshot */}
                    <div className="mt-12 relative overflow-hidden rounded-lg">
                      <img 
                        src="/demo-dashboard-glimpse.png" 
                        alt="JamJar Pro Dashboard - Quick overview of gigs, income, and expenses"
                        className="w-full h-auto rounded-lg shadow-lg"
                        loading="lazy"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-zinc-900/30 to-transparent pointer-events-none"></div>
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
            </div>
      </section>

      {/* Pain Points Section */}
      <section id="painpoints" className="py-20 bg-white pt-[60px] pb-[60px]">
        <div className="container mx-auto px-4">
          <div className="flex flex-col md:flex-row items-center gap-12 md:gap-16">
            {/* Left: Copy Column */}
            <div className="flex-1 min-w-0">
              <span className="inline-block text-xs font-semibold tracking-widest uppercase text-violet-600 mb-4">
                The Problem
              </span>
              <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-5 leading-tight">
                Musicians shouldn't need an accountant to get paid.
              </h2>
              <p className="text-lg text-gray-600 mb-8">
                You're brilliant at your craft — but keeping track of gig money, invoices, and tax is a full-time job you never signed up for.
              </p>
              <div className="flex flex-wrap gap-3">
                <span className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-violet-50 text-violet-700 text-sm font-medium">
                  <Receipt className="h-4 w-4" />
                  Receipts everywhere
                </span>
                <span className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-amber-50 text-amber-700 text-sm font-medium">
                  <Clock className="h-4 w-4" />
                  Late payments
                </span>
                <span className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-red-50 text-red-700 text-sm font-medium">
                  <AlertTriangle className="h-4 w-4" />
                  Tax panic
                </span>
              </div>
            </div>

            {/* Right: Gradient Visual Card */}
            <div className="flex-1 min-w-0 flex justify-center">
              <div
                className="w-full max-w-sm rounded-3xl p-8 flex flex-col gap-4"
                style={{ background: "linear-gradient(135deg, #ede9fe 0%, #fce7f3 50%, #fef3c7 100%)" }}
              >
                {/* Floating card 1 */}
                <div className="bg-white rounded-2xl px-5 py-4 flex items-center gap-4 shadow-sm">
                  <div className="flex-shrink-0 w-10 h-10 rounded-xl bg-red-50 flex items-center justify-center">
                    <Receipt className="h-5 w-5 text-red-500" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-gray-800">Receipt from last gig</p>
                    <p className="text-xs text-gray-400">Untracked · £45.00</p>
                  </div>
                </div>

                {/* Floating card 2 */}
                <div className="bg-white rounded-2xl px-5 py-4 flex items-center gap-4 shadow-sm">
                  <div className="flex-shrink-0 w-10 h-10 rounded-xl bg-amber-50 flex items-center justify-center">
                    <Clock className="h-5 w-5 text-amber-500" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-gray-800">Invoice overdue — 23 days</p>
                    <p className="text-xs text-gray-400">The Jazz Lounge · £200.00</p>
                  </div>
                </div>

                {/* Floating card 3 */}
                <div className="bg-white rounded-2xl px-5 py-4 flex items-center gap-4 shadow-sm">
                  <div className="flex-shrink-0 w-10 h-10 rounded-xl bg-blue-50 flex items-center justify-center">
                    <DollarSign className="h-5 w-5 text-blue-500" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-gray-800">What did I earn in March?</p>
                    <p className="text-xs text-gray-400">No idea · Check your notes?</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="py-20 bg-neutral-50">
        <div className="container mx-auto px-4">

          {/* Stat Cards Row */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-16">
            {/* Stat 1 */}
            <div className="bg-white rounded-2xl p-8 shadow-sm">
              <div className="flex items-start gap-4 mb-3">
                <div className="bg-violet-100 p-2 rounded-lg flex-shrink-0">
                  <DollarSign className="h-5 w-5 text-violet-500" />
                </div>
                <span className="text-5xl font-extrabold text-gray-900">75%</span>
              </div>
              <p className="text-gray-700 font-medium mb-1">of self-employed musicians don't use accounting software</p>
              <p className="text-gray-400 text-sm">Pirate.com, 2024</p>
            </div>

            {/* Stat 2 */}
            <div className="bg-white rounded-2xl p-8 shadow-sm">
              <div className="flex items-start gap-4 mb-3">
                <div className="bg-violet-100 p-2 rounded-lg flex-shrink-0">
                  <PoundSterling className="h-5 w-5 text-violet-500" />
                </div>
                <span className="text-5xl font-extrabold text-gray-900">50%</span>
              </div>
              <p className="text-gray-700 font-medium mb-1">of music artists overpay tax due to unclaimed deductions</p>
              <p className="text-gray-400 text-sm">Pirate.com, 2024</p>
            </div>

            {/* Stat 3 */}
            <div className="bg-white rounded-2xl p-8 shadow-sm">
              <div className="flex items-start gap-4 mb-3">
                <div className="bg-orange-100 p-2 rounded-lg flex-shrink-0">
                  <Clock className="h-5 w-5 text-orange-400" />
                </div>
                <span className="text-5xl font-extrabold text-gray-900">48%</span>
              </div>
              <p className="text-gray-700 font-medium mb-1">of musicians say expenses are their biggest tax return hurdle</p>
              <p className="text-gray-400 text-sm">Encore Musicians, 2024</p>
            </div>
          </div>

          {/* Two-column "The Fix" block */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-12 items-center">
            {/* Left: Mock financial summary card */}
            <div className="rounded-3xl p-8" style={{ background: "linear-gradient(135deg, #e0faf4 0%, #f8fffe 60%, #ffffff 100%)" }}>
              <div className="bg-white rounded-2xl p-6 shadow-sm max-w-sm mx-auto">
                <div className="flex items-center justify-between mb-5">
                  <span className="font-semibold text-gray-900">This month</span>
                  <span className="text-green-500 text-sm font-medium">+12% vs last month</span>
                </div>

                {/* Gig income row */}
                <div className="mb-4">
                  <div className="flex justify-between mb-1">
                    <span className="text-gray-600 text-sm">Gig income</span>
                    <span className="font-semibold text-gray-900 text-sm">£2,340</span>
                  </div>
                  <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                    <div className="h-full bg-violet-500 rounded-full" style={{ width: "78%" }} />
                  </div>
                </div>

                {/* Expenses tracked row */}
                <div className="mb-4">
                  <div className="flex justify-between mb-1">
                    <span className="text-gray-600 text-sm">Expenses tracked</span>
                    <span className="font-semibold text-gray-900 text-sm">£680</span>
                  </div>
                  <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                    <div className="h-full bg-green-400 rounded-full" style={{ width: "45%" }} />
                  </div>
                </div>

                {/* Tax set aside row */}
                <div>
                  <div className="flex justify-between mb-1">
                    <span className="text-gray-600 text-sm">Tax set aside</span>
                    <span className="font-semibold text-gray-900 text-sm">£468</span>
                  </div>
                  <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                    <div className="h-full bg-blue-400 rounded-full" style={{ width: "32%" }} />
                  </div>
                </div>
              </div>
            </div>

            {/* Right: Headline + CTA */}
            <div>
              <p className="text-green-600 text-sm font-semibold uppercase tracking-wider mb-3">THE FIX</p>
              <h2 className="text-4xl md:text-5xl font-extrabold text-gray-900 leading-tight mb-5">
                One app. Total clarity. Zero stress.
              </h2>
              <p className="text-gray-600 text-lg mb-8">
                JamJar tracks your gigs, invoices, receipts, and tax — automatically. So you always know what you've earned, what you're owed, and what to set aside.
              </p>
              <Button
                onClick={() => setIsModalOpen(true)}
                className="inline-flex items-center gap-2 bg-gray-900 text-white px-7 py-3 rounded-full font-semibold hover:bg-gray-800 transition-colors"
              >
                Join the waitlist <ArrowRight className="h-4 w-4" />
              </Button>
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