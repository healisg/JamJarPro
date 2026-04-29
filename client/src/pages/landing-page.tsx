import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { SuccessNotification } from "@/components/ui/success-notification";
import { analytics } from "@/lib/analytics";
import { 
  TrendingUp,
  Users,
  Receipt,
  Calendar,
  ArrowRight,
  Clock,
  DollarSign,
  PoundSterling,
  AlertTriangle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { DemoDashboard } from "@/components/demo-dashboard";


export default function LandingPage() {
  const [, setLocation] = useLocation();
  const [showNotification, setShowNotification] = useState(false);
  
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

      {/* Hero — Album Cover */}
      <section
        className="relative w-full overflow-hidden"
        style={{
          background:
            "radial-gradient(ellipse at 30% 40%, #14101a 0%, #0a0a0f 60%, #050507 100%)",
        }}
      >
        {/* Cardboard grain */}
        <div
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none opacity-[0.06] mix-blend-overlay z-0"
          style={{
            backgroundImage:
              'url("data:image/svg+xml,%3Csvg viewBox=%220 0 400 400%22 xmlns=%22http://www.w3.org/2000/svg%22%3E%3Cfilter id=%22n%22%3E%3CfeTurbulence type=%22fractalNoise%22 baseFrequency=%220.85%22 numOctaves=%222%22 stitchTiles=%22stitch%22/%3E%3C/filter%3E%3Crect width=%22100%25%22 height=%22100%25%22 filter=%22url(%23n)%22/%3E%3C/svg%3E")',
          }}
        />
        {/* Soft warm glow behind sleeve */}
        <div
          aria-hidden="true"
          className="absolute -left-32 top-1/3 w-[600px] h-[600px] rounded-full pointer-events-none z-0"
          style={{
            background:
              "radial-gradient(circle, rgba(245,158,11,0.18) 0%, rgba(245,158,11,0) 60%)",
            filter: "blur(40px)",
          }}
        />

        {/* Top nav strip */}
        <header className="relative z-30 flex items-center justify-between px-6 md:px-14 lg:px-20 pt-8 max-w-[1400px] mx-auto">
          <img
            src="/jjp-logo-horizontal-white.png"
            alt="JamJar Pro"
            className="h-6 w-auto"
          />
          <nav className="flex items-center gap-3 md:gap-7">
            <a
              href="#painpoints"
              className="hidden md:inline text-sm text-[#f5f5dc]/60 hover:text-amber-400 transition-colors"
            >
              Why JamJar
            </a>
            <a
              href="#preview"
              className="hidden md:inline text-sm text-[#f5f5dc]/60 hover:text-amber-400 transition-colors"
            >
              Preview
            </a>
            <a
              href="#features"
              className="hidden md:inline text-sm text-[#f5f5dc]/60 hover:text-amber-400 transition-colors"
            >
              Features
            </a>
            <a
              href="/auth"
              className="text-sm text-[#f5f5dc]/60 hover:text-amber-400 transition-colors"
            >
              Login
            </a>
            <button
              onClick={handleGetStarted}
              data-testid="hero-nav-cta"
              className="text-sm text-[#f5f5dc] border border-white/20 px-4 py-1.5 rounded-full hover:bg-white/5 transition-colors"
            >
              Get early access
            </button>
          </nav>
        </header>

        {/* Main composition */}
        <div className="relative z-10 grid grid-cols-1 lg:grid-cols-[1.05fr_1fr] gap-10 lg:gap-16 px-6 md:px-14 lg:px-20 pt-12 lg:pt-16 pb-16 max-w-[1400px] mx-auto">
          {/* LEFT: Sleeve + vinyl */}
          <div className="relative flex items-center justify-center min-h-[480px] sm:min-h-[560px] lg:min-h-[680px] mt-6 sm:mt-10 lg:mt-16">
            {/* Vinyl record peeking out from behind sleeve */}
            <div
              aria-hidden="true"
              className="absolute top-[10%] left-1/2 z-10 w-[78%] aspect-square rounded-full"
              style={{
                transform: "translate(-38%, -42%)",
                background:
                  "radial-gradient(circle at center, #f59e0b 0%, #f59e0b 6%, #1a120a 7%, #1a120a 8%, #2a2118 9%, #1c150f 100%)",
                boxShadow:
                  "0 0 80px 8px rgba(245, 158, 11, 0.12), 0 30px 60px -20px rgba(0,0,0,0.9), inset 0 0 0 1px rgba(245, 200, 130, 0.22), inset 0 0 40px rgba(0,0,0,0.45)",
              }}
            >
              <div
                className="absolute inset-0 rounded-full"
                style={{
                  background:
                    "repeating-radial-gradient(circle at center, transparent 0px, transparent 2px, rgba(245, 215, 175, 0.08) 2px, rgba(245, 215, 175, 0.08) 3px)",
                }}
              />
              <div
                className="absolute inset-0 rounded-full pointer-events-none"
                style={{
                  background:
                    "conic-gradient(from 200deg, transparent 0deg, rgba(255, 220, 170, 0.18) 25deg, rgba(255, 220, 170, 0.06) 55deg, transparent 80deg, transparent 360deg)",
                  mixBlendMode: "screen",
                }}
              />
              <div className="absolute inset-0 flex items-center justify-center">
                <div className="w-[32%] aspect-square rounded-full bg-amber-500 flex items-center justify-center shadow-inner ring-1 ring-amber-300/40">
                  <span className="font-display text-[10px] text-zinc-950 tracking-[0.3em]">
                    JJP
                  </span>
                </div>
              </div>
            </div>

            {/* Album sleeve */}
            <div
              className="relative z-20 w-full max-w-[520px] aspect-square"
              style={{
                transform: "rotate(-1.5deg)",
                filter:
                  "drop-shadow(0 50px 60px rgba(0,0,0,0.7)) drop-shadow(0 20px 25px rgba(0,0,0,0.5))",
              }}
            >
              <div
                className="absolute inset-0 rounded-[2px]"
                style={{
                  background: "#1a1410",
                  boxShadow:
                    "inset 0 0 0 1px rgba(255,255,255,0.06), inset 0 0 30px rgba(0,0,0,0.6)",
                }}
              >
                <div
                  className="absolute inset-[10px] overflow-hidden rounded-[1px]"
                  style={{ background: "#0a0805" }}
                >
                  <img
                    src="/images/album-hero.png"
                    alt="A vintage amplifier on a darkened stage"
                    className="absolute inset-0 w-full h-full object-cover"
                    loading="eager"
                    style={{
                      filter:
                        "contrast(1.15) saturate(0.95) sepia(0.08) brightness(0.95)",
                    }}
                  />
                  <div
                    className="absolute inset-0 pointer-events-none opacity-[0.12] mix-blend-overlay"
                    style={{
                      backgroundImage:
                        'url("data:image/svg+xml,%3Csvg viewBox=%220 0 200 200%22 xmlns=%22http://www.w3.org/2000/svg%22%3E%3Cfilter id=%22n%22%3E%3CfeTurbulence type=%22fractalNoise%22 baseFrequency=%221.2%22 numOctaves=%222%22 stitchTiles=%22stitch%22/%3E%3C/filter%3E%3Crect width=%22100%25%22 height=%22100%25%22 filter=%22url(%23n)%22/%3E%3C/svg%3E")',
                    }}
                  />
                  <div
                    className="absolute inset-0 pointer-events-none"
                    style={{
                      background:
                        "radial-gradient(ellipse at center, transparent 40%, rgba(0,0,0,0.55) 100%)",
                    }}
                  />
                  <div
                    className="absolute inset-x-0 bottom-0 h-[42%] pointer-events-none"
                    style={{
                      background:
                        "linear-gradient(to top, rgba(5,3,1,0.92) 0%, rgba(5,3,1,0.78) 35%, rgba(5,3,1,0.4) 70%, rgba(5,3,1,0) 100%)",
                    }}
                  />

                  {/* Cover top strip */}
                  <div className="absolute top-0 left-0 right-0 px-6 pt-5 flex items-start justify-between z-10">
                    <div>
                      <p className="font-display text-[11px] text-[#f5f5dc] tracking-[0.5em] uppercase">
                        JamJar Pro
                      </p>
                      <p className="text-[8px] text-[#f5f5dc]/50 tracking-[0.4em] uppercase mt-0.5 font-mono">
                        A working musician's record
                      </p>
                    </div>
                    <p className="text-[8px] text-[#f5f5dc]/60 tracking-[0.3em] font-mono">
                      JJP-001
                    </p>
                  </div>

                  {/* Cover bottom — album title */}
                  <div className="absolute bottom-0 left-0 right-0 px-6 pb-6 z-10">
                    <div className="border-t border-[#f5f5dc]/20 pt-3 flex items-end justify-between gap-4">
                      <div>
                        <p className="text-[8px] text-amber-400/80 tracking-[0.4em] uppercase font-mono mb-1">
                          Vol. 01
                        </p>
                        <h2 className="font-display italic text-[#f5f5dc] text-2xl md:text-[28px] leading-none">
                          Leave nothing
                          <br />
                          on the table.
                        </h2>
                      </div>
                      <p className="text-[7px] text-[#f5f5dc]/40 tracking-[0.3em] font-mono whitespace-nowrap pb-1">
                        33⅓ RPM · STEREO
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* RIGHT: Back-cover content */}
          <div className="relative flex flex-col justify-center pt-4 lg:pt-0">
            <p className="text-[10px] text-[#f5f5dc]/40 tracking-[0.4em] uppercase font-mono mb-5">
              JamJar Pro Records presents
            </p>

            <h1 className="font-display text-[#f5f5dc] text-5xl md:text-6xl lg:text-[5.25rem] leading-[0.95] tracking-tight mb-10">
              Never miss a{" "}
              <span className="italic text-amber-400 font-light">beat.</span>
            </h1>

            {/* Tracklisting */}
            <div className="grid grid-cols-2 gap-x-6 sm:gap-x-8 gap-y-3 mb-10">
              <div>
                <div className="flex items-baseline justify-between border-b border-white/10 pb-1.5 mb-3">
                  <p className="text-[10px] text-amber-400/80 tracking-[0.3em] font-mono uppercase">
                    Side A
                  </p>
                  <p className="text-[8px] text-[#f5f5dc]/30 tracking-[0.2em] font-mono uppercase">
                    The Year
                  </p>
                </div>
                <ul className="space-y-1.5 text-[13px] text-[#f5f5dc]/85">
                  <AlbumTrack n="01" title="Gigs Logged" t="3:42" />
                  <AlbumTrack n="02" title="Invoices Sent" t="2:18" />
                  <AlbumTrack n="03" title="Mileage Counted" t="4:01" />
                  <AlbumTrack n="04" title="Expenses Captured" t="3:55" />
                </ul>
              </div>
              <div>
                <div className="flex items-baseline justify-between border-b border-white/10 pb-1.5 mb-3">
                  <p className="text-[10px] text-amber-400/80 tracking-[0.3em] font-mono uppercase">
                    Side B
                  </p>
                  <p className="text-[8px] text-[#f5f5dc]/30 tracking-[0.2em] font-mono uppercase">
                    The Payday
                  </p>
                </div>
                <ul className="space-y-1.5 text-[13px] text-[#f5f5dc]/85">
                  <AlbumTrack n="05" title="Quotes Sent" t="2:14" />
                  <AlbumTrack n="06" title="Payments Chased" t="3:48" />
                  <AlbumTrack n="07" title="Receipts Filed" t="4:05" />
                  <AlbumTrack n="08" title="Year in the Black" t="6:20" highlight />
                </ul>
              </div>
            </div>

            {/* Liner notes */}
            <p
              className="text-[13px] text-[#f5f5dc]/55 leading-relaxed font-light mb-8 max-w-[44ch] italic"
              style={{ fontFamily: "'Cormorant Garamond', Georgia, serif" }}
            >
              "Recorded for working musicians everywhere. Every gig, every
              mile, every receipt — pressed into one calm, year-round
              record. No track left off."
            </p>

            {/* Stamped CTA */}
            <div className="flex items-center gap-6 mb-10 flex-wrap">
              <button
                onClick={handleGetStarted}
                data-testid="hero-cta-primary"
                className="group relative inline-flex items-center gap-3 text-[13px] font-mono uppercase tracking-[0.25em] text-zinc-950 bg-amber-400 hover:bg-amber-300 transition-colors px-5 py-3 rounded-sm"
                style={{
                  boxShadow:
                    "0 0 0 1px rgba(0,0,0,0.4), 0 8px 20px rgba(245,158,11,0.25)",
                }}
              >
                Get early access
                <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
              </button>
              <span className="text-[10px] text-[#f5f5dc]/40 font-mono uppercase tracking-[0.25em] hidden sm:block">
                No spam · Unsubscribe anytime
              </span>
            </div>

            {/* Bottom strip — barcode + catalog + copyright */}
            <div className="mt-2 pt-5 border-t border-white/10 flex items-end justify-between gap-6 flex-wrap">
              <div className="flex flex-col">
                <div className="flex items-end h-10 gap-[2px]" aria-hidden="true">
                  {ALBUM_BARCODE.map((w, i) => (
                    <div
                      key={i}
                      className="bg-[#f5f5dc]/80"
                      style={{ width: `${w}px`, height: "100%" }}
                    />
                  ))}
                </div>
                <p className="text-[8px] text-[#f5f5dc]/50 tracking-[0.3em] font-mono mt-1">
                  5 060123 456789
                </p>
              </div>
              <div className="text-right">
                <p className="text-[9px] text-[#f5f5dc]/50 tracking-[0.3em] font-mono uppercase mb-1">
                  JJP-001 · Vol. 01
                </p>
                <p className="text-[9px] text-[#f5f5dc]/30 tracking-[0.3em] font-mono uppercase">
                  ℗ © 2026 JamJar Pro Records
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Three Competitive Moats — Pain Points */}
      <section className="relative bg-[#0f0f1f] py-20 overflow-hidden">
        {/* Subtle grain texture */}
        <div
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none opacity-[0.035] mix-blend-overlay"
          style={{
            backgroundImage:
              'url("data:image/svg+xml,%3Csvg viewBox=%220 0 400 400%22 xmlns=%22http://www.w3.org/2000/svg%22%3E%3Cfilter id=%22n%22%3E%3CfeTurbulence type=%22fractalNoise%22 baseFrequency=%220.75%22 numOctaves=%222%22 stitchTiles=%22stitch%22/%3E%3C/filter%3E%3Crect width=%22100%25%22 height=%22100%25%22 filter=%22url(%23n)%22/%3E%3C/svg%3E")',
          }}
        />
        <div className="relative max-w-6xl mx-auto px-6 md:px-10">
          {/* Section header */}
          <div className="mb-14 max-w-2xl">
            <p className="text-[10px] font-mono uppercase tracking-[0.4em] text-amber-400/80 mb-4">
              The three questions you can't answer right now
            </p>
            <h2 className="font-display text-4xl md:text-5xl text-[#f5f5dc] leading-[1.1] tracking-tight">
              Earning music money is simple.{" "}
              <span className="italic font-light">Tracking it isn't.</span>
            </h2>
            <p className="mt-5 text-[#f5f5dc]/50 text-base md:text-lg leading-relaxed max-w-xl">
              Every tool on the market either tracks finances without understanding gigs, or manages gigs without touching your money. JamJar Pro is the only platform that connects both — with your calendar at the centre.
            </p>
          </div>

          {/* Three moat cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 lg:gap-8">
            {/* Moat 1: Gig-Centric P&L */}
            <div className="group flex flex-col gap-5 rounded-2xl border border-white/8 bg-white/[0.03] p-7 transition-colors hover:border-amber-400/25 hover:bg-white/[0.05]">
              <span
                className="font-display text-5xl leading-none text-amber-400/40 group-hover:text-amber-400/65 transition-colors"
              >
                01
              </span>
              <div className="flex-1 flex flex-col gap-4">
                <h3 className="font-display italic text-[#f5f5dc] text-xl leading-snug">
                  "Was this gig actually worth my time?"
                </h3>
                <p className="text-[#f5f5dc]/55 text-sm leading-relaxed">
                  After petrol, parking, a dep fee and an hour's travel each way, most musicians can't tell you the real net from last night's show. Generic finance apps log transactions — they have no concept of the gig as a financial event.
                </p>
              </div>
              <p className="text-[11px] text-amber-400/70 font-mono uppercase tracking-[0.25em] pt-4 border-t border-white/8">
                JamJar Pro → per-gig P&amp;L in real time
              </p>
            </div>

            {/* Moat 2: Quote-to-payment cycle */}
            <div className="group flex flex-col gap-5 rounded-2xl border border-white/8 bg-white/[0.03] p-7 transition-colors hover:border-amber-400/25 hover:bg-white/[0.05]">
              <span
                className="font-display text-5xl leading-none text-amber-400/40 group-hover:text-amber-400/65 transition-colors"
              >
                02
              </span>
              <div className="flex-1 flex flex-col gap-4">
                <h3 className="font-display italic text-[#f5f5dc] text-xl leading-snug">
                  "Where's the money I'm owed?"
                </h3>
                <p className="text-[#f5f5dc]/55 text-sm leading-relaxed">
                  Quotes shared on WhatsApp. Invoices emailed and forgotten. Payments chased by text. Most working musicians manage the whole business side across four different apps — and still miss things.
                </p>
              </div>
              <p className="text-[11px] text-amber-400/70 font-mono uppercase tracking-[0.25em] pt-4 border-t border-white/8">
                JamJar Pro → quote to confirmed payment, one place
              </p>
            </div>

            {/* Moat 3: Musician-native tax */}
            <div className="group flex flex-col gap-5 rounded-2xl border border-white/8 bg-white/[0.03] p-7 transition-colors hover:border-amber-400/25 hover:bg-white/[0.05]">
              <span
                className="font-display text-5xl leading-none text-amber-400/40 group-hover:text-amber-400/65 transition-colors"
              >
                03
              </span>
              <div className="flex-1 flex flex-col gap-4">
                <h3 className="font-display italic text-[#f5f5dc] text-xl leading-snug">
                  "Did I claim everything I was entitled to?"
                </h3>
                <p className="text-[#f5f5dc]/55 text-sm leading-relaxed">
                  Instruments, travel, studio hire, home practice space — every musician has deductions, but knowing what applies, what's proportional, and what to document takes accounting literacy most people don't have.
                </p>
              </div>
              <p className="text-[11px] text-amber-400/70 font-mono uppercase tracking-[0.25em] pt-4 border-t border-white/8">
                JamJar Pro → pre-wired for how musicians earn
              </p>
            </div>
          </div>

          {/* Research footnote */}
          <p className="mt-10 text-center text-[11px] text-[#f5f5dc]/25 font-mono tracking-wide">
            Primary research: self-employed musicians still cite custom spreadsheets as best practice — because no purpose-built tool has solved all three.
          </p>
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

