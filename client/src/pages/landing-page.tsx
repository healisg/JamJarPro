import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { SuccessNotification } from "@/components/ui/success-notification";
import { analytics } from "@/lib/analytics";
import { ArrowRight } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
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
          <div className="absolute -bottom-24 -right-24 h-[480px] w-[480px] rounded-full bg-amber-500/5 blur-3xl"></div>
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
          {/* Editorial Wordmark logo lockup */}
          <div className="flex items-baseline gap-1.5" aria-label="JamJar Pro">
            <span className="font-['Playfair_Display'] text-[#f5f5dc] text-[28px] md:text-[34px] leading-none font-normal tracking-tight">
              JamJar
            </span>
            <span className="font-['Playfair_Display'] italic text-amber-400 text-[28px] md:text-[34px] leading-none font-normal tracking-tight">
              Pro
            </span>
            <span className="font-['Playfair_Display'] text-amber-400 text-[28px] md:text-[34px] leading-none -ml-0.5">
              .
            </span>
          </div>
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

      {/* Pain Points / Field Notes */}
      <section id="painpoints" className="relative w-full bg-[#0f0f1f] py-24 px-6 overflow-hidden">
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.04]"
          style={{
            backgroundImage:
              "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='80' height='80'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='0.6'/%3E%3C/svg%3E\")",
          }}
        />
        <div className="relative max-w-6xl mx-auto">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-12 md:gap-20 items-center">
            {/* Left: Editorial copy */}
            <div className="min-w-0">
              <p className="text-[10px] font-mono uppercase tracking-[0.4em] text-amber-400/80 mb-4">
                Field Notes
              </p>
              <h2 className="font-display text-4xl md:text-5xl text-[#f5f5dc] leading-[1.1] tracking-tight">
                Musicians shouldn't need an accountant{" "}
                <span className="italic font-light">to get paid.</span>
              </h2>
              <p className="mt-6 text-[#f5f5dc]/55 text-base md:text-lg leading-relaxed">
                You're brilliant at your craft — but the back-of-the-van admin that keeps it all running was never the gig you signed up for.
              </p>
              <ul className="mt-8 flex flex-col gap-4">
                <li className="flex items-center gap-4 text-[#f5f5dc]/70 text-sm">
                  <span className="h-px w-8 bg-amber-400/60 flex-shrink-0" />
                  Receipts in pockets, jackets, and the bottom of guitar cases
                </li>
                <li className="flex items-center gap-4 text-[#f5f5dc]/70 text-sm">
                  <span className="h-px w-8 bg-amber-400/60 flex-shrink-0" />
                  Invoices sent, then forgotten — never chased
                </li>
                <li className="flex items-center gap-4 text-[#f5f5dc]/70 text-sm">
                  <span className="h-px w-8 bg-amber-400/60 flex-shrink-0" />
                  Tax season as midnight panic, not quiet confidence
                </li>
              </ul>
            </div>

            {/* Right: Tour notebook */}
            <div className="min-w-0">
              <div className="rounded-2xl border border-white/8 bg-white/[0.03] p-7 flex flex-col gap-3">
                <div className="flex items-baseline justify-between mb-2 pb-3 border-b border-white/8">
                  <p className="text-[10px] font-mono uppercase tracking-[0.4em] text-[#f5f5dc]/35">
                    Tour Notebook
                  </p>
                  <p className="text-[10px] font-mono uppercase tracking-[0.3em] text-[#f5f5dc]/30">
                    Page 47
                  </p>
                </div>

                <NotebookLine
                  title="Receipt from last gig."
                  meta="Untracked"
                />
                <NotebookLine
                  title="Invoice overdue — 23 days."
                  meta="The Jazz Lounge"
                />
                <NotebookLine
                  title="What did I earn in March?"
                  meta="No idea — check your notes?"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features / The Fix */}
      <section id="features" className="relative w-full bg-[#0a0a0f] py-24 px-6 overflow-hidden">
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.04]"
          style={{
            backgroundImage:
              "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='80' height='80'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='0.6'/%3E%3C/svg%3E\")",
          }}
        />
        <div className="relative max-w-6xl mx-auto">
          {/* Stat row header */}
          <div className="mb-12 max-w-2xl">
            <p className="text-[10px] font-mono uppercase tracking-[0.4em] text-amber-400/80 mb-4">
              The state of play
            </p>
            <h2 className="font-display text-3xl md:text-4xl text-[#f5f5dc] leading-tight tracking-tight">
              We didn't make this up.{" "}
              <span className="italic font-light">The whole industry is winging it.</span>
            </h2>
          </div>

          {/* Stat cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 lg:gap-8 mb-20">
            <StatCard
              value="75%"
              copy="of self-employed musicians don't use accounting software"
              source="Pirate.com · 2024"
            />
            <StatCard
              value="50%"
              copy="of music artists overpay tax due to unclaimed deductions"
              source="Pirate.com · 2024"
            />
            <StatCard
              value="48%"
              copy="say expenses are their biggest tax-return hurdle"
              source="Encore Musicians · 2024"
            />
          </div>

          {/* Two-column "The Fix" — editorial ledger */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-12 lg:gap-20 items-center">
            {/* Left: Editorial ledger */}
            <div className="rounded-2xl border border-white/8 bg-white/[0.03] p-7">
              <div className="flex items-baseline justify-between mb-6 pb-4 border-b border-white/8">
                <p className="font-display italic text-[#f5f5dc] text-lg">
                  This month, at a glance
                </p>
                <p className="text-[10px] font-mono uppercase tracking-[0.3em] text-amber-400/80">
                  +12% MoM
                </p>
              </div>

              <div className="flex flex-col gap-5">
                <LedgerRow label="Gig income" value="£2,340" pct={78} />
                <LedgerRow label="Expenses tracked" value="£680" pct={45} />
                <LedgerRow label="Tax set aside" value="£468" pct={32} />
              </div>

              <p className="mt-7 pt-4 border-t border-white/8 text-[10px] font-mono uppercase tracking-[0.25em] text-[#f5f5dc]/30">
                Sample dashboard · figures illustrative
              </p>
            </div>

            {/* Right: The Fix copy + CTA */}
            <div>
              <p className="text-[10px] font-mono uppercase tracking-[0.4em] text-amber-400/80 mb-4">
                The Fix
              </p>
              <h2 className="font-display text-4xl md:text-5xl text-[#f5f5dc] leading-tight tracking-tight mb-6">
                One app.{" "}
                <span className="italic font-light">Total clarity.</span>{" "}
                Zero stress.
              </h2>
              <p className="text-[#f5f5dc]/55 text-base md:text-lg leading-relaxed mb-8">
                JamJar Pro tracks your gigs, invoices, receipts, and tax — automatically. So you always know what you've earned, what you're owed, and what to set aside.
              </p>
              <button
                onClick={() => setIsModalOpen(true)}
                data-testid="features-get-early-access-button"
                className="inline-flex items-center gap-2 px-7 py-3.5 bg-amber-500 text-[#0a0a0f] text-xs font-mono uppercase tracking-[0.3em] hover:bg-amber-400 transition-colors"
                style={{
                  clipPath:
                    "polygon(0 0, calc(100% - 10px) 0, 100% 10px, 100% 100%, 10px 100%, 0 calc(100% - 10px))",
                }}
              >
                Get early access
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Preview Panel */}
      <section id="preview" className="relative w-full bg-[#050507] py-24 px-6 overflow-hidden">
        <div className="relative max-w-6xl mx-auto">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-16 items-center">
            {/* Left: copy */}
            <div className="flex flex-col gap-6">
              <p className="text-[10px] font-mono uppercase tracking-[0.4em] text-amber-400/80">
                See it in action
              </p>
              <h2 className="font-display text-4xl md:text-5xl lg:text-6xl text-[#f5f5dc] leading-[1.05] tracking-tight">
                Finance built for{" "}
                <span className="italic font-light">the road.</span>
              </h2>
              <p className="text-[#f5f5dc]/55 text-base md:text-lg leading-relaxed max-w-md">
                Income, expenses, and profit update as you log gigs and receipts. Quick actions, offline-friendly, and built for life on tour.
              </p>
              <div>
                <button
                  onClick={handleTryDashboard}
                  data-testid="preview-live-demo-button"
                  className="inline-flex items-center gap-2 text-amber-400 text-xs font-mono uppercase tracking-[0.3em] hover:text-amber-300 transition-colors border-b border-amber-400/40 hover:border-amber-300 pb-1"
                >
                  Try the live demo <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Right: Dashboard preview card */}
            <div className="group relative overflow-hidden rounded-2xl border border-white/8 bg-white/[0.03] hover:border-amber-400/25 transition-colors">
              <div className="flex items-center justify-between px-5 pt-4 pb-3 border-b border-white/8">
                <div className="flex items-center gap-3">
                  <span className="inline-flex h-5 px-2 items-center rounded-sm bg-amber-400/15 text-[10px] text-amber-300 font-mono uppercase tracking-[0.25em] border border-amber-400/30">
                    Demo
                  </span>
                  <span className="text-[#f5f5dc] text-sm font-display italic">
                    Dashboard preview
                  </span>
                </div>
                <span className="text-[10px] text-[#f5f5dc]/40 font-mono uppercase tracking-[0.25em]">
                  Sample data
                </span>
              </div>

              <div className="relative overflow-hidden">
                <img
                  src="/demo-dashboard-glimpse.png"
                  alt="JamJar Pro Dashboard - Quick overview of gigs, income, and expenses"
                  className="w-full h-auto"
                  loading="lazy"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0a0a0f]/40 to-transparent pointer-events-none" />
              </div>

              <div className="px-5 pb-5 pt-4 border-t border-white/8">
                <button
                  onClick={handleTryDashboard}
                  data-testid="card-live-demo-button"
                  className="w-full inline-flex items-center justify-center gap-2 rounded-md text-xs font-mono uppercase tracking-[0.3em] px-4 py-3 bg-white/[0.03] border border-white/8 text-[#f5f5dc]/85 hover:border-amber-400/40 hover:text-amber-300 transition-colors"
                >
                  <ArrowRight className="w-3.5 h-3.5" />
                  Live demo
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works — Side B */}
      <section className="relative w-full bg-[#0f0f1f] py-24 px-6 overflow-hidden">
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.04]"
          style={{
            backgroundImage:
              "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='80' height='80'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='0.6'/%3E%3C/svg%3E\")",
          }}
        />
        <div className="relative max-w-6xl mx-auto">
          <div className="mb-14 max-w-2xl">
            <p className="text-[10px] font-mono uppercase tracking-[0.4em] text-amber-400/80 mb-4">
              Side B · How it works
            </p>
            <h2 className="font-display text-4xl md:text-5xl text-[#f5f5dc] leading-[1.1] tracking-tight">
              Built around how{" "}
              <span className="italic font-light">you actually work.</span>
            </h2>
            <p className="mt-5 text-[#f5f5dc]/50 text-base md:text-lg leading-relaxed">
              Four tools that replace the spreadsheet, the shoebox, and the midnight panic.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 lg:gap-8">
            <FeatureCard
              n="04"
              title="Gig Pipeline"
              tagline="Never double-book again"
              chips={["Calendar sync", "Venue history", "Set lists"]}
            />
            <FeatureCard
              n="05"
              title="Expense Tracking"
              tagline="Snap it, sort it, claim it"
              chips={["OCR scanning", "Auto-categorise", "Receipt-ready"]}
            />
            <FeatureCard
              n="06"
              title="Financial Insights"
              tagline="Know your numbers"
              chips={["Live dashboard", "Trends", "Estimates"]}
            />
            <FeatureCard
              n="07"
              title="Team & Band"
              tagline="Everyone on the same page"
              chips={["Shared access", "Payment splits", "Roles"]}
            />
          </div>

          {/* Region note (de-emphasised UK launch market mention) */}
          <div className="mt-10 rounded-xl border border-white/8 bg-white/[0.02] px-6 py-5">
            <p className="text-[10px] font-mono uppercase tracking-[0.4em] text-amber-400/80 mb-2">
              Launch market · United Kingdom
            </p>
            <p className="text-[#f5f5dc]/55 text-sm leading-relaxed">
              Tax features are currently calibrated for UK musicians (HMRC mileage rates, self-assessment, UK tax year). Additional regions rolling out — the rest of JamJar Pro works for working musicians anywhere.
            </p>
          </div>
        </div>
      </section>

      {/* CTA — Closing track */}
      <section className="relative w-full bg-[#0a0a0f] py-24 px-6 overflow-hidden">
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.04]"
          style={{
            backgroundImage:
              "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='80' height='80'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='0.6'/%3E%3C/svg%3E\")",
          }}
        />
        <div className="relative max-w-3xl mx-auto text-center">
          <p className="text-[10px] font-mono uppercase tracking-[0.4em] text-amber-400/80 mb-4">
            Side B · Closing track
          </p>
          <h2 className="font-display text-4xl md:text-5xl text-[#f5f5dc] leading-tight tracking-tight mb-6">
            Be first on the bill{" "}
            <span className="italic font-light">when the doors open.</span>
          </h2>
          <p className="text-[#f5f5dc]/55 text-base md:text-lg leading-relaxed mb-10 max-w-xl mx-auto">
            Get early access to the only finance platform built around how working musicians actually earn — gigs, invoices, expenses, and tax in one place.
          </p>

          {/* Incentive callouts */}
          <div className="flex flex-wrap justify-center gap-3 mb-10">
            <span className="inline-flex items-center px-4 py-2.5 rounded-sm border border-white/8 bg-white/[0.03] text-[#f5f5dc]/85 text-[11px] font-mono uppercase tracking-[0.2em]">
              Free deduction checklist on signup
            </span>
            <span className="inline-flex items-center px-4 py-2.5 rounded-sm border border-white/8 bg-white/[0.03] text-[#f5f5dc]/85 text-[11px] font-mono uppercase tracking-[0.2em]">
              Refer 3 musicians → 6 months free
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
                className="flex-1 min-w-0 max-w-xs rounded-sm bg-white/[0.03] border border-white/8 text-[#f5f5dc] placeholder-[#f5f5dc]/30 px-4 py-3 text-sm font-mono focus:outline-none focus:border-amber-400/60 transition-colors"
              />
              <select
                value={ctaRole}
                onChange={(e) => setCtaRole(e.target.value)}
                className="rounded-sm bg-white/[0.03] border border-white/8 text-[#f5f5dc] px-4 py-3 text-sm font-mono focus:outline-none focus:border-amber-400/60 transition-colors"
              >
                <option value="artist" className="bg-[#0a0a0f]">Artist</option>
                <option value="manager" className="bg-[#0a0a0f]">Manager</option>
                <option value="venue" className="bg-[#0a0a0f]">Venue</option>
                <option value="agent" className="bg-[#0a0a0f]">Agent</option>
                <option value="other" className="bg-[#0a0a0f]">Other</option>
              </select>
              <button
                type="submit"
                disabled={isCtaSubmitting}
                data-testid="cta-submit-button"
                className="inline-flex items-center justify-center gap-2 px-7 py-3 bg-amber-500 text-[#0a0a0f] text-xs font-mono uppercase tracking-[0.3em] hover:bg-amber-400 disabled:opacity-60 transition-colors"
                style={{
                  clipPath:
                    "polygon(0 0, calc(100% - 10px) 0, 100% 10px, 100% 100%, 10px 100%, 0 calc(100% - 10px))",
                }}
              >
                {isCtaSubmitting ? 'Joining…' : 'Get early access'}
                {!isCtaSubmitting && <ArrowRight className="h-3.5 w-3.5" />}
              </button>
            </div>
            <div className="flex items-start justify-center gap-2 mb-3">
              <input
                type="checkbox"
                id="cta-consent"
                checked={ctaConsent}
                onChange={(e) => setCtaConsent(e.target.checked)}
                className="mt-0.5 accent-amber-400 cursor-pointer"
              />
              <label htmlFor="cta-consent" className="text-xs text-[#f5f5dc]/45 text-left cursor-pointer">
                I agree to the{' '}
                <a href="/privacy" className="underline hover:text-amber-300">privacy policy</a>
                {' '}and consent to receiving product updates.
              </label>
            </div>
            {ctaError && (
              <p className="text-amber-300 text-xs mb-2">{ctaError}</p>
            )}
            <p className="text-[10px] text-[#f5f5dc]/30 font-mono uppercase tracking-[0.25em]">
              Early access rolling out soon · No spam · Unsubscribe anytime
            </p>
          </form>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-[#050507] text-[#f5f5dc] py-10 border-t border-white/8">
        <div className="max-w-6xl mx-auto px-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-5">
            <span className="flex items-baseline gap-1" aria-label="JamJar Pro">
              <span className="font-['Playfair_Display'] text-[#f5f5dc] text-base leading-none font-normal tracking-tight">JamJar</span>
              <span className="font-['Playfair_Display'] italic text-amber-400 text-base leading-none font-normal tracking-tight">Pro</span>
              <span className="font-['Playfair_Display'] text-amber-400 text-base leading-none -ml-0.5">.</span>
            </span>
            <span className="hidden sm:inline-block h-3 w-px bg-white/20" />
            <span className="text-[10px] font-mono uppercase tracking-[0.3em] text-[#f5f5dc]/50">
              Built for musicians, by musicians
            </span>
          </div>
          <div className="flex items-center gap-8">
            <a href="/privacy" className="text-[10px] font-mono uppercase tracking-[0.3em] text-[#f5f5dc]/50 hover:text-amber-300 transition-colors">
              Privacy
            </a>
            <span className="text-[10px] font-mono uppercase tracking-[0.3em] text-[#f5f5dc]/30">
              © 2026 JamJar Pro
            </span>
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
        <DialogContent className="max-w-md bg-[#0a0a0f] border border-white/10 text-[#f5f5dc] p-0 overflow-hidden [&>button]:text-[#f5f5dc]/60 [&>button]:hover:text-amber-300">
          {/* Subtle grain overlay */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-[0.04]"
            style={{
              backgroundImage:
                "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='80' height='80'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='0.6'/%3E%3C/svg%3E\")",
            }}
          />
          <div className="relative p-6">
            <DialogHeader>
              <p className="text-[10px] font-mono uppercase tracking-[0.4em] text-amber-400/80 mb-3">
                Side B · Get on the list
              </p>
              <DialogTitle className="font-display text-2xl md:text-3xl text-[#f5f5dc] leading-tight tracking-tight">
                Join the{" "}
                <span className="italic font-light">waitlist.</span>
              </DialogTitle>
            </DialogHeader>

            {/* Incentives */}
            <div className="mt-5 space-y-2">
              <div className="rounded-sm border border-white/8 bg-white/[0.03] px-4 py-3">
                <p className="text-[10px] font-mono uppercase tracking-[0.3em] text-amber-400/80 mb-1">
                  Free on signup
                </p>
                <p className="text-sm text-[#f5f5dc]/70 leading-snug">
                  Musician's Tax Deduction Checklist PDF — sent to your inbox instantly
                </p>
              </div>
              <div className="rounded-sm border border-white/8 bg-white/[0.03] px-4 py-3">
                <p className="text-[10px] font-mono uppercase tracking-[0.3em] text-amber-400/80 mb-1">
                  Refer 3 musicians
                </p>
                <p className="text-sm text-[#f5f5dc]/70 leading-snug">
                  Get 6 months of JamJar Pro free when 3 friends sign up using your link
                </p>
              </div>
            </div>

            <form onSubmit={handleModalWaitlistSubmit} className="mt-5 space-y-4">
              <input
                type="email"
                placeholder="you@email.com"
                value={modalEmail}
                onChange={(e) => setModalEmail(e.target.value)}
                required
                disabled={isModalSubmitting}
                className="w-full rounded-sm bg-white/[0.03] border border-white/8 text-[#f5f5dc] placeholder-[#f5f5dc]/30 px-4 py-3 text-sm font-mono focus:outline-none focus:border-amber-400/60 disabled:opacity-50 transition-colors"
              />

              <select
                value={modalRole}
                onChange={(e) => setModalRole(e.target.value)}
                disabled={isModalSubmitting}
                className="w-full rounded-sm bg-white/[0.03] border border-white/8 text-[#f5f5dc] px-4 py-3 text-sm font-mono focus:outline-none focus:border-amber-400/60 disabled:opacity-50 transition-colors"
              >
                <option value="artist" className="bg-[#0a0a0f]">Artist</option>
                <option value="band" className="bg-[#0a0a0f]">Band</option>
                <option value="manager" className="bg-[#0a0a0f]">Manager</option>
                <option value="producer" className="bg-[#0a0a0f]">Producer</option>
                <option value="other" className="bg-[#0a0a0f]">Other</option>
              </select>

              <div className="flex items-start gap-3">
                <input
                  type="checkbox"
                  id="modal-consent"
                  checked={modalConsent}
                  onChange={(e) => setModalConsent(e.target.checked)}
                  disabled={isModalSubmitting}
                  className="mt-1 h-4 w-4 accent-amber-400 cursor-pointer"
                />
                <label htmlFor="modal-consent" className="text-xs text-[#f5f5dc]/45 leading-relaxed cursor-pointer">
                  I agree to the{" "}
                  <a href="/privacy" target="_blank" rel="noopener noreferrer" className="text-[#f5f5dc]/70 underline hover:text-amber-300 transition-colors">
                    Privacy Policy
                  </a>{" "}
                  and consent to my email being stored and used to notify me about JamJar Pro updates and early access.
                </label>
              </div>

              {modalError && (
                <p className="text-xs text-amber-300">{modalError}</p>
              )}

              <button
                type="submit"
                disabled={isModalSubmitting || !modalConsent}
                data-testid="modal-submit-button"
                className="w-full inline-flex items-center justify-center gap-2 px-7 py-3 bg-amber-500 text-[#0a0a0f] text-xs font-mono uppercase tracking-[0.3em] hover:bg-amber-400 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                style={{
                  clipPath:
                    "polygon(0 0, calc(100% - 10px) 0, 100% 10px, 100% 100%, 10px 100%, 0 calc(100% - 10px))",
                }}
              >
                {isModalSubmitting ? 'Joining…' : 'Join the waitlist'}
                {!isModalSubmitting && <ArrowRight className="h-3.5 w-3.5" />}
              </button>

              {!modalError && (
                <p className="text-[10px] font-mono uppercase tracking-[0.25em] text-[#f5f5dc]/30 text-center">
                  Early access rolling out soon · No spam · Unsubscribe anytime
                </p>
              )}
            </form>
          </div>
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

