import { LandingBase } from "./_LandingBase";

export function WithEditorialWordmark() {
  return (
    <LandingBase
      logo={
        <div className="flex items-baseline gap-1.5">
          <span className="font-display text-[#f5f5dc] text-[34px] leading-none font-normal tracking-tight">
            JamJar
          </span>
          <span className="font-display italic text-amber-400 text-[34px] leading-none font-light tracking-tight">
            Pro
          </span>
          <span className="text-amber-400 text-[34px] leading-none font-display -ml-0.5">
            .
          </span>
        </div>
      }
    />
  );
}
