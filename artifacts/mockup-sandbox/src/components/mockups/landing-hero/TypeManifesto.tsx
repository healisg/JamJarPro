import { Button } from "@/components/ui/button";

export function TypeManifesto() {
  return (
    <div className="min-h-[100dvh] bg-[#0a0a0f] flex flex-col font-sans selection:bg-amber-500/30 selection:text-amber-200">
      <header className="flex items-center justify-between px-6 py-8 md:px-12 md:py-10 w-full mx-auto max-w-[1600px]">
        <img 
          src="/__mockup/images/jjp-logo-horizontal-white.png" 
          alt="JamJar Pro" 
          className="h-6 md:h-8 w-auto opacity-90 hover:opacity-100 transition-opacity" 
          onError={(e) => {
            // Fallback in case it wasn't copied to the mockup sandbox correctly
            e.currentTarget.src = "/jjp-logo-horizontal-white.png";
          }}
        />
        <nav className="flex items-center gap-6 md:gap-10">
          <a href="#" className="text-sm font-medium text-white/60 hover:text-white transition-colors">
            Login
          </a>
          <Button className="bg-transparent border border-white/20 text-white hover:bg-white hover:text-black hover:border-white transition-all rounded-none px-6 text-sm h-10 font-medium">
            Get early access
          </Button>
        </nav>
      </header>

      <main className="flex-1 flex flex-col items-center justify-center px-6 w-full max-w-[1400px] mx-auto pb-24">
        <div className="text-center flex flex-col items-center w-full">
          <h1 className="font-['Playfair_Display'] text-[4rem] sm:text-[6rem] md:text-[8rem] lg:text-[10rem] leading-[0.85] tracking-tight text-white w-full">
            Leave nothing
            <br />
            <span className="text-amber-500 italic pr-2 md:pr-4">on the table.</span>
          </h1>
          
          <p className="mt-12 md:mt-16 text-base md:text-xl text-[#e6e4dc]/60 max-w-2xl mx-auto font-light tracking-wide leading-relaxed">
            Track every gig, expense, and mile. Claim every HMRC allowable deduction you deserve. Your books, perfectly balanced.
          </p>

          <div className="mt-16 md:mt-24 flex flex-col items-center gap-8">
            <a href="#" className="group inline-flex items-center gap-4 text-amber-500 text-lg md:text-xl font-medium tracking-wide hover:text-amber-400 transition-colors">
              <span className="border-b border-amber-500/30 group-hover:border-amber-400 pb-1 transition-colors">
                Join the waitlist
              </span>
              <span className="transform group-hover:translate-x-2 transition-transform">→</span>
            </a>
            
            <div className="flex items-center gap-3">
              <div className="h-1.5 w-1.5 rounded-full bg-amber-500"></div>
              <p className="text-[10px] md:text-xs text-white/40 uppercase tracking-widest font-medium">
                Tax-ready for HMRC · Built for UK musicians
              </p>
              <div className="h-1.5 w-1.5 rounded-full bg-amber-500"></div>
            </div>
          </div>
        </div>
      </main>
      
      <div className="fixed bottom-0 left-0 w-full h-32 bg-gradient-to-t from-[#0a0a0f] to-transparent pointer-events-none"></div>
    </div>
  );
}