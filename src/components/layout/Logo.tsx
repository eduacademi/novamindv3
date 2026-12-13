import React from "react";

export function Logo({ className = "" }: { className?: string }) {
  return (
    <div className={`flex items-center gap-2.5 ${className}`}>
      <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-white shadow-card">
        <svg viewBox="0 0 24 24" className="h-4.5 w-4.5" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <circle cx="6" cy="6" r="2.2" />
          <circle cx="18" cy="8" r="2.2" />
          <circle cx="10" cy="18" r="2.2" />
          <path d="M8 7l8 1M7.2 8l2 8M11.8 16.6l5-6.8" />
        </svg>
      </span>
      <span className="text-[15px] font-semibold tracking-tight text-fg">NovaMind</span>
    </div>
  );
}