function NotebookLine({
  title,
  meta,
}: {
  title: string;
  meta: string;
}) {
  return (
    <div className="rounded-xl border border-white/8 bg-[#0a0a0f]/60 px-5 py-4 flex items-start gap-4">
      <span className="font-display text-amber-400/60 text-2xl leading-none mt-0.5">·</span>
      <div className="flex-1">
        <p className="font-display italic text-[#f5f5dc] text-base leading-snug">
          {title}
        </p>
        <p className="mt-1 text-[10px] text-[#f5f5dc]/40 font-mono uppercase tracking-[0.25em]">
          {meta}
        </p>
      </div>
    </div>
  );
}

function StatCard({
  value,
  copy,
  source,
}: {
  value: string;
  copy: string;
  source: string;
}) {
  return (
    <div className="group flex flex-col gap-4 rounded-2xl border border-white/8 bg-white/[0.03] p-7 transition-colors hover:border-amber-400/25 hover:bg-white/[0.05]">
      <span className="font-display text-6xl leading-none text-amber-400/65 group-hover:text-amber-400/85 transition-colors">
        {value}
      </span>
      <p className="text-[#f5f5dc]/85 text-base leading-snug flex-1">
        {copy}
      </p>
      <p className="text-[10px] text-[#f5f5dc]/35 font-mono uppercase tracking-[0.25em] pt-3 border-t border-white/8">
        {source}
      </p>
    </div>
  );
}

