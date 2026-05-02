export function StampedBadge() {
  return (
    <div
      className="min-h-screen w-full flex items-stretch font-['Inter'] text-white"
      style={{
        minHeight: "100vh",
        width: "100%",
        display: "flex",
        alignItems: "stretch",
        background:
          "radial-gradient(ellipse at 30% 40%, #14101a 0%, #0a0a0f 60%, #050507 100%)",
      }}
    >
      {/* Paper grain */}
      <div
        className="absolute inset-0 pointer-events-none opacity-[0.06] mix-blend-overlay z-0"
        style={{
          backgroundImage:
            'url("data:image/svg+xml,%3Csvg viewBox=%220 0 400 400%22 xmlns=%22http://www.w3.org/2000/svg%22%3E%3Cfilter id=%22n%22%3E%3CfeTurbulence type=%22fractalNoise%22 baseFrequency=%220.85%22 numOctaves=%222%22 stitchTiles=%22stitch%22/%3E%3C/filter%3E%3Crect width=%22100%25%22 height=%22100%25%22 filter=%22url(%23n)%22/%3E%3C/svg%3E")',
        }}
      />

      <header className="relative z-10 flex-1 flex items-center justify-between px-14 py-6 max-w-[1400px] mx-auto w-full">
        {/* === LOGO LOCKUP === */}
        <div className="flex items-center gap-4">
          {/* Stamped seal — corner-clipped amber block */}
          <div
            className="relative flex items-center justify-center bg-amber-400 px-3.5 py-2"
            style={{
              clipPath:
                "polygon(8% 0, 100% 0, 100% 78%, 92% 100%, 0 100%, 0 22%)",
              boxShadow:
                "0 0 0 1px rgba(0,0,0,0.4), 0 6px 18px rgba(245,158,11,0.22)",
            }}
          >
            <span className="font-['Playfair_Display'] italic text-zinc-950 text-[22px] leading-none font-semibold tracking-tight">
              JJP
            </span>
          </div>

          {/* Wordmark beside the seal */}
          <div className="flex flex-col leading-none">
            <span className="text-[12px] text-[#f5f5dc] tracking-[0.4em] uppercase font-mono">
              JamJar Pro
            </span>
            <span className="text-[8px] text-[#f5f5dc]/45 tracking-[0.35em] uppercase font-mono mt-1">
              Est. MMXXVI
            </span>
          </div>
        </div>

        {/* === NAV (mirrors real landing page) === */}
        <nav className="flex items-center gap-3 md:gap-7">
          <a href="#painpoints" className="hidden md:inline text-sm text-[#f5f5dc]/60 hover:text-amber-400 transition-colors">
            Why JamJar
          </a>
          <a href="#preview" className="hidden md:inline text-sm text-[#f5f5dc]/60 hover:text-amber-400 transition-colors">
            Preview
          </a>
          <a href="#features" className="hidden md:inline text-sm text-[#f5f5dc]/60 hover:text-amber-400 transition-colors">
            Features
          </a>
          <a href="/auth" className="text-sm text-[#f5f5dc]/60 hover:text-amber-400 transition-colors">
            Login
          </a>
          <button className="text-sm text-[#f5f5dc] border border-white/20 px-4 py-1.5 rounded-full hover:bg-white/5 transition-colors">
            Get early access
          </button>
        </nav>
      </header>
    </div>
  );
}
