import { Link, useLocation } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useT } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { Logo } from "./Logo";
import { LanguageToggle } from "./LanguageToggle";
import { NAV_LINKS } from "./nav";

export function SiteHeader() {
  const { t } = useT();
  const pathname = useLocation({ select: (l) => l.pathname });
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      className={cn(
        "sticky top-0 z-40 border-b transition-colors duration-300",
        scrolled ? "border-border bg-background/92 backdrop-blur-md" : "border-transparent bg-background",
      )}
    >
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-6 px-5 md:h-20 md:px-8">
        <Logo />
        <nav className="hidden items-center gap-7 lg:flex" aria-label="Main">
          {NAV_LINKS.map((l) => (
            <Link
              key={l.to}
              to={l.to}
              className="relative py-2 text-[0.8rem] tracking-[0.08em] text-foreground/80 transition-colors hover:text-foreground"
              activeProps={{ className: "text-foreground after:absolute after:inset-x-0 after:-bottom-0.5 after:h-px after:bg-gold" }}
            >
              {t(l.key)}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-3">
          <LanguageToggle />
          {!pathname.startsWith("/booking") && (
            <Link
              to="/booking"
              search={{}}
              className="hidden h-10 items-center bg-gold px-5 text-xs font-medium uppercase tracking-[0.12em] text-gold-foreground transition-colors hover:bg-gold/85 md:inline-flex"
            >
              {t("nav.bookAppointment")}
            </Link>
          )}
        </div>
      </div>
      <nav className="no-scrollbar hidden gap-6 overflow-x-auto border-t border-border px-8 py-2.5 md:flex lg:hidden" aria-label="Sections">
        {NAV_LINKS.map((l) => (
          <Link
            key={l.to}
            to={l.to}
            className="shrink-0 text-[0.8rem] tracking-[0.06em] text-foreground/75"
            activeProps={{ className: "text-foreground underline decoration-gold underline-offset-8" }}
          >
            {t(l.key)}
          </Link>
        ))}
      </nav>
    </header>
  );
}
