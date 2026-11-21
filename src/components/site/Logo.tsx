import { Link } from "@tanstack/react-router";
import { cn } from "@/lib/utils";

export function Logo({ className, tone = "dark" }: { className?: string; tone?: "dark" | "light" }) {
  return (
    <Link to="/" className={cn("group inline-flex flex-col leading-none", className)} aria-label="Sarti's Fashion — home">
      <span
        className={cn(
          "font-display text-[1.65rem] font-medium tracking-[0.06em]",
          tone === "light" ? "text-on-charcoal" : "text-foreground",
        )}
        lang="en"
      >
        SARTI'S
      </span>
      <span className="mt-1 text-[0.55rem] font-medium uppercase tracking-[0.42em] text-gold-deep" lang="en">
        Fashion · Atelier
      </span>
    </Link>
  );
}
