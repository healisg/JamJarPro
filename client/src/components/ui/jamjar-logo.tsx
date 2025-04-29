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
      height={size * 1.2}
      viewBox="0 0 100 120"
      xmlns="http://www.w3.org/2000/svg"
      className={cn("", className)}
    >
      <g>
        {/* Main jar body */}
        <path
          d="M35 35 L30 80 C30 82 32 85 35 85 L65 85 C68 85 70 82 70 80 L65 35 L35 35"
          fill={variant === "light" ? "#FFFFFF" : "#6B48FF"}
          stroke={variant === "dark" ? "#FFFFFF" : "#2D3436"}
          strokeWidth="3"
          strokeLinejoin="round"
        />
        
        {/* Jar lid */}
        <path
          d="M30 35 L70 35 L67 25 C67 23 65 22 62 22 L38 22 C35 22 33 23 33 25 L30 35"
          fill={variant === "light" ? "#2D3436" : "#FF4B8C"}
          stroke={variant === "dark" ? "#FFFFFF" : "#2D3436"}
          strokeWidth="3"
          strokeLinejoin="round"
        />
        
        {/* Music note */}
        <path
          d="M45 65 L45 45 L55 45 L55 65 Q55 75 45 75 Q35 75 35 65 Q35 55 45 55"
          fill={variant === "light" ? "#2D3436" : "#1ED760"}
          stroke={variant === "dark" ? "#FFFFFF" : "#2D3436"}
          strokeWidth="2"
        />
        
        {/* Text: JamJar Pro */}
        <text
          x="50"
          y="110"
          fontFamily="Arial, sans-serif"
          fontSize="16"
          fontWeight="bold"
          textAnchor="middle"
          fill={variant === "dark" ? "#FFFFFF" : "#2D3436"}
        >
          JamJar Pro
        </text>
      </g>
    </svg>
  );
}
