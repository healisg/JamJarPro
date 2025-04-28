import React from "react";

export default function Logo({ className = "", width = 40, height = 40 }: { className?: string, width?: number, height?: number }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 500 500"
      width={width}
      height={height}
      className={className}
    >
      <g>
        <rect 
          x="150" 
          y="150" 
          width="200" 
          height="250" 
          rx="20" 
          ry="20" 
          fill="#472B5B" 
        />
        <path 
          d="M150,230 C150,230 200,250 250,250 C300,250 350,230 350,230" 
          fill="#F0933B"
        />
        <rect 
          x="150" 
          y="130" 
          width="200" 
          height="50" 
          rx="15" 
          ry="15" 
          fill="#F0933B" 
        />
        <rect 
          x="150" 
          y="170" 
          width="200" 
          height="15" 
          fill="#472B5B" 
        />
        <path 
          d="M240,240 C240,240 245,270 260,290 C275,310 290,320 290,320 L290,250 C290,250 275,230 260,225 C245,220 240,240 240,240 Z" 
          fill="#F0933B" 
        />
      </g>
    </svg>
  );
}
