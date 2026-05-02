export function VinylDisc() {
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
        <div className="flex items-center gap-3.5">
          {/* Mini vinyl disc — echoes the hero record */}
          <div
            className="relative w-10 h-10 rounded-full flex items-center justify-center shrink-0"
            style={{
              background:
                "radial-gradient(circle at center, #f59e0b 0%, #f59e0b 22%, #1a120a 23%, #1a120a 26%, #2a2118 28%, #1c150f 100%)",
              boxShadow:
                "0 0 16px 1px rgba(245, 158, 11, 0.18), inset 0 0 0 1px rgba(245, 200, 130, 0.28), inset 0 0 10px rgba(0,0,0,0.45)",
            }}
          >
            {/* Grooves */}
            <div
              className="absolute inset-0 rounded-full pointer-events-none"
              style={{
                background:
                  "repeating-radial-gradient(circle at center, transparent 0px, transparent 1px, rgba(245, 215, 175, 0.10) 1px, rgba(245, 215, 175, 0.10) 1.5px)",
              }}
            />
            {/* Center label */}
            <div className="relative w-[44%] aspect-square rounded-full bg-amber-500 flex items-center justify-center ring-1 ring-amber-300/40">
              <span className="font-['Playfair_Display'] text-[6px] text-zinc-950 tracking-[0.18em] font-semibold leading-none">
                JJP
              </span>
            </div>
          </div>

          {/* Wordmark */}
          <div className="flex items-baseline gap-1">
            <span className="font-['Playfair_Display'] text-[#f5f5dc] text-[26px] leading-none font-normal tracking-tight">
              JamJar Pro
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
