import type { ReactNode } from "react";
import { YouSheet } from "@/components/planner/YouSheet";

export function SafarMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" aria-hidden="true" className={className}>
      <rect width="64" height="64" rx="16" className="fill-primary" />
      <path
        d="M32 10l6.5 15.5L54 32l-15.5 6.5L32 54l-6.5-15.5L10 32l15.5-6.5z"
        className="fill-primary-foreground"
      />
      <circle cx="32" cy="32" r="4" className="fill-primary" />
    </svg>
  );
}

export function Header({ left }: { left?: ReactNode }) {
  return (
    <header className="sticky top-0 z-20 bg-background/90 backdrop-blur-sm">
      <div className="mx-auto grid h-16 max-w-2xl grid-cols-[1fr_auto_1fr] items-center px-5">
        <div className="flex justify-start">{left}</div>
        <div className="flex items-center gap-2">
          <SafarMark className="size-6" />
          <span className="font-display text-xl font-semibold tracking-tight">Saarthi</span>
        </div>
        <div className="flex justify-end">
          <YouSheet />
        </div>
      </div>
    </header>
  );
}

export const headerButton =
  "inline-flex h-10 items-center gap-1.5 rounded-full px-2.5 text-sm font-medium text-foreground transition-colors hover:bg-secondary focus-visible:outline-2 focus-visible:outline-ring";
