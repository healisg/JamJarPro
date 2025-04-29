import { cn } from "@/lib/utils";

interface JamJarLogoProps {
  className?: string;
  size?: number;
  variant?: "default" | "light" | "dark";
}

export function JamJarLogo({ className, size = 40, variant = "default" }: JamJarLogoProps) {
  // Exact colors from the provided image - using exact color codes
  const purple = "#461959"; // Dark purple for jar body
  const orange = "#F7943D"; // Orange for lid and notes
  const darkPurple = "#2A1A2F"; // Very dark purple for the rim
  
  // Set colors based on variant
  const jarColor = variant === "light" ? "#FFFFFF" : variant === "dark" ? "#2D3436" : purple;
  const lidColor = variant === "light" ? "#2D3436" : variant === "dark" ? "#FFFFFF" : orange;
  const rimColor = variant === "light" ? "#888888" : variant === "dark" ? "#000000" : darkPurple;
  
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      xmlns="http://www.w3.org/2000/svg"
      className={cn("", className)}
    >
      {/* Jar Body - matching the exact rounded square shape */}
      <rect x="30" y="30" width="40" height="40" rx="8" fill={jarColor} />
      
      {/* Jar Lid - Top rounded part */}
      <rect x="30" y="18" width="40" height="8" rx="4" fill={lidColor} />
      
      {/* Dark rim between lid and jar */}
      <rect x="30" y="26" width="40" height="4" fill={rimColor} />
      
      {/* Wavy bottom part of the lid */}
      <path 
        d="M30 34 C33 36 36 34 40 36 C44 38 47 36 50 38 C53 36 56 38 60 36 C64 34 67 36 70 34 L70 30 L30 30 Z" 
        fill={lidColor} 
      />
      
      {/* Music Note - single eighth note with stem and flag */}
      <g transform="translate(40, 40) scale(0.2)">
        <ellipse cx="50" cy="70" rx="30" ry="22" fill={lidColor} />
        <path d="M80 70 L80 0 C90 10 100 5 110 -5" stroke={lidColor} strokeWidth="12" fill="none" />
      </g>
    </svg>
  );
}
