import { LandingBase } from "./_LandingBase";

export function WithVinylDisc() {
  return (
    <LandingBase
      logo={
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
            <div
              className="absolute inset-0 rounded-full pointer-events-none"
              style={{
                background:
                  "repeating-radial-gradient(circle at center, transparent 0px, transparent 1px, rgba(245, 215, 175, 0.10) 1px, rgba(245, 215, 175, 0.10) 1.5px)",
              }}
            />
            <div className="relative w-[44%] aspect-square rounded-full bg-amber-500 flex items-center justify-center ring-1 ring-amber-300/40">
              <span className="font-display text-[6px] text-zinc-950 tracking-[0.18em] font-semibold leading-none">
                JJP
              </span>
            </div>
          </div>
          <div className="flex items-baseline gap-1">
            <span className="font-display text-[#f5f5dc] text-[26px] leading-none font-normal tracking-tight">
              JamJar Pro
            </span>
          </div>
        </div>
      }
    />
  );
}
