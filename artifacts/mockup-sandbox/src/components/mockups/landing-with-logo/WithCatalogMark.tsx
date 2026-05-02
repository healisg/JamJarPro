import { LandingBase } from "./_LandingBase";

export function WithCatalogMark() {
  return (
    <LandingBase
      logo={
        <div className="flex flex-col leading-none">
          <span className="font-display text-[#f5f5dc] text-[18px] tracking-[0.5em] uppercase font-normal">
            JamJar Pro
          </span>
          <span className="text-[8px] text-[#f5f5dc]/55 tracking-[0.4em] uppercase mt-1.5 font-mono">
            JJP-001 · A working musician's record
          </span>
        </div>
      }
    />
  );
}
