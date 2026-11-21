import { Link, useLocation } from "@tanstack/react-router";
import { useState } from "react";
import { CalendarHeart, Download, Grid2x2, Home, Images, Menu } from "lucide-react";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { useT } from "@/lib/i18n";
import { useInstall } from "@/hooks/use-install";
import { cn } from "@/lib/utils";
import { LanguageToggle } from "./LanguageToggle";
import { NAV_LINKS } from "./nav";
import { InstallHelpDialog } from "./InstallHelpDialog";

export function MobileTabBar() {
  const { t } = useT();
  const pathname = useLocation({ select: (l) => l.pathname });
  const [open, setOpen] = useState(false);
  const [help, setHelp] = useState(false);
  const { canPrompt, isStandalone, promptInstall } = useInstall();

  if (pathname.startsWith("/admin") || pathname.startsWith("/auth")) return null;

  const item = "flex min-h-14 flex-1 flex-col items-center justify-center gap-1 text-[0.65rem] tracking-[0.04em]";
  const isActive = (p: string) => (p === "/" ? pathname === "/" : pathname.startsWith(p));

  return (
    <>
      <nav
        aria-label="Quick"
        className="safe-bottom fixed inset-x-0 bottom-0 z-40 border-t border-border bg-background/95 backdrop-blur-md md:hidden"
      >
        <div className="flex items-stretch">
          <Link to="/" className={cn(item, isActive("/") ? "text-foreground" : "text-muted-foreground")}>
            <Home className="size-5" strokeWidth={1.4} />
            {t("nav.home")}
          </Link>
          <Link to="/collections" search={{}} className={cn(item, isActive("/collections") ? "text-foreground" : "text-muted-foreground")}>
            <Grid2x2 className="size-5" strokeWidth={1.4} />
            {t("nav.collections")}
          </Link>
          <Link to="/booking" search={{}} className={cn(item, "text-foreground")} aria-label={t("nav.bookAppointment")}>
            <span className={cn("-mt-6 flex size-14 items-center justify-center rounded-full border-4 border-background bg-gold text-gold-foreground shadow-[var(--shadow-soft)]", isActive("/booking") && "bg-charcoal text-on-charcoal")}>
              <CalendarHeart className="size-6" strokeWidth={1.4} />
            </span>
            {t("nav.book")}
          </Link>
          <Link to="/portfolio" search={{}} className={cn(item, isActive("/portfolio") ? "text-foreground" : "text-muted-foreground")}>
            <Images className="size-5" strokeWidth={1.4} />
            {t("nav.gallery")}
          </Link>
          <button type="button" onClick={() => setOpen(true)} className={cn(item, "text-muted-foreground")}>
            <Menu className="size-5" strokeWidth={1.4} />
            {t("nav.menu")}
          </button>
        </div>
      </nav>

      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="bottom" className="max-h-[85vh] overflow-y-auto border-t border-gold/40 bg-background px-6 pb-10 pt-6">
          <SheetHeader className="p-0 text-left">
            <SheetTitle className="font-display text-2xl font-normal">{t("nav.menu")}</SheetTitle>
          </SheetHeader>
          <div className="mt-2 tibeb-border w-24 opacity-70" />
          <ul className="mt-6 divide-y divide-border border-y border-border">
            {NAV_LINKS.map((l) => (
              <li key={l.to}>
                <Link to={l.to} onClick={() => setOpen(false)} className="flex min-h-13 items-center justify-between py-3.5 font-display text-xl">
                  {t(l.key)}
                  <span aria-hidden className="text-gold">→</span>
                </Link>
              </li>
            ))}
          </ul>
          <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
            <LanguageToggle />
            {!isStandalone && (
              <button
                type="button"
                onClick={async () => {
                  if (canPrompt) await promptInstall();
                  else setHelp(true);
                }}
                className="inline-flex items-center gap-2 text-sm text-foreground/80 underline decoration-gold underline-offset-4"
              >
                <Download className="size-4" /> {t("install.menu")}
              </button>
            )}
          </div>
        </SheetContent>
      </Sheet>
      <InstallHelpDialog open={help} onOpenChange={setHelp} />
    </>
  );
}
