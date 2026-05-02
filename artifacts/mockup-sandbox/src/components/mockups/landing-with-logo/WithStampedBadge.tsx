import { LandingBase } from "./_LandingBase";

export function WithStampedBadge() {
  return (
    <LandingBase
      logo={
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
            <span className="font-display italic text-zinc-950 text-[22px] leading-none font-semibold tracking-tight">
              JJP
            </span>
          </div>
          <div className="flex flex-col leading-none">
            <span className="text-[12px] text-[#f5f5dc] tracking-[0.4em] uppercase font-mono">
              JamJar Pro
            </span>
            <span className="text-[8px] text-[#f5f5dc]/45 tracking-[0.35em] uppercase font-mono mt-1">
              Est. MMXXVI
            </span>
          </div>
        </div>
      }
    />
  );
}
