import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function PageIntro({ eyebrow, title, lead, children, className }: { eyebrow: string; title: string; lead?: string; children?: ReactNode; className?: string }) {
  return (
    <section className={cn("mx-auto max-w-7xl px-6 pb-10 pt-12 md:px-8 md:pb-14 md:pt-20", className)}>
      <p className="eyebrow">{eyebrow}</p>
      <h1 className="display-lg mt-4 max-w-3xl text-balance">{title}</h1>
      {lead && <p className="mt-5 max-w-2xl text-base leading-relaxed text-muted-foreground md:text-lg">{lead}</p>}
      <div className="mt-8 tibeb-border w-24 opacity-70" />
      {children}
    </section>
  );
}
