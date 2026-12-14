import React from 'react';

interface BuildWiseLogoProps {
  size?: number;
  showWordmark?: boolean;
  subtitle?: string;
}

export function BuildWiseLogo({ size = 34, showWordmark = true, subtitle }: BuildWiseLogoProps) {
  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      <svg
        width={size}
        height={size}
        viewBox="0 0 40 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-label="BUILDWISE AI Geometric Emblem"
      >
        <rect x="2" y="2" width="36" height="36" rx="4" fill="#101114" stroke="#303238" strokeWidth="1.5" />
        {/* Structural Skyscraper Frame */}
        <path d="M10 31V14L20 7L30 14V31" stroke="#FFFFFF" strokeWidth="2.2" strokeLinejoin="round" />
        {/* Internal Engineering Truss & Cantilever */}
        <path d="M10 22H30" stroke="#303238" strokeWidth="1.5" />
        <path d="M15 31V18L20 14L25 18V31" stroke="#E32636" strokeWidth="2.2" strokeLinejoin="round" />
        {/* AI Core Apex Node */}
        <circle cx="20" cy="10.5" r="2.2" fill="#E32636" />
        <rect x="18.5" y="24.5" width="3" height="6.5" fill="#FFFFFF" />
      </svg>
      {showWordmark && (
        <div className="leading-tight">
          <div className="font-display text-sm font-extrabold tracking-wider text-white flex items-center gap-1.5">
            <span>BUILDWISE</span>
            <span className="px-1.5 py-0.5 text-[10px] font-bold bg-[#E32636] text-white rounded-xs tracking-widest">
              AI
            </span>
          </div>
          {subtitle && (
            <div className="text-[10px] tracking-widest uppercase text-[#A5A5A5]">{subtitle}</div>
          )}
        </div>
      )}
    </div>
  );
}
