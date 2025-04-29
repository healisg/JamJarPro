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
      {/* Modern Jar Shape */}
      <defs>
        <linearGradient id="jarGradient" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={variant === "light" ? "#FFFFFF" : "#6B48FF"} />
          <stop offset="100%" stopColor={variant === "light" ? "#F0F0F0" : "#8A70FF"} />
        </linearGradient>
      </defs>

      {/* Jar Body */}
      <path 
        d="M25 35 C25 30 28 28 33 28 L67 28 C72 28 75 30 75 35 L72 75 C72 80 70 82 65 82 L35 82 C30 82 28 80 28 75 L25 35Z" 
        fill="url(#jarGradient)"
        stroke={variant === "light" ? "#E0E0E0" : "#5A3FD6"}
        strokeWidth="1"
      />
      
      {/* Jar Lid */}
      <path 
        d="M30 28 L70 28 L72 23 C72 20 70 18 67 18 L33 18 C30 18 28 20 28 23 L30 28Z" 
        fill={lidColor}
        stroke={variant === "light" ? "#D0D0D0" : "#4A2FC0"}
        strokeWidth="1"
      />
      
      {/* Music Notes */}
      <g transform="translate(38, 45)">
        <path 
          d="M5 20 L5 5 C7 3 12 4 12 7 L12 22 C10 20 5 19 5 22 Z" 
          fill={variant === "light" ? "#2D3436" : "#FF4B8C"}
        />
        <circle cx="5" cy="22" r="4" fill={variant === "light" ? "#2D3436" : "#FF4B8C"} />
      </g>
      
      <g transform="translate(53, 40)">
        <path 
          d="M5 20 L5 5 C7 3 12 4 12 7 L12 22 C10 20 5 19 5 22 Z" 
          fill={variant === "light" ? "#2D3436" : "#1ED760"}
        />
        <circle cx="5" cy="22" r="4" fill={variant === "light" ? "#2D3436" : "#1ED760"} />
      </g>
      
      {/* Sound Waves */}
      <path 
        d="M18 50 Q22 45 18 40 M14 55 Q20 45 14 35" 
        stroke={variant === "light" ? "#2D3436" : "#FF4B8C"}
        strokeWidth="2"
        fill="none"
      />
      
      <path 
        d="M82 50 Q78 45 82 40 M86 55 Q80 45 86 35" 
        stroke={variant === "light" ? "#2D3436" : "#1ED760"}
        strokeWidth="2"
        fill="none"
      />
    </svg>
  );
}
