import React from 'react';

export const Logo = ({ className = "w-10 h-10" }: { className?: string }) => (
  <svg 
    className={className} 
    viewBox="0 0 100 100" 
    fill="none" 
    xmlns="http://www.w3.org/2000/svg"
  >
    <path 
      d="M10 50C15 50 18 65 25 65C32 65 35 45 42 45C49 45 52 75 60 75C68 75 71 25 80 25C89 25 92 40 95 40" 
      stroke="url(#paint0_linear)" 
      strokeWidth="6" 
      strokeLinecap="round" 
      strokeLinejoin="round"
    />
    <defs>
      <linearGradient id="paint0_linear" x1="10" y1="50" x2="95" y2="50" gradientUnits="userSpaceOnUse">
        <stop stopColor="#FF8A00" />
        <stop offset="0.33" stopColor="#FF006B" />
        <stop offset="0.66" stopColor="#9747FF" />
        <stop offset="1" stopColor="#00D1FF" />
      </linearGradient>
    </defs>
  </svg>
);
