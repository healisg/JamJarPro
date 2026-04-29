import React from "react";
import { ArrowRight } from "lucide-react";

export function AlbumCover() {
  return (
    <div className="min-h-screen bg-[#0a0a0f] text-white flex flex-col md:flex-row font-['Inter'] selection:bg-amber-500/30">
      {/* Left Column: Image (Side A) */}
      <div className="w-full md:w-1/2 relative bg-[#0f0f1f] flex items-center justify-center p-8 md:p-16 lg:p-24 order-2 md:order-1 border-t md:border-t-0 md:border-r border-white/10">
        <div className="w-full max-w-[500px] aspect-square relative group">
          <div className="absolute -inset-1 bg-amber-500/20 blur-2xl rounded-full opacity-0 group-hover:opacity-100 transition-opacity duration-1000"></div>
          <img
            src="/__mockup/images/album-hero.png"
            alt="Vintage amplifier on dark stage"
            className="w-full h-full object-cover rounded-sm shadow-2xl relative z-10 grayscale-[0.2] contrast-[1.1] sepia-[0.1]"
          />
          {/* Subtle noise overlay */}
          <div className="absolute inset-0 z-20 pointer-events-none opacity-[0.03] mix-blend-overlay" style={{ backgroundImage: 'url("data:image/svg+xml,%3Csvg viewBox=%220 0 200 200%22 xmlns=%22http://www.w3.org/2000/svg%22%3E%3Cfilter id=%22noiseFilter%22%3E%3CfeTurbulence type=%22fractalNoise%22 baseFrequency=%220.65%22 numOctaves=%223%22 stitchTiles=%22stitch%22/%3E%3C/filter%3E%3Crect width=%22100%25%22 height=%22100%25%22 filter=%22url(%23noiseFilter)%22/%3E%3C/svg%3E")' }}></div>
        </div>
        
        {/* Tracklist styling in corner */}
        <div className="absolute bottom-8 left-8 text-[#f5f5dc]/40 font-mono text-[10px] uppercase tracking-widest leading-relaxed hidden md:block">
          <p>01 — The Overpayment</p>
          <p>02 — Missed Deductions</p>
          <p className="text-amber-500/70">03 — Every Mile Counted</p>
          <p>04 — Self Assessment</p>
        </div>
      </div>

      {/* Right Column: Typography & Content (Side B) */}
      <div className="w-full md:w-1/2 flex flex-col px-8 py-12 md:p-16 lg:p-24 order-1 md:order-2 relative">
        {/* Nav */}
        <header className="flex items-center justify-between w-full mb-24 md:mb-auto">
          <img src="/__mockup/images/jjp-logo-horizontal-white.png" alt="JamJar Pro" className="h-6 w-auto" />
          <nav className="flex items-center gap-6">
            <a href="#" className="text-sm font-medium text-[#f5f5dc]/70 hover:text-amber-400 transition-colors">Login</a>
            <a href="#" className="text-sm font-medium text-[#f5f5dc] border border-white/20 px-4 py-1.5 rounded-full hover:bg-white/5 transition-colors">Get early access</a>
          </nav>
        </header>

        {/* Main Content */}
        <div className="flex-1 flex flex-col justify-center max-w-lg mt-12 md:mt-0">
          <h1 className="font-['Playfair_Display'] text-5xl md:text-6xl lg:text-[5.5rem] leading-[0.95] tracking-tight text-[#f5f5dc] mb-8">
            Never miss a <span className="italic text-amber-500 font-light pr-2">deduction.</span>
          </h1>

          {/* Liner Notes Metadata Block */}
          <div className="grid grid-cols-2 gap-x-8 gap-y-6 border-l-2 border-amber-500/50 pl-6 mb-12">
            <div>
              <p className="text-[10px] text-[#f5f5dc]/50 uppercase tracking-[0.2em] mb-1 font-mono">For</p>
              <p className="text-sm text-[#f5f5dc] font-medium tracking-wide">Working musicians</p>
            </div>
            <div>
              <p className="text-[10px] text-[#f5f5dc]/50 uppercase tracking-[0.2em] mb-1 font-mono">Location</p>
              <p className="text-sm text-[#f5f5dc] font-medium tracking-wide">United Kingdom</p>
            </div>
            <div>
              <p className="text-[10px] text-[#f5f5dc]/50 uppercase tracking-[0.2em] mb-1 font-mono">Feature</p>
              <p className="text-sm text-[#f5f5dc] font-medium tracking-wide">HMRC Tax-ready</p>
            </div>
            <div>
              <p className="text-[10px] text-[#f5f5dc]/50 uppercase tracking-[0.2em] mb-1 font-mono">Format</p>
              <p className="text-sm text-[#f5f5dc] font-medium tracking-wide">Web, iOS, Android</p>
            </div>
          </div>

          <p className="text-lg text-[#f5f5dc]/70 leading-relaxed mb-12 max-w-md font-light">
            Every gig logged, every expense captured, every mileage mile counted. Stop doing your books manually and keep what you earn.
          </p>

          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-6">
            <button className="group relative inline-flex items-center gap-3 text-lg font-medium text-amber-400 hover:text-amber-300 transition-colors pb-1">
              Get early access
              <ArrowRight className="w-5 h-5 transition-transform group-hover:translate-x-1" />
              <span className="absolute bottom-0 left-0 w-full h-[1px] bg-amber-400/30 group-hover:bg-amber-400/60 transition-colors"></span>
            </button>
            <span className="text-xs text-[#f5f5dc]/40 font-mono uppercase tracking-widest hidden sm:block">• No spam</span>
          </div>
        </div>

        {/* Footer/Bottom text */}
        <div className="mt-24 md:mt-auto pt-8 border-t border-white/10 flex justify-between items-center text-[10px] text-[#f5f5dc]/30 font-mono uppercase tracking-widest">
          <span>Vol. 1</span>
          <span>JamJar Pro 2025</span>
        </div>
      </div>
    </div>
  );
}
