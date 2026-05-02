import type { ReactNode } from "react";
import { ArrowRight } from "lucide-react";
import "./_group.css";

const ALBUM_BARCODE = [
  2, 1, 3, 1, 2, 1, 1, 2, 3, 1, 1, 2, 2, 1, 3, 1, 2, 2, 1, 1, 3, 2, 1, 2, 1,
  3, 1, 2, 1, 1, 2, 3, 1, 2, 2, 1, 3, 1, 1, 2, 2, 1, 1, 3, 2,
];

const NOISE_BG =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='80' height='80'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='0.6'/%3E%3C/svg%3E\")";

function AlbumTrack({ n, title, t, highlight }: { n: string; title: string; t: string; highlight?: boolean }) {
  return (
    <li className="flex items-baseline gap-3">
      <span className={`font-mono text-[10px] tracking-widest ${highlight ? "text-amber-400" : "text-[#f5f5dc]/40"}`}>{n}</span>
      <span
        className={`flex-1 ${highlight ? "text-amber-400 font-medium" : "text-[#f5f5dc]/85"}`}
        style={{
          backgroundImage: "linear-gradient(to right, currentColor 0, currentColor 1px, transparent 1px)",
          backgroundSize: "3px 1px",
          backgroundRepeat: "repeat-x",
          backgroundPosition: "0 100%",
        }}
      >
        <span className="bg-[#0a0a0f] pr-1.5" style={{ position: "relative", zIndex: 1 }}>{title}</span>
      </span>
      <span className={`font-mono text-[11px] ${highlight ? "text-amber-400" : "text-[#f5f5dc]/50"}`}>{t}</span>
    </li>
  );
}

function NotebookLine({ title, meta }: { title: string; meta: string }) {
  return (
    <div className="rounded-xl border border-white/8 bg-[#0a0a0f]/60 px-5 py-4 flex items-start gap-4">
      <span className="font-display text-amber-400/60 text-2xl leading-none mt-0.5">·</span>
      <div className="flex-1">
        <p className="font-display italic text-[#f5f5dc] text-base leading-snug">{title}</p>
        <p className="mt-1 text-[10px] text-[#f5f5dc]/40 font-mono uppercase tracking-[0.25em]">{meta}</p>
      </div>
    </div>
  );
}

function StatCard({ value, copy, source }: { value: string; copy: string; source: string }) {
  return (
    <div className="group flex flex-col gap-4 rounded-2xl border border-white/8 bg-white/[0.03] p-7 transition-colors hover:border-amber-400/25 hover:bg-white/[0.05]">
      <span className="font-display text-6xl leading-none text-amber-400/65 group-hover:text-amber-400/85 transition-colors">{value}</span>
      <p className="text-[#f5f5dc]/85 text-base leading-snug flex-1">{copy}</p>
      <p className="text-[10px] text-[#f5f5dc]/35 font-mono uppercase tracking-[0.25em] pt-3 border-t border-white/8">{source}</p>
    </div>
  );
}