function AlbumTrack({
  n,
  title,
  t,
  highlight,
}: {
  n: string;
  title: string;
  t: string;
  highlight?: boolean;
}) {
  return (
    <li className="flex items-baseline gap-3">
      <span
        className={`font-mono text-[10px] tracking-widest ${
          highlight ? "text-amber-400" : "text-[#f5f5dc]/40"
        }`}
      >
        {n}
      </span>
      <span
        className={`flex-1 ${
          highlight ? "text-amber-400 font-medium" : "text-[#f5f5dc]/85"
        }`}
        style={{
          backgroundImage:
            "linear-gradient(to right, currentColor 0, currentColor 1px, transparent 1px)",
          backgroundSize: "3px 1px",
          backgroundRepeat: "repeat-x",
          backgroundPosition: "0 100%",
        }}
      >
        <span
          className="bg-[#0a0a0f] pr-1.5"
          style={{ position: "relative", zIndex: 1 }}
        >
          {title}
        </span>
      </span>
      <span
        className={`font-mono text-[11px] ${
          highlight ? "text-amber-400" : "text-[#f5f5dc]/50"
        }`}
      >
        {t}
      </span>
    </li>
  );
}

const ALBUM_BARCODE = [
  2, 1, 3, 1, 2, 1, 1, 2, 3, 1, 1, 2, 2, 1, 3, 1, 2, 2, 1, 1, 3, 2, 1, 2, 1,
  3, 1, 2, 1, 1, 2, 3, 1, 2, 2, 1, 3, 1, 1, 2, 2, 1, 1, 3, 2,
];