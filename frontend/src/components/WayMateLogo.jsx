import React from 'react';

export default function WayMateLogo({ variant = 'light', size = 'md' }) {
  const isDark = variant === 'dark';
  const boxSize = size === 'sm' ? 'h-6 w-6' : 'h-7 w-7';
  const textSize = size === 'sm' ? 'text-[16px]' : 'text-[17px]';

  return (
    <span className="inline-flex items-center gap-2 select-none">
      <svg viewBox="0 0 32 32" fill="none" className={`${boxSize} flex-shrink-0`} aria-hidden="true">
        <rect
          width="32"
          height="32"
          rx="7"
          fill={isDark ? '#f6f4ef' : '#164e3b'}
        />
        <circle
          cx="10"
          cy="20"
          r="2.6"
          stroke={isDark ? '#171513' : '#f6f4ef'}
          strokeWidth="1.9"
        />
        <line
          x1="12.4"
          y1="18.5"
          x2="19.6"
          y2="13.5"
          stroke={isDark ? '#171513' : '#f6f4ef'}
          strokeWidth="1.9"
          strokeLinecap="round"
        />
        <circle
          cx="22"
          cy="12"
          r="2.6"
          fill={isDark ? '#171513' : '#f6f4ef'}
        />
      </svg>
      <span
        className={`font-sans font-semibold tracking-[-0.01em] leading-none ${textSize} ${
          isDark ? 'text-[#f6f4ef]' : 'text-[#1b1917]'
        }`}
      >
        WayMate
      </span>
    </span>
  );
}
