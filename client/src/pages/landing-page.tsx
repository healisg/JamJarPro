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
                    <svg viewBox="0 0 600 260" className="w-full h-auto">
                      <defs>
                        <filter id="fretGlow">
                          <feGaussianBlur stdDeviation="3" result="coloredBlur"/>
                          <feMerge>
                            <feMergeNode in="coloredBlur"/>
                            <feMergeNode in="SourceGraphic"/>
                          </feMerge>
                        </filter>
                        <linearGradient id="stringGradient" x1="0%" y1="0%" x2="100%" y2="0%">
                          <stop offset="0%" stopColor="#a1a1aa" stopOpacity="0.3" />
                          <stop offset="50%" stopColor="#a1a1aa" stopOpacity="0.6" />
                          <stop offset="100%" stopColor="#a1a1aa" stopOpacity="0.3" />
                        </linearGradient>
                      </defs>

                      {/* Guitar neck background */}
                      <rect x="30" y="30" width="540" height="200" rx="8" fill="#1c1917" stroke="#27272a" strokeWidth="1" />

                      {/* Fret markers (the decorative dots on frets 3, 5, 7, 9, 12) */}
                      <circle cx="150" cy="130" r="6" fill="#3f3f46" opacity="0.5" />
                      <circle cx="270" cy="130" r="6" fill="#3f3f46" opacity="0.5" />
                      <circle cx="390" cy="130" r="6" fill="#3f3f46" opacity="0.5" />
                      <circle cx="480" cy="115" r="4" fill="#3f3f46" opacity="0.5" />
                      <circle cx="480" cy="145" r="4" fill="#3f3f46" opacity="0.5" />

                      {/* Frets (vertical lines) */}
                      <line x1="90" y1="40" x2="90" y2="220" stroke="#52525b" strokeWidth="2" />
                      <line x1="150" y1="40" x2="150" y2="220" stroke="#52525b" strokeWidth="2" />
                      <line x1="210" y1="40" x2="210" y2="220" stroke="#52525b" strokeWidth="2" />
                      <line x1="270" y1="40" x2="270" y2="220" stroke="#52525b" strokeWidth="2" />
                      <line x1="330" y1="40" x2="330" y2="220" stroke="#52525b" strokeWidth="2" />
                      <line x1="390" y1="40" x2="390" y2="220" stroke="#52525b" strokeWidth="2" />
                      <line x1="450" y1="40" x2="450" y2="220" stroke="#52525b" strokeWidth="2" />
                      <line x1="510" y1="40" x2="510" y2="220" stroke="#52525b" strokeWidth="2" />

                      {/* Guitar strings (6 horizontal lines) */}
                      <line x1="40" y1="55" x2="560" y2="55" stroke="url(#stringGradient)" strokeWidth="1" />
                      <line x1="40" y1="88" x2="560" y2="88" stroke="url(#stringGradient)" strokeWidth="1.5" />
                      <line x1="40" y1="121" x2="560" y2="121" stroke="url(#stringGradient)" strokeWidth="2" />
                      <line x1="40" y1="154" x2="560" y2="154" stroke="url(#stringGradient)" strokeWidth="2" />
                      <line x1="40" y1="187" x2="560" y2="187" stroke="url(#stringGradient)" strokeWidth="1.5" />
                      <line x1="40" y1="220" x2="560" y2="220" stroke="url(#stringGradient)" strokeWidth="1" />

                      {/* Step 1 - Log your gig (String 1, Fret 2) */}
                      <g filter="url(#fretGlow)">
                        <circle cx="120" cy="55" r="12" fill="hsl(var(--primary))" />
                        <circle cx="120" cy="55" r="6" fill="white" opacity="0.9" />
                      </g>
                      <text x="135" y="52" fontSize="13" fontWeight="600" fill="#fafafa">Log your gig</text>
                      <text x="135" y="67" fontSize="10" fill="#a1a1aa">Venue, date, rate</text>

                      {/* Step 2 - Track expenses (String 2, Fret 3) */}
                      <g filter="url(#fretGlow)">
                        <circle cx="180" cy="88" r="12" fill="hsl(var(--primary))" />
                        <circle cx="180" cy="88" r="6" fill="white" opacity="0.9" />
                      </g>
                      <text x="195" y="85" fontSize="13" fontWeight="600" fill="#fafafa">Track expenses</text>
                      <text x="195" y="100" fontSize="10" fill="#a1a1aa">Snap, categorize</text>

                      {/* Step 3 - Send invoice (String 3, Fret 5 - center) */}
                      <g filter="url(#fretGlow)">
                        <circle cx="300" cy="121" r="14" fill="hsl(var(--primary))" />
                        <circle cx="300" cy="121" r="7" fill="white" opacity="0.95" />
                      </g>
                      <text x="320" y="118" fontSize="13" fontWeight="600" fill="#fafafa">Send invoice</text>
                      <text x="320" y="133" fontSize="10" fill="#a1a1aa">One-click send</text>

                      {/* Step 4 - Get paid online (String 4, Fret 6) */}
                      <g filter="url(#fretGlow)">
                        <circle cx="360" cy="154" r="12" fill="hsl(var(--primary))" />
                        <circle cx="360" cy="154" r="6" fill="white" opacity="0.9" />
                      </g>
                      <text x="375" y="151" fontSize="13" fontWeight="600" fill="#fafafa">Get paid online</text>
                      <text x="375" y="166" fontSize="10" fill="#a1a1aa">Stripe payment</text>

                      {/* Step 5 - View insights (String 5, Fret 8) */}
                      <g filter="url(#fretGlow)">
                        <circle cx="480" cy="187" r="12" fill="hsl(var(--primary))" />
                        <circle cx="480" cy="187" r="6" fill="white" opacity="0.9" />
                      </g>
                      <text x="495" y="184" fontSize="13" fontWeight="600" fill="#fafafa">View insights</text>
                      <text x="495" y="199" fontSize="10" fill="#a1a1aa">Income & taxes</text>

                      {/* Connecting path through the frets (like playing a chord progression) */}
                      <path 
                        d="M 120 55 L 180 88 L 300 121 L 360 154 L 480 187" 
                        stroke="hsl(var(--primary))" 
                        strokeWidth="2" 
                        strokeOpacity="0.4"
                        strokeDasharray="6,4"
                        fill="none" 
                      />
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