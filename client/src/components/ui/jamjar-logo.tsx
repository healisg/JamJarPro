import { cn } from "@/lib/utils";

interface JamJarLogoProps {
  className?: string;
  size?: number;
  variant?: "default" | "light" | "dark";
}

export function JamJarLogo({ className, size = 40, variant = "default" }: JamJarLogoProps) {
  // Exact colors from the provided image
  const jarPurple = "#3B2042"; // Dark purple for jar body
  const jarOrange = "#F7941D"; // Orange for lid and music note
  const textColor = variant === "light" ? "#FFFFFF" : variant === "dark" ? "#FFFFFF" : "#3B2042";
  
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 80 80"
      xmlns="http://www.w3.org/2000/svg"
      className={cn("", className)}
    >
      {/* Jar Body - rounded rectangle */}
      <rect 
        x="15" 
        y="20" 
        width="50" 
        height="50" 
        rx="10" 
        fill={variant === "light" ? "#FFFFFF" : jarPurple} 
      />
      
      {/* Jar Lid - top curved part */}
      <rect 
        x="15" 
        y="10" 
        width="50" 
        height="10" 
        rx="5" 
        fill={variant === "light" ? "#2D3436" : jarOrange} 
      />
      
      {/* Dark rim below lid */}
      <rect 
        x="15" 
        y="18" 
        width="50" 
        height="4" 
        fill="#2A1730" 
      />
      
      {/* Wavy part connecting lid to jar */}
      <path 
        d="M15 22 C20 26 25 22 32 26 C39 30 45 26 52 26 C59 22 65 26 65 22 L65 20 L15 20 Z" 
        fill={variant === "light" ? "#2D3436" : jarOrange} 
      />
      
      {/* Music Note in center of jar */}
      <path 
        d="M32 50 Q32 40 40 43 L40 55 Q40 65 32 60 Z" 
        fill={variant === "light" ? "#2D3436" : jarOrange} 
        stroke="none"
      />
      <circle 
        cx="32" 
        cy="50" 
        r="6" 
        fill={variant === "light" ? "#2D3436" : jarOrange} 
      />
    </svg>
  );
}
