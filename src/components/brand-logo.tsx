import React from "react";

interface BrandLogoProps {
  compact?: boolean;
}

export function BrandLogo({ compact = false }: BrandLogoProps) {
  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#6366f1] to-[#4f46e5] shadow-sm">
        <svg
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M4 6.5C4 5.12 5.12 4 6.5 4H17.5C18.88 4 20 5.12 20 6.5V14.5C20 15.88 18.88 17 17.5 17H9L4.8 20.3C4.42 20.6 4 20.33 4 19.85V6.5Z"
            fill="rgba(255,255,255,0.22)"
            stroke="#ffffff"
            strokeWidth="1.8"
          />
          <path
            d="M8.5 10.5L11 13L15.8 8.2"
            stroke="#ffffff"
            strokeWidth="2.1"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>
      <div className="flex flex-col leading-none">
        <div className="flex items-baseline gap-0.5 text-[19px] tracking-tight">
          <span className="font-extrabold text-[#181b3a]">CorePrep</span>
          <span className="font-black text-[#6366f1]">X</span>
        </div>
        {!compact && (
          <span className="mt-0.5 text-[8px] font-bold tracking-[0.18em] text-[#64748b] uppercase">
            Practice. Prepare. Perform.
          </span>
        )}
      </div>
    </div>
  );
}