function LedgerRow({ label, value, pct }: { label: string; value: string; pct: number }) {
  return (
    <div>
      <div className="flex items-baseline justify-between mb-2">
        <span className="text-[#f5f5dc]/60 text-sm">{label}</span>
        <span className="font-display italic text-[#f5f5dc] text-base">{value}</span>
      </div>
      <div className="h-[2px] bg-white/8 rounded-full overflow-hidden">
        <div className="h-full bg-amber-400/70 rounded-full" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

function FeatureCard({ n, title, tagline, chips }: { n: string; title: string; tagline: string; chips: string[] }) {
  return (
    <div className="group flex flex-col gap-5 rounded-2xl border border-white/8 bg-white/[0.03] p-7 transition-colors hover:border-amber-400/25 hover:bg-white/[0.05]">
      <div className="flex items-baseline justify-between">
        <span className="font-display text-5xl leading-none text-amber-400/40 group-hover:text-amber-400/65 transition-colors">{n}</span>
        <span className="text-[10px] font-mono uppercase tracking-[0.3em] text-[#f5f5dc]/30">Track</span>
      </div>
      <div className="flex-1 flex flex-col gap-2">
        <h3 className="font-display italic text-[#f5f5dc] text-2xl leading-snug">{title}</h3>
        <p className="text-[#f5f5dc]/55 text-sm leading-relaxed">{tagline}</p>
      </div>
      <div className="flex flex-wrap gap-2 pt-4 border-t border-white/8">
        {chips.map((c) => (
          <span key={c} className="px-3 py-1 rounded-sm border border-white/8 bg-white/[0.02] text-[#f5f5dc]/60 text-[10px] font-mono uppercase tracking-[0.2em]">{c}</span>
        ))}
      </div>
    </div>
  );
}

export function LandingBase({ logo }: { logo: ReactNode }) {
  return (
    <div
      className="antialiased bg-[#0a0a0f] text-white min-h-screen relative"
      style={{ fontFamily: "Inter, ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, Helvetica, Arial, Apple Color Emoji, Segoe UI Emoji" }}
    >
      <style>{`.font-display { font-family: 'Playfair Display', Georgia, serif; }`}</style>

      {/* Background effects */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0" style={{ zIndex: 0 }}>
        <div className="absolute -top-24 -left-24 h-[420px] w-[420px] rounded-full bg-amber-400/8 blur-3xl" />
        <div className="absolute -bottom-24 -right-24 h-[480px] w-[480px] rounded-full bg-amber-500/5 blur-3xl" />
      </div>

      {/* Hero — Album Cover */}
      <section
        className="relative w-full overflow-hidden"
        style={{ background: "radial-gradient(ellipse at 30% 40%, #14101a 0%, #0a0a0f 60%, #050507 100%)" }}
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
            background: "radial-gradient(circle, rgba(245,158,11,0.18) 0%, rgba(245,158,11,0) 60%)",
            filter: "blur(40px)",
          }}
        />

        {/* Top nav strip — logo slot + nav */}
        <header className="relative z-30 flex items-center justify-between px-6 md:px-14 lg:px-20 pt-8 max-w-[1400px] mx-auto">
          {logo}
          <nav className="flex items-center gap-3 md:gap-7">
            <a href="#painpoints" className="hidden md:inline text-sm text-[#f5f5dc]/60 hover:text-amber-400 transition-colors">Why JamJar</a>
            <a href="#preview" className="hidden md:inline text-sm text-[#f5f5dc]/60 hover:text-amber-400 transition-colors">Preview</a>
            <a href="#features" className="hidden md:inline text-sm text-[#f5f5dc]/60 hover:text-amber-400 transition-colors">Features</a>
            <a href="/auth" className="text-sm text-[#f5f5dc]/60 hover:text-amber-400 transition-colors">Login</a>
            <button className="text-sm text-[#f5f5dc] border border-white/20 px-4 py-1.5 rounded-full hover:bg-white/5 transition-colors">Get early access</button>
          </nav>
        </header>

        {/* Main composition */}
        <div className="relative z-10 grid grid-cols-1 lg:grid-cols-[1.05fr_1fr] gap-10 lg:gap-16 px-6 md:px-14 lg:px-20 pt-12 lg:pt-16 pb-16 max-w-[1400px] mx-auto">
          {/* LEFT: Sleeve + vinyl */}
          <div className="relative flex items-center justify-center min-h-[480px] sm:min-h-[560px] lg:min-h-[680px] mt-6 sm:mt-10 lg:mt-16">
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
                  <span className="font-display text-[10px] text-zinc-950 tracking-[0.3em]">JJP</span>
                </div>
              </div>
            </div>

            {/* Album sleeve */}
            <div
              className="relative z-20 w-full max-w-[520px] aspect-square"
              style={{
                transform: "rotate(-1.5deg)",
                filter: "drop-shadow(0 50px 60px rgba(0,0,0,0.7)) drop-shadow(0 20px 25px rgba(0,0,0,0.5))",
              }}
            >
              <div
                className="absolute inset-0 rounded-[2px]"
                style={{ background: "#1a1410", boxShadow: "inset 0 0 0 1px rgba(255,255,255,0.06), inset 0 0 30px rgba(0,0,0,0.6)" }}
              >
                <div className="absolute inset-[10px] overflow-hidden rounded-[1px]" style={{ background: "#0a0805" }}>
                  <img
                    src="/images/album-hero.png"
                    alt="A vintage amplifier on a darkened stage"
                    className="absolute inset-0 w-full h-full object-cover"
                    loading="eager"
                    style={{ filter: "contrast(1.15) saturate(0.95) sepia(0.08) brightness(0.95)" }}
                  />
                  <div
                    className="absolute inset-0 pointer-events-none opacity-[0.12] mix-blend-overlay"
                    style={{
                      backgroundImage:
                        'url("data:image/svg+xml,%3Csvg viewBox=%220 0 200 200%22 xmlns=%22http://www.w3.org/2000/svg%22%3E%3Cfilter id=%22n%22%3E%3CfeTurbulence type=%22fractalNoise%22 baseFrequency=%221.2%22 numOctaves=%222%22 stitchTiles=%22stitch%22/%3E%3C/filter%3E%3Crect width=%22100%25%22 height=%22100%25%22 filter=%22url(%23n)%22/%3E%3C/svg%3E")',
                    }}
                  />
                  <div className="absolute inset-0 pointer-events-none" style={{ background: "radial-gradient(ellipse at center, transparent 40%, rgba(0,0,0,0.55) 100%)" }} />
                  <div
                    className="absolute inset-x-0 bottom-0 h-[42%] pointer-events-none"
                    style={{ background: "linear-gradient(to top, rgba(5,3,1,0.92) 0%, rgba(5,3,1,0.78) 35%, rgba(5,3,1,0.4) 70%, rgba(5,3,1,0) 100%)" }}
                  />
                  <div className="absolute top-0 left-0 right-0 px-6 pt-5 flex items-start justify-between z-10">
                    <div>
                      <p className="font-display text-[11px] text-[#f5f5dc] tracking-[0.5em] uppercase">JamJar Pro</p>
                      <p className="text-[8px] text-[#f5f5dc]/50 tracking-[0.4em] uppercase mt-0.5 font-mono">A working musician's record</p>
                    </div>
                    <p className="text-[8px] text-[#f5f5dc]/60 tracking-[0.3em] font-mono">JJP-001</p>
                  </div>
                  <div className="absolute bottom-0 left-0 right-0 px-6 pb-6 z-10">
                    <div className="border-t border-[#f5f5dc]/20 pt-3 flex items-end justify-between gap-4">
                      <div>
                        <p className="text-[8px] text-amber-400/80 tracking-[0.4em] uppercase font-mono mb-1">Vol. 01</p>
                        <h2 className="font-display italic text-[#f5f5dc] text-2xl md:text-[28px] leading-none">Leave nothing<br />on the table.</h2>
                      </div>
                      <p className="text-[7px] text-[#f5f5dc]/40 tracking-[0.3em] font-mono whitespace-nowrap pb-1">33⅓ RPM · STEREO</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* RIGHT: Back-cover content */}
          <div className="relative flex flex-col justify-center pt-4 lg:pt-0">
            <p className="text-[10px] text-[#f5f5dc]/40 tracking-[0.4em] uppercase font-mono mb-5">JamJar Pro Records presents</p>
            <h1 className="font-display text-[#f5f5dc] text-5xl md:text-6xl lg:text-[5.25rem] leading-[0.95] tracking-tight mb-10">
              Never miss a <span className="italic text-amber-400 font-light">beat.</span>
            </h1>

            <div className="grid grid-cols-2 gap-x-6 sm:gap-x-8 gap-y-3 mb-10">
              <div>
                <div className="flex items-baseline justify-between border-b border-white/10 pb-1.5 mb-3">
                  <p className="text-[10px] text-amber-400/80 tracking-[0.3em] font-mono uppercase">Side A</p>
                  <p className="text-[8px] text-[#f5f5dc]/30 tracking-[0.2em] font-mono uppercase">The Year</p>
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
                  <p className="text-[10px] text-amber-400/80 tracking-[0.3em] font-mono uppercase">Side B</p>
                  <p className="text-[8px] text-[#f5f5dc]/30 tracking-[0.2em] font-mono uppercase">The Payday</p>
                </div>
                <ul className="space-y-1.5 text-[13px] text-[#f5f5dc]/85">
                  <AlbumTrack n="05" title="Quotes Sent" t="2:14" />
                  <AlbumTrack n="06" title="Payments Chased" t="3:48" />
                  <AlbumTrack n="07" title="Receipts Filed" t="4:05" />
                  <AlbumTrack n="08" title="Year in the Black" t="6:20" highlight />
                </ul>
              </div>
            </div>

            <p
              className="text-[13px] text-[#f5f5dc]/55 leading-relaxed font-light mb-8 max-w-[44ch] italic"
              style={{ fontFamily: "'Cormorant Garamond', Georgia, serif" }}
            >
              "Recorded for working musicians everywhere. Every gig, every mile, every receipt — pressed into one calm, year-round record. No track left off."
            </p>

            <div className="flex items-center gap-6 mb-10 flex-wrap">
              <button
                className="group relative inline-flex items-center gap-3 text-[13px] font-mono uppercase tracking-[0.25em] text-zinc-950 bg-amber-400 hover:bg-amber-300 transition-colors px-5 py-3 rounded-sm"
                style={{ boxShadow: "0 0 0 1px rgba(0,0,0,0.4), 0 8px 20px rgba(245,158,11,0.25)" }}
              >
                Get early access
                <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
              </button>
              <span className="text-[10px] text-[#f5f5dc]/40 font-mono uppercase tracking-[0.25em] hidden sm:block">No spam · Unsubscribe anytime</span>
            </div>

            <div className="mt-2 pt-5 border-t border-white/10 flex items-end justify-between gap-6 flex-wrap">
              <div className="flex flex-col">
                <div className="flex items-end h-10 gap-[2px]" aria-hidden="true">
                  {ALBUM_BARCODE.map((w, i) => (
                    <div key={i} className="bg-[#f5f5dc]/80" style={{ width: `${w}px`, height: "100%" }} />
                  ))}
                </div>
                <p className="text-[8px] text-[#f5f5dc]/50 tracking-[0.3em] font-mono mt-1">5 060123 456789</p>
              </div>
              <div className="text-right">
                <p className="text-[9px] text-[#f5f5dc]/50 tracking-[0.3em] font-mono uppercase mb-1">JJP-001 · Vol. 01</p>
                <p className="text-[9px] text-[#f5f5dc]/30 tracking-[0.3em] font-mono uppercase">℗ © 2026 JamJar Pro Records</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Three Competitive Moats */}
      <section className="relative bg-[#0f0f1f] py-20 overflow-hidden">
        <div aria-hidden="true" className="absolute inset-0 pointer-events-none opacity-[0.035] mix-blend-overlay" style={{ backgroundImage: NOISE_BG }} />
        <div className="relative max-w-6xl mx-auto px-6 md:px-10">
          <div className="mb-14 max-w-2xl">
            <p className="text-[10px] font-mono uppercase tracking-[0.4em] text-amber-400/80 mb-4">The three questions you can't answer right now</p>
            <h2 className="font-display text-4xl md:text-5xl text-[#f5f5dc] leading-[1.1] tracking-tight">
              Earning music money is simple. <span className="italic font-light">Tracking it isn't.</span>
            </h2>
            <p className="mt-5 text-[#f5f5dc]/50 text-base md:text-lg leading-relaxed max-w-xl">
              Every tool on the market either tracks finances without understanding gigs, or manages gigs without touching your money. JamJar Pro is the only platform that connects both — with your calendar at the centre.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 lg:gap-8">
            {[
              { n: "01", q: "\"Was this gig actually worth my time?\"", body: "After petrol, parking, a dep fee and an hour's travel each way, most musicians can't tell you the real net from last night's show. Generic finance apps log transactions — they have no concept of the gig as a financial event.", foot: "JamJar Pro → per-gig P&L in real time" },
              { n: "02", q: "\"Where's the money I'm owed?\"", body: "Quotes shared on WhatsApp. Invoices emailed and forgotten. Payments chased by text. Most working musicians manage the whole business side across four different apps — and still miss things.", foot: "JamJar Pro → quote to confirmed payment, one place" },
              { n: "03", q: "\"Did I claim everything I was entitled to?\"", body: "Instruments, travel, studio hire, home practice space — every musician has deductions, but knowing what applies, what's proportional, and what to document takes accounting literacy most people don't have.", foot: "JamJar Pro → pre-wired for how musicians earn" },
            ].map((m) => (
              <div key={m.n} className="group flex flex-col gap-5 rounded-2xl border border-white/8 bg-white/[0.03] p-7 transition-colors hover:border-amber-400/25 hover:bg-white/[0.05]">
                <span className="font-display text-5xl leading-none text-amber-400/40 group-hover:text-amber-400/65 transition-colors">{m.n}</span>
                <div className="flex-1 flex flex-col gap-4">
                  <h3 className="font-display italic text-[#f5f5dc] text-xl leading-snug">{m.q}</h3>
                  <p className="text-[#f5f5dc]/55 text-sm leading-relaxed">{m.body}</p>
                </div>
                <p className="text-[11px] text-amber-400/70 font-mono uppercase tracking-[0.25em] pt-4 border-t border-white/8">{m.foot}</p>
              </div>
            ))}
          </div>
          <p className="mt-10 text-center text-[11px] text-[#f5f5dc]/25 font-mono tracking-wide">
            Primary research: self-employed musicians still cite custom spreadsheets as best practice — because no purpose-built tool has solved all three.
          </p>
        </div>
      </section>

      {/* Pain Points / Field Notes */}
      <section id="painpoints" className="relative w-full bg-[#0f0f1f] py-24 px-6 overflow-hidden">
        <div className="pointer-events-none absolute inset-0 opacity-[0.04]" style={{ backgroundImage: NOISE_BG }} />
        <div className="relative max-w-6xl mx-auto">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-12 md:gap-20 items-center">
            <div className="min-w-0">
              <p className="text-[10px] font-mono uppercase tracking-[0.4em] text-amber-400/80 mb-4">Field Notes</p>
              <h2 className="font-display text-4xl md:text-5xl text-[#f5f5dc] leading-[1.1] tracking-tight">
                Musicians shouldn't need an accountant <span className="italic font-light">to get paid.</span>
              </h2>
              <p className="mt-6 text-[#f5f5dc]/55 text-base md:text-lg leading-relaxed">
                You're brilliant at your craft — but the back-of-the-van admin that keeps it all running was never the gig you signed up for.
              </p>
              <ul className="mt-8 flex flex-col gap-4">
                {[
                  "Receipts in pockets, jackets, and the bottom of guitar cases",
                  "Invoices sent, then forgotten — never chased",
                  "Tax season as midnight panic, not quiet confidence",
                ].map((t) => (
                  <li key={t} className="flex items-center gap-4 text-[#f5f5dc]/70 text-sm">
                    <span className="h-px w-8 bg-amber-400/60 flex-shrink-0" />
                    {t}
                  </li>
                ))}
              </ul>
            </div>
            <div className="min-w-0">
              <div className="rounded-2xl border border-white/8 bg-white/[0.03] p-7 flex flex-col gap-3">
                <div className="flex items-baseline justify-between mb-2 pb-3 border-b border-white/8">
                  <p className="text-[10px] font-mono uppercase tracking-[0.4em] text-[#f5f5dc]/35">Tour Notebook</p>
                  <p className="text-[10px] font-mono uppercase tracking-[0.3em] text-[#f5f5dc]/30">Page 47</p>
                </div>
                <NotebookLine title="Receipt from last gig." meta="Untracked" />
                <NotebookLine title="Invoice overdue — 23 days." meta="The Jazz Lounge" />
                <NotebookLine title="What did I earn in March?" meta="No idea — check your notes?" />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features / The Fix */}
      <section id="features" className="relative w-full bg-[#0a0a0f] py-24 px-6 overflow-hidden">
        <div className="pointer-events-none absolute inset-0 opacity-[0.04]" style={{ backgroundImage: NOISE_BG }} />
        <div className="relative max-w-6xl mx-auto">
          <div className="mb-12 max-w-2xl">
            <p className="text-[10px] font-mono uppercase tracking-[0.4em] text-amber-400/80 mb-4">The state of play</p>
            <h2 className="font-display text-3xl md:text-4xl text-[#f5f5dc] leading-tight tracking-tight">
              We didn't make this up. <span className="italic font-light">The whole industry is winging it.</span>
            </h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 lg:gap-8 mb-20">
            <StatCard value="75%" copy="of self-employed musicians don't use accounting software" source="Pirate.com · 2024" />
            <StatCard value="50%" copy="of music artists overpay tax due to unclaimed deductions" source="Pirate.com · 2024" />
            <StatCard value="48%" copy="say expenses are their biggest tax-return hurdle" source="Encore Musicians · 2024" />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-12 lg:gap-20 items-center">
            <div className="rounded-2xl border border-white/8 bg-white/[0.03] p-7">
              <div className="flex items-baseline justify-between mb-6 pb-4 border-b border-white/8">
                <p className="font-display italic text-[#f5f5dc] text-lg">This month, at a glance</p>
                <p className="text-[10px] font-mono uppercase tracking-[0.3em] text-amber-400/80">+12% MoM</p>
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
            <div>
              <p className="text-[10px] font-mono uppercase tracking-[0.4em] text-amber-400/80 mb-4">The Fix</p>
              <h2 className="font-display text-4xl md:text-5xl text-[#f5f5dc] leading-tight tracking-tight mb-6">
                One app. <span className="italic font-light">Total clarity.</span> Zero stress.
              </h2>
              <p className="text-[#f5f5dc]/55 text-base md:text-lg leading-relaxed mb-8">
                JamJar Pro tracks your gigs, invoices, receipts, and tax — automatically. So you always know what you've earned, what you're owed, and what to set aside.
              </p>
              <button
                className="inline-flex items-center gap-2 px-7 py-3.5 bg-amber-500 text-[#0a0a0f] text-xs font-mono uppercase tracking-[0.3em] hover:bg-amber-400 transition-colors"
                style={{ clipPath: "polygon(0 0, calc(100% - 10px) 0, 100% 10px, 100% 100%, 10px 100%, 0 calc(100% - 10px))" }}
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
            <div className="flex flex-col gap-6">
              <p className="text-[10px] font-mono uppercase tracking-[0.4em] text-amber-400/80">See it in action</p>
              <h2 className="font-display text-4xl md:text-5xl lg:text-6xl text-[#f5f5dc] leading-[1.05] tracking-tight">
                Finance built for <span className="italic font-light">the road.</span>
              </h2>
              <p className="text-[#f5f5dc]/55 text-base md:text-lg leading-relaxed max-w-md">
                Income, expenses, and profit update as you log gigs and receipts. Quick actions, offline-friendly, and built for life on tour.
              </p>
              <div>
                <button className="inline-flex items-center gap-2 text-amber-400 text-xs font-mono uppercase tracking-[0.3em] hover:text-amber-300 transition-colors border-b border-amber-400/40 hover:border-amber-300 pb-1">
                  Try the live demo <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
            <div className="group relative overflow-hidden rounded-2xl border border-white/8 bg-white/[0.03] hover:border-amber-400/25 transition-colors">
              <div className="flex items-center justify-between px-5 pt-4 pb-3 border-b border-white/8">
                <div className="flex items-center gap-3">
                  <span className="inline-flex h-5 px-2 items-center rounded-sm bg-amber-400/15 text-[10px] text-amber-300 font-mono uppercase tracking-[0.25em] border border-amber-400/30">Demo</span>
                  <span className="text-[#f5f5dc] text-sm font-display italic">Dashboard preview</span>
                </div>
                <span className="text-[10px] text-[#f5f5dc]/40 font-mono uppercase tracking-[0.25em]">Sample data</span>
              </div>
              <div className="relative overflow-hidden">
                <img src="/demo-dashboard-glimpse.png" alt="JamJar Pro Dashboard" className="w-full h-auto" loading="lazy" />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0a0a0f]/40 to-transparent pointer-events-none" />
              </div>
              <div className="px-5 pb-5 pt-4 border-t border-white/8">
                <button className="w-full inline-flex items-center justify-center gap-2 rounded-md text-xs font-mono uppercase tracking-[0.3em] px-4 py-3 bg-white/[0.03] border border-white/8 text-[#f5f5dc]/85 hover:border-amber-400/40 hover:text-amber-300 transition-colors">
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
        <div className="pointer-events-none absolute inset-0 opacity-[0.04]" style={{ backgroundImage: NOISE_BG }} />
        <div className="relative max-w-6xl mx-auto">
          <div className="mb-14 max-w-2xl">
            <p className="text-[10px] font-mono uppercase tracking-[0.4em] text-amber-400/80 mb-4">Side B · How it works</p>
            <h2 className="font-display text-4xl md:text-5xl text-[#f5f5dc] leading-[1.1] tracking-tight">
              Built around how <span className="italic font-light">you actually work.</span>
            </h2>
            <p className="mt-5 text-[#f5f5dc]/50 text-base md:text-lg leading-relaxed">
              Four tools that replace the spreadsheet, the shoebox, and the midnight panic.
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 lg:gap-8">
            <FeatureCard n="04" title="Gig Pipeline" tagline="Never double-book again" chips={["Calendar sync", "Venue history", "Set lists"]} />
            <FeatureCard n="05" title="Expense Tracking" tagline="Snap it, sort it, claim it" chips={["OCR scanning", "Auto-categorise", "Receipt-ready"]} />
            <FeatureCard n="06" title="Financial Insights" tagline="Know your numbers" chips={["Live dashboard", "Trends", "Estimates"]} />
            <FeatureCard n="07" title="Team & Band" tagline="Everyone on the same page" chips={["Shared access", "Payment splits", "Roles"]} />
          </div>
          <div className="mt-10 rounded-xl border border-white/8 bg-white/[0.02] px-6 py-5">
            <p className="text-[10px] font-mono uppercase tracking-[0.4em] text-amber-400/80 mb-2">Launch market · United Kingdom</p>
            <p className="text-[#f5f5dc]/55 text-sm leading-relaxed">
              Tax features are currently calibrated for UK musicians (HMRC mileage rates, self-assessment, UK tax year). Additional regions rolling out — the rest of JamJar Pro works for working musicians anywhere.
            </p>
          </div>
        </div>
      </section>

      {/* CTA — Closing track */}
      <section className="relative w-full bg-[#0a0a0f] py-24 px-6 overflow-hidden">
        <div className="pointer-events-none absolute inset-0 opacity-[0.04]" style={{ backgroundImage: NOISE_BG }} />
        <div className="relative max-w-3xl mx-auto text-center">
          <p className="text-[10px] font-mono uppercase tracking-[0.4em] text-amber-400/80 mb-4">Side B · Closing track</p>
          <h2 className="font-display text-4xl md:text-5xl text-[#f5f5dc] leading-tight tracking-tight mb-6">
            Be first on the bill <span className="italic font-light">when the doors open.</span>
          </h2>
          <p className="text-[#f5f5dc]/55 text-base md:text-lg leading-relaxed mb-10 max-w-xl mx-auto">
            Get early access to the only finance platform built around how working musicians actually earn — gigs, invoices, expenses, and tax in one place.
          </p>
          <div className="flex flex-wrap justify-center gap-3 mb-10">
            <span className="inline-flex items-center px-4 py-2.5 rounded-sm border border-white/8 bg-white/[0.03] text-[#f5f5dc]/85 text-[11px] font-mono uppercase tracking-[0.2em]">
              Free deduction checklist on signup
            </span>
            <span className="inline-flex items-center px-4 py-2.5 rounded-sm border border-white/8 bg-white/[0.03] text-[#f5f5dc]/85 text-[11px] font-mono uppercase tracking-[0.2em]">
              Refer 3 musicians → 6 months free
            </span>
          </div>
          <div className="flex flex-col sm:flex-row gap-3 justify-center mb-4">
            <input
              type="email"
              placeholder="you@artistmail.com"
              readOnly
              className="flex-1 min-w-0 max-w-xs rounded-sm bg-white/[0.03] border border-white/8 text-[#f5f5dc] placeholder-[#f5f5dc]/30 px-4 py-3 text-sm font-mono"
            />
            <select disabled className="rounded-sm bg-white/[0.03] border border-white/8 text-[#f5f5dc] px-4 py-3 text-sm font-mono">
              <option>Artist</option>
            </select>
            <button
              type="button"
              className="inline-flex items-center justify-center gap-2 px-7 py-3 bg-amber-500 text-[#0a0a0f] text-xs font-mono uppercase tracking-[0.3em]"
              style={{ clipPath: "polygon(0 0, calc(100% - 10px) 0, 100% 10px, 100% 100%, 10px 100%, 0 calc(100% - 10px))" }}
            >
              Get early access
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
          <p className="text-[10px] text-[#f5f5dc]/30 font-mono uppercase tracking-[0.25em] mt-4">
            Early access rolling out soon · No spam · Unsubscribe anytime
          </p>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-[#050507] text-[#f5f5dc] py-10 border-t border-white/8">
        <div className="max-w-6xl mx-auto px-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-5">
            <span className="font-display italic text-base text-[#f5f5dc]">JamJar Pro</span>
            <span className="hidden sm:inline-block h-3 w-px bg-white/20" />
            <span className="text-[10px] font-mono uppercase tracking-[0.3em] text-[#f5f5dc]/50">Built for musicians, by musicians</span>
          </div>
          <div className="flex items-center gap-8">
            <a href="/privacy" className="text-[10px] font-mono uppercase tracking-[0.3em] text-[#f5f5dc]/50 hover:text-amber-300 transition-colors">Privacy</a>
            <span className="text-[10px] font-mono uppercase tracking-[0.3em] text-[#f5f5dc]/30">© 2026 JamJar Pro</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
