import type { ReactNode } from "react";
import { cn } from "@/components/ui/utils";

type RevealProps = { children: ReactNode; className?: string; index?: number };

// Content is visible even before hydration or when motion is disabled.
export function SectionReveal({ children, className }: RevealProps) {
  return <div className={cn("atp-reveal", className)}>{children}</div>;
}

export function ScrollRevealCard({ children, className }: RevealProps) {
  return <div className={cn("atp-hover-lift", className)}>{children}</div>;
}
