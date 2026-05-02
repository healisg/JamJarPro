import { cn } from "@/lib/utils";

interface EditorialWordmarkProps {
  className?: string;
  size?: "xs" | "sm" | "md" | "lg";
  tone?: "auto" | "cream";
}

const SIZE_MAP = {
  xs: "text-sm",
  sm: "text-base",
  md: "text-[22px]",
  lg: "text-[28px]",
};

export function EditorialWordmark({
  className,
  size = "md",
  tone = "auto",
}: EditorialWordmarkProps) {
  const sz = SIZE_MAP[size];
  const baseTone =
    tone === "cream"
      ? "text-[#f5f5dc]"
      : "text-foreground dark:text-[#f5f5dc]";

  return (
    <span
      className={cn("inline-flex items-baseline gap-1.5", className)}
      aria-label="JamJar Pro"
    >
      <span
        className={cn(
          "font-['Playfair_Display'] leading-none font-normal tracking-tight",
          sz,
          baseTone,
        )}
      >
        JamJar
      </span>
      <span
        className={cn(
          "font-['Playfair_Display'] italic leading-none font-normal tracking-tight text-amber-500 dark:text-amber-400",
          sz,
        )}
      >
        Pro
      </span>
      <span
        className={cn(
          "font-['Playfair_Display'] leading-none -ml-0.5 text-amber-500 dark:text-amber-400",
          sz,
        )}
      >
        .
      </span>
    </span>
  );
}
