import { cn } from "@/lib/utils";

interface JamJarLogoProps {
  className?: string;
  size?: number;
  variant?: "default" | "light" | "dark";
}

export function JamJarLogo({ className, size = 40, variant = "default" }: JamJarLogoProps) {
  // Exact colors from the provided image
  const bgColor = "#FBF0D9";
  const jarColor = variant === "light" ? "#FFFFFF" : variant === "dark" ? "#2D3436" : "#461959"; 
  const lidColor = variant === "light" ? "#2D3436" : variant === "dark" ? "#FFFFFF" : "#F7943D";
  const rimColor = "#2A1A2F";
  const noteColor = variant === "light" ? "#2D3436" : variant === "dark" ? "#FFFFFF" : "#F7943D";
  
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      xmlns="http://www.w3.org/2000/svg"
      className={cn("", className)}
    >
      {/* Jar Body - Rounded square with rounded corners */}
      <rect x="25" y="35" width="50" height="50" rx="12" fill={jarColor} />
      
      {/* Jar Lid - Top curved part */}
      <rect x="25" y="16" width="50" height="10" rx="5" fill={lidColor} />
      
      {/* Lid rim - The dark strip between the lid and jar */}
      <rect x="25" y="26" width="50" height="4" fill={rimColor} />
      
      {/* Lid flap with waves */}
      <path 
        d="M25 35 C30 32 33 38 37.5 35 C42 32 45.5 38 50 35 C54.5 32 58 38 62.5 35 C67 32 70 38 75 35 L75 30 L25 30 Z" 
        fill={lidColor} 
      />
      
      {/* Music Note - Exactly matching the image */}
      <path
        d="M46 65 C46 68 50 71 55 68 C60 65 60 60 56 57 C53 55 46 55 46 59 L46 47 C46 45 54 45 57 50 C59 53 57 55 54 54" 
        fill={noteColor}
        stroke={noteColor}
        strokeWidth="0.5"
      />
      
      {/* Note head */}
      <ellipse cx="46" cy="62" rx="8" ry="6" fill={noteColor} />
    </svg>
  );
}
