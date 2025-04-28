import { cn } from "@/lib/utils";

interface JamJarLogoProps {
  className?: string;
  size?: number;
  variant?: "default" | "light" | "dark";
}

export function JamJarLogo({ className, size = 40, variant = "default" }: JamJarLogoProps) {
  // Define colors based on variant
  const jarColor = variant === "light" ? "#FFFFFF" : variant === "dark" ? "#2D3436" : "#461959";
  const accentColor = variant === "light" ? "#FFFFFF" : variant === "dark" ? "#2D3436" : "#FF4B8C";
  const noteColor = variant === "light" ? "#2D3436" : variant === "dark" ? "#FFFFFF" : "#FF9B50";
  
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      xmlns="http://www.w3.org/2000/svg"
      className={cn("", className)}
    >
      {/* Jar Body */}
      <rect x="20" y="35" width="60" height="60" rx="10" fill={jarColor} />
      
      {/* Jar Lid */}
      <rect x="20" y="25" width="60" height="10" fill={noteColor} />
      <path d="M20 35 L15 30 L85 30 L80 35 Z" fill={noteColor} />
      <rect x="25" y="20" width="50" height="5" rx="2" fill={noteColor} />
      
      {/* Music Note */}
      <path
        d="M55 50 Q65 45 65 65 Q65 75 55 75 Q45 75 45 65 Q45 55 55 55 L55 50"
        fill={noteColor}
        stroke={noteColor}
        strokeWidth="2"
      />
      <circle cx="50" cy="65" r="5" fill={noteColor} />
    </svg>
  );
}
