import { cn } from "@/lib/utils";

interface JamJarLogoProps {
  className?: string;
  size?: number;
  variant?: "default" | "light" | "dark";
}

export function JamJarLogo({ className, size = 40, variant = "default" }: JamJarLogoProps) {
  // Colors based on the provided image
  const jarColor = variant === "light" ? "#FFFFFF" : variant === "dark" ? "#2D3436" : "#461959";
  const noteColor = variant === "light" ? "#2D3436" : variant === "dark" ? "#FFFFFF" : "#FF9B50";
  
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
      
      {/* Jar Lid - Curved top */}
      <rect x="25" y="24" width="50" height="8" rx="4" fill={noteColor} />
      
      {/* Lid seal/rim - thin dark strip between lid and jar */}
      <rect x="25" y="32" width="50" height="3" fill="#2D2D2D" />
      
      {/* Jar Lid Flap - Wavy bottom */}
      <path 
        d="M25 38 C30 42 35 38 40 42 C45 46 50 42 55 46 C60 50 65 46 75 42 L75 36 C65 40 60 44 55 40 C50 36 45 40 40 36 C35 32 30 36 25 32 Z" 
        fill={noteColor} 
      />
      
      {/* Music Note - Based on the provided image */}
      <path
        d="M50 58 L50 45 Q65 45 65 58 Q65 65 50 65 Q35 65 35 58 Q35 51 50 51 Z"
        fill={noteColor}
      />
    </svg>
  );
}