function LedgerRow({
  label,
  value,
  pct,
}: {
  label: string;
  value: string;
  pct: number;
}) {
  return (
    <div>
      <div className="flex items-baseline justify-between mb-2">
        <span className="text-[#f5f5dc]/60 text-sm">{label}</span>
        <span className="font-display italic text-[#f5f5dc] text-base">
          {value}
        </span>
      </div>
      <div className="h-[2px] bg-white/8 rounded-full overflow-hidden">
        <div
          className="h-full bg-amber-400/70 rounded-full"
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}

function FeatureCard({
  n,
  title,
  tagline,
  chips,
}: {
  n: string;
  title: string;
  tagline: string;
  chips: string[];
}) {
  return (
    <div className="group flex flex-col gap-5 rounded-2xl border border-white/8 bg-white/[0.03] p-7 transition-colors hover:border-amber-400/25 hover:bg-white/[0.05]">
      <div className="flex items-baseline justify-between">
        <span className="font-display text-5xl leading-none text-amber-400/40 group-hover:text-amber-400/65 transition-colors">
          {n}
        </span>
        <span className="text-[10px] font-mono uppercase tracking-[0.3em] text-[#f5f5dc]/30">
          Track
        </span>
      </div>
      <div className="flex-1 flex flex-col gap-2">
        <h3 className="font-display italic text-[#f5f5dc] text-2xl leading-snug">
          {title}
        </h3>
        <p className="text-[#f5f5dc]/55 text-sm leading-relaxed">{tagline}</p>
      </div>
      <div className="flex flex-wrap gap-2 pt-4 border-t border-white/8">
        {chips.map((c) => (
          <span
            key={c}
            className="px-3 py-1 rounded-sm border border-white/8 bg-white/[0.02] text-[#f5f5dc]/60 text-[10px] font-mono uppercase tracking-[0.2em]"
          >
            {c}
          </span>
        ))}
      </div>
    </div>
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