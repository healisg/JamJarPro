import { ArrowRight } from "lucide-react";

export function AlbumCover() {
  return (
    <div
      className="min-h-screen text-white font-['Inter'] selection:bg-amber-500/30 relative overflow-hidden"
      style={{
        background:
          "radial-gradient(ellipse at 30% 40%, #14101a 0%, #0a0a0f 60%, #050507 100%)",
      }}
    >
      {/* Paper / cardboard grain */}
      <div
        className="absolute inset-0 pointer-events-none opacity-[0.06] mix-blend-overlay z-0"
        style={{
          backgroundImage:
            'url("data:image/svg+xml,%3Csvg viewBox=%220 0 400 400%22 xmlns=%22http://www.w3.org/2000/svg%22%3E%3Cfilter id=%22n%22%3E%3CfeTurbulence type=%22fractalNoise%22 baseFrequency=%220.85%22 numOctaves=%222%22 stitchTiles=%22stitch%22/%3E%3C/filter%3E%3Crect width=%22100%25%22 height=%22100%25%22 filter=%22url(%23n)%22/%3E%3C/svg%3E")',
        }}
      />
      {/* Soft warm glow behind sleeve */}
      <div
        className="absolute -left-32 top-1/3 w-[600px] h-[600px] rounded-full pointer-events-none z-0"
        style={{
          background:
            "radial-gradient(circle, rgba(245,158,11,0.18) 0%, rgba(245,158,11,0) 60%)",
          filter: "blur(40px)",
        }}
      />

      {/* Top nav strip */}
      <header className="relative z-30 flex items-center justify-between px-8 md:px-14 lg:px-20 pt-8">
        <img
          src="/__mockup/images/jjp-logo-horizontal-white.png"
          alt="JamJar Pro"
          className="h-6 w-auto"
        />
        <nav className="flex items-center gap-6">
          <a
            href="#"
            className="text-sm text-[#f5f5dc]/60 hover:text-amber-400 transition-colors"
          >
            Login
          </a>
          <a
            href="#"
            className="text-sm text-[#f5f5dc] border border-white/20 px-4 py-1.5 rounded-full hover:bg-white/5 transition-colors"
          >
            Get early access
          </a>
        </nav>
      </header>

      {/* Main composition */}
      <div className="relative z-10 grid grid-cols-1 lg:grid-cols-[1.05fr_1fr] gap-10 lg:gap-16 px-8 md:px-14 lg:px-20 pt-16 pb-12 max-w-[1400px] mx-auto">
        {/* ========== LEFT: PHYSICAL SLEEVE ========== */}
        <div className="relative flex items-center justify-center min-h-[560px] lg:min-h-[680px]">
          {/* Vinyl record peeking out from behind sleeve (top) */}
          <div
            className="absolute top-[10%] left-1/2 -translate-x-[38%] z-10 w-[78%] aspect-square rounded-full"
            style={{
              transform: "translate(-38%, -42%)",
              background:
                "radial-gradient(circle at center, #f59e0b 0%, #f59e0b 6%, #18181b 7%, #0a0a0f 100%)",
              boxShadow:
                "0 30px 60px -20px rgba(0,0,0,0.9), inset 0 0 60px rgba(0,0,0,0.6)",
            }}
          >
            {/* Vinyl grooves */}
            <div
              className="absolute inset-0 rounded-full opacity-40"
              style={{
                background:
                  "repeating-radial-gradient(circle at center, transparent 0px, transparent 2px, rgba(255,255,255,0.04) 2px, rgba(255,255,255,0.04) 3px)",
              }}
            />
            {/* Center label */}
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="w-[32%] aspect-square rounded-full bg-amber-500 flex items-center justify-center shadow-inner">
                <span className="font-['Playfair_Display'] text-[10px] text-zinc-950 tracking-[0.3em]">
                  JJP
                </span>
              </div>
            </div>
          </div>

          {/* The sleeve — printed cardboard album cover */}
          <div
            className="relative z-20 w-full max-w-[520px] aspect-square"
            style={{
              transform: "rotate(-1.5deg)",
              filter:
                "drop-shadow(0 50px 60px rgba(0,0,0,0.7)) drop-shadow(0 20px 25px rgba(0,0,0,0.5))",
            }}
          >
            {/* Cardboard outer frame */}
            <div
              className="absolute inset-0 rounded-[2px]"
              style={{
                background: "#1a1410",
                boxShadow:
                  "inset 0 0 0 1px rgba(255,255,255,0.06), inset 0 0 30px rgba(0,0,0,0.6)",
              }}
            >
              {/* Inner printed area */}
              <div
                className="absolute inset-[10px] overflow-hidden rounded-[1px]"
                style={{
                  background: "#0a0805",
                }}
              >
                {/* Cover image */}
                <img
                  src="/__mockup/images/album-hero.png"
                  alt="A vintage amplifier on a darkened stage"
                  className="absolute inset-0 w-full h-full object-cover"
                  style={{
                    filter:
                      "contrast(1.15) saturate(0.95) sepia(0.08) brightness(0.95)",
                  }}
                />

                {/* Image grain */}
                <div
                  className="absolute inset-0 pointer-events-none opacity-[0.12] mix-blend-overlay"
                  style={{
                    backgroundImage:
                      'url("data:image/svg+xml,%3Csvg viewBox=%220 0 200 200%22 xmlns=%22http://www.w3.org/2000/svg%22%3E%3Cfilter id=%22n%22%3E%3CfeTurbulence type=%22fractalNoise%22 baseFrequency=%221.2%22 numOctaves=%222%22 stitchTiles=%22stitch%22/%3E%3C/filter%3E%3Crect width=%22100%25%22 height=%22100%25%22 filter=%22url(%23n)%22/%3E%3C/svg%3E")',
                  }}
                />

                {/* Vignette */}
                <div
                  className="absolute inset-0 pointer-events-none"
                  style={{
                    background:
                      "radial-gradient(ellipse at center, transparent 40%, rgba(0,0,0,0.55) 100%)",
                  }}
                />

                {/* Top printed strip — artist & catalog */}
                <div className="absolute top-0 left-0 right-0 px-6 pt-5 flex items-start justify-between z-10">
                  <div>
                    <p className="font-['Playfair_Display'] text-[11px] text-[#f5f5dc] tracking-[0.5em] uppercase">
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

                {/* Bottom printed area — album title */}
                <div className="absolute bottom-0 left-0 right-0 px-6 pb-6 z-10">
                  <div className="border-t border-[#f5f5dc]/20 pt-3 flex items-end justify-between gap-4">
                    <div>
                      <p className="text-[8px] text-[#f5f5dc]/50 tracking-[0.4em] uppercase font-mono mb-1">
                        Vol. 01
                      </p>
                      <h2 className="font-['Playfair_Display'] italic text-amber-400 text-2xl md:text-[28px] leading-none">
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

            {/* "First Press" sticker — circular, slightly outside the sleeve */}
            <div
              className="absolute -top-3 -right-3 z-30 w-[88px] h-[88px] rounded-full flex items-center justify-center text-center"
              style={{
                background: "#f59e0b",
                transform: "rotate(12deg)",
                boxShadow:
                  "0 8px 16px rgba(245,158,11,0.35), inset 0 0 0 2px rgba(0,0,0,0.15), inset 0 0 0 4px #f59e0b",
              }}
            >
              <div className="text-zinc-950">
                <p className="text-[8px] tracking-[0.2em] font-bold leading-tight">
                  ★
                </p>
                <p className="text-[8px] tracking-[0.15em] font-bold leading-tight">
                  FIRST
                </p>
                <p className="text-[8px] tracking-[0.15em] font-bold leading-tight">
                  PRESS
                </p>
                <p className="text-[7px] tracking-[0.1em] font-mono leading-tight mt-0.5">
                  2026
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* ========== RIGHT: BACK COVER ========== */}
        <div className="relative flex flex-col justify-center pt-4 lg:pt-0">
          {/* Tiny "presents" line */}
          <p className="text-[10px] text-[#f5f5dc]/40 tracking-[0.4em] uppercase font-mono mb-5">
            JamJar Pro Records presents
          </p>

          {/* Headline */}
          <h1 className="font-['Playfair_Display'] text-[#f5f5dc] text-5xl md:text-6xl lg:text-[5.25rem] leading-[0.95] tracking-tight mb-10">
            Never miss a{" "}
            <span className="italic text-amber-400 font-light">
              deduction.
            </span>
          </h1>

          {/* TRACKLISTING — back of sleeve style */}
          <div className="grid grid-cols-2 gap-x-8 gap-y-3 mb-10">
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
                <Track n="01" title="Gigs Logged" t="3:42" />
                <Track n="02" title="Invoices Sent" t="2:18" />
                <Track n="03" title="Mileage Counted" t="4:01" />
                <Track n="04" title="Expenses Captured" t="3:55" />
              </ul>
            </div>
            <div>
              <div className="flex items-baseline justify-between border-b border-white/10 pb-1.5 mb-3">
                <p className="text-[10px] text-amber-400/80 tracking-[0.3em] font-mono uppercase">
                  Side B
                </p>
                <p className="text-[8px] text-[#f5f5dc]/30 tracking-[0.2em] font-mono uppercase">
                  The Tax Return
                </p>
              </div>
              <ul className="space-y-1.5 text-[13px] text-[#f5f5dc]/85">
                <Track n="05" title="Self Assessment" t="5:33" />
                <Track n="06" title="Allowable Expenses" t="4:12" />
                <Track n="07" title="Class 2 & 4 NI" t="2:48" />
                <Track n="08" title="Tax Year Closed" t="6:20" highlight />
              </ul>
            </div>
          </div>

          {/* Liner-notes paragraph (compressed credits feel) */}
          <p className="text-[13px] text-[#f5f5dc]/55 leading-relaxed font-light mb-8 max-w-[44ch] italic font-['Cormorant_Garamond']">
            "Recorded for working musicians across the United Kingdom.
            Every gig, every mile, every receipt — pressed into one calm,
            HMRC-ready record. No track left off."
          </p>

          {/* CTA — "stamped" feel */}
          <div className="flex items-center gap-6 mb-10">
            <button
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

          {/* Bottom strip — barcode + catalog + copyright (proper back-cover) */}
          <div className="mt-2 pt-5 border-t border-white/10 flex items-end justify-between gap-6 flex-wrap">
            {/* Fake barcode */}
            <div className="flex flex-col">
              <div className="flex items-end h-10 gap-[2px]">
                {BARCODE.map((w, i) => (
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

            {/* Right-side meta */}
            <div className="text-right">
              <p className="text-[9px] text-[#f5f5dc]/50 tracking-[0.3em] font-mono uppercase mb-1">
                JJP-001 · Made in the UK
              </p>
              <p className="text-[9px] text-[#f5f5dc]/30 tracking-[0.3em] font-mono uppercase">
                ℗ © 2026 JamJar Pro Records
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function Track({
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
          highlight
            ? "text-amber-400 font-medium"
            : "text-[#f5f5dc]/85"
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

const BARCODE = [
  2, 1, 3, 1, 2, 1, 1, 2, 3, 1, 1, 2, 2, 1, 3, 1, 2, 2, 1, 1, 3, 2, 1, 2, 1,
  3, 1, 2, 1, 1, 2, 3, 1, 2, 2, 1, 3, 1, 1, 2, 2, 1, 1, 3, 2,
];
