import React from "react";

export function OrbitlyLogo({ className = "h-8 w-8" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <rect width="40" height="40" rx="11" fill="#102A43" />
      <circle cx="20" cy="20" r="11" stroke="#0F766E" strokeWidth="2.2" />
      <ellipse
        cx="20"
        cy="20"
        rx="14.5"
        ry="5.5"
        transform="rotate(-24 20 20)"
        stroke="#D6A84B"
        strokeWidth="1.9"
      />
      <circle cx="20" cy="20" r="3.6" fill="#FFFFFF" />
      <circle cx="30.5" cy="14.5" r="2" fill="#D6A84B" />
    </svg>
  );
}
