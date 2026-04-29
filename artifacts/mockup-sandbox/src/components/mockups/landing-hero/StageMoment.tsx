import React, { useState } from "react";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";

export function StageMoment() {
  const [email, setEmail] = useState("");

  return (
    <div className="relative min-h-[900px] h-screen w-full bg-[#0a0a0f] text-white overflow-hidden font-sans">
      {/* Background Image & Overlays */}
      <div 
        className="absolute inset-0 w-full h-full bg-cover bg-center bg-no-repeat transition-transform duration-[20s] ease-out hover:scale-[1.03]"
        style={{ backgroundImage: 'url(/__mockup/images/amber-stage-mic.png)' }}
      />
      
      {/* Cinematic Overlays: Top dark gradient for nav, bottom dark gradient for text, and a warm subtle mix */}
      <div className="absolute inset-0 bg-gradient-to-b from-[#0a0a0f]/90 via-[#0a0a0f]/30 to-[#0a0a0f]/95" />
      <div className="absolute inset-0 bg-gradient-to-r from-[#0a0a0f]/95 via-[#0a0a0f]/50 to-transparent" />

      {/* Main Content Container */}
      <div className="relative z-10 h-full w-full max-w-[1400px] mx-auto px-8 sm:px-12 md:px-16 flex flex-col justify-between pt-10 pb-20">
        
        {/* Navigation */}
        <header className="flex justify-between items-center w-full">
          <div>
            <img src="/__mockup/images/jjp-logo-horizontal-white.png" alt="JamJar Pro" className="h-8 w-auto opacity-90" />
          </div>
          <nav className="flex items-center gap-8 text-sm font-medium tracking-wide">
            <a href="#" className="text-white/60 hover:text-white transition-colors duration-300">Login</a>
            <Button className="bg-white/5 hover:bg-white/10 text-white border border-white/10 rounded-full px-6 transition-all duration-300 backdrop-blur-md">
              Get early access
            </Button>
          </nav>
        </header>

        {/* Hero Content - Placed Asymmetrically (Bottom Left) */}
        <div className="w-full max-w-3xl mb-4 sm:mb-12">
          <h1 className="font-['Playfair_Display'] text-6xl sm:text-7xl md:text-[5.5rem] font-normal tracking-tight text-white leading-[1.05] mb-8">
            The stage is yours.<br />
            <span className="text-amber-500 italic font-medium">Leave nothing behind.</span>
          </h1>
          
          <div className="pl-1 border-l-2 border-amber-500/50 mb-12">
            <p className="text-lg sm:text-xl text-white/75 pl-6 max-w-xl leading-relaxed font-light">
              JamJar Pro captures every gig, expense, and deduction. You play the show; we make sure HMRC gets only what they're owed.
            </p>
          </div>

          {/* CTA Area */}
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 max-w-xl">
            <form className="relative flex w-full max-w-md items-center" onSubmit={(e) => e.preventDefault()}>
              <input 
                type="email" 
                placeholder="Enter your email address" 
                className="w-full bg-[#0f0f1f]/60 border border-white/10 text-white placeholder:text-white/40 rounded-full pl-6 pr-40 py-4 focus:outline-none focus:ring-1 focus:ring-amber-500/50 backdrop-blur-xl transition-all"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
              <Button 
                type="submit"
                className="absolute right-1.5 top-1.5 bottom-1.5 bg-amber-500 hover:bg-amber-400 text-black rounded-full px-6 font-semibold transition-colors flex items-center gap-2 h-auto"
              >
                Join Waitlist
                <ArrowRight className="w-4 h-4" />
              </Button>
            </form>
          </div>

          {/* Trust Microcopy */}
          <div className="mt-8 flex items-center gap-6 text-xs font-semibold text-white/40 uppercase tracking-[0.15em]">
            <span className="flex items-center gap-2">
              <div className="w-1.5 h-1.5 rounded-full bg-amber-500/80" /> 
              Built for UK Musicians
            </span>
            <span className="flex items-center gap-2">
              <div className="w-1.5 h-1.5 rounded-full bg-amber-500/80" /> 
              Tax-ready for HMRC
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
