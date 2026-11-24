import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { galleryQuery } from "@/lib/queries";
import { useT, type TKey } from "@/lib/i18n";
import { pick } from "@/lib/lang";
import { cn } from "@/lib/utils";
import { Dialog, DialogClose, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { PageIntro } from "@/components/site/PageIntro";
import { RouteError, RouteNotFound } from "@/components/site/RouteStates";

const CATEGORIES = ["bridal", "cultural", "evening", "menswear", "celebration", "atelier", "runway"] as const;
type GalleryCategory = (typeof CATEGORIES)[number];

export const Route = createFileRoute("/portfolio")({
  validateSearch: (s: Record<string, unknown>): { category?: GalleryCategory } => {
    const c = s["category"];
    return typeof c === "string" && (CATEGORIES as readonly string[]).includes(c) ? { category: c as GalleryCategory } : {};
  },
  head: () => ({
    meta: [
      { title: "Portfolio — Sarti's Fashion" },
      { name: "description", content: "A curated gallery of brides, runway looks, fittings and atelier moments from Sarti's Fashion in Addis Ababa." },
      { property: "og:title", content: "Portfolio — Sarti's Fashion" },
      { property: "og:description", content: "Brides, runways, fittings and the quiet work in between." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(galleryQuery),
  component: Portfolio,
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
});

function Portfolio() {
  const { t, lang } = useT();
  const { category } = Route.useSearch();
  const { data } = useSuspenseQuery(galleryQuery);
  const images = category ? data.filter((g) => g.category === category) : data;
  const present = CATEGORIES.filter((c) => data.some((g) => g.category === c));
  const [index, setIndex] = useState<number | null>(null);
  const touchX = useRef<number | null>(null);

  const go = useCallback(
    (dir: 1 | -1) => setIndex((i) => (i == null ? i : (i + dir + images.length) % images.length)),
    [images.length],
  );

  useEffect(() => {
    if (index == null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") go(1);
      if (e.key === "ArrowLeft") go(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [index, go]);

  const current = index != null ? images[index] : undefined;
  const chip = "shrink-0 min-h-10 border px-4 py-2 text-xs tracking-[0.08em] transition-colors";

  return (
    <>
      <PageIntro eyebrow={t("portfolio.eyebrow")} title={t("portfolio.title")} lead={t("portfolio.lead")} />
      <nav aria-label={t("portfolio.eyebrow")} className="no-scrollbar mx-auto flex max-w-7xl gap-2 overflow-x-auto px-6 md:px-8">
        <Link to="/portfolio" search={{}} className={cn(chip, !category ? "border-charcoal bg-charcoal text-on-charcoal" : "border-border hover:border-gold")}>
          {t("collections.all")}
        </Link>
        {present.map((c) => (
          <Link key={c} to="/portfolio" search={{ category: c }} className={cn(chip, category === c ? "border-charcoal bg-charcoal text-on-charcoal" : "border-border hover:border-gold")}>
            {t(`gallery.${c}` as TKey)}
          </Link>
        ))}
      </nav>
      <section className="mx-auto max-w-7xl px-6 pb-20 pt-10 md:px-8 md:pb-28">
        {images.length === 0 ? (
          <p className="border border-dashed border-border px-6 py-16 text-center text-muted-foreground">{t("portfolio.empty")}</p>
        ) : (
          <div className="columns-2 gap-3 md:columns-3 md:gap-5">
            {images.map((g, i) => (
              <button
                key={g.id}
                type="button"
                onClick={() => setIndex(i)}
                className="group relative mb-3 block w-full overflow-hidden bg-muted md:mb-5"
                aria-label={pick(g, "caption", lang) || t("design.zoom")}
              >
                <img src={g.image_url} alt={pick(g, "caption", lang)} loading={i < 6 ? "eager" : "lazy"} className="w-full transition-transform duration-700 group-hover:scale-[1.03]" />
                {pick(g, "caption", lang) && (
                  <span className="absolute inset-x-0 bottom-0 bg-[image:var(--gradient-veil)] px-3 pb-3 pt-10 text-left text-xs text-on-charcoal opacity-0 transition-opacity group-hover:opacity-100">
                    {pick(g, "caption", lang)}
                  </span>
                )}
              </button>
            ))}
          </div>
        )}
      </section>

      <Dialog open={index != null} onOpenChange={(o) => !o && setIndex(null)}>
        <DialogContent className="flex h-[100dvh] max-h-none w-screen max-w-none flex-col items-center justify-center gap-0 border-none bg-charcoal p-0 text-on-charcoal sm:max-w-none [&>button:last-child]:hidden">
          <DialogTitle className="sr-only">{current ? pick(current, "caption", lang) || t("portfolio.title") : t("portfolio.title")}</DialogTitle>
          {current && (
            <div
              className="relative flex size-full items-center justify-center px-2 py-16 md:px-20"
              onTouchStart={(e) => (touchX.current = e.touches[0]?.clientX ?? null)}
              onTouchEnd={(e) => {
                const start = touchX.current;
                const end = e.changedTouches[0]?.clientX;
                if (start != null && end != null && Math.abs(end - start) > 40) go(end < start ? 1 : -1);
                touchX.current = null;
              }}
            >
              <img src={current.image_url} alt={pick(current, "caption", lang)} className="max-h-full max-w-full object-contain" />
              <div className="absolute inset-x-0 top-0 flex items-center justify-between px-4 py-4 text-sm text-on-charcoal-muted">
                <span>
                  {(index ?? 0) + 1} / {images.length}
                </span>
                <DialogClose className="flex size-11 items-center justify-center text-on-charcoal hover:text-gold" aria-label={t("nav.close")}>
                  <X className="size-5" />
                </DialogClose>
              </div>
              {pick(current, "caption", lang) && <p className="absolute inset-x-0 bottom-4 px-6 text-center text-sm text-on-charcoal/85">{pick(current, "caption", lang)}</p>}
              {images.length > 1 && (
                <>
                  <button type="button" onClick={() => go(-1)} aria-label={t("portfolio.prev")} className="absolute left-2 top-1/2 flex size-12 -translate-y-1/2 items-center justify-center bg-charcoal/60 text-on-charcoal hover:text-gold md:left-6">
                    <ChevronLeft className="size-6" />
                  </button>
                  <button type="button" onClick={() => go(1)} aria-label={t("portfolio.next")} className="absolute right-2 top-1/2 flex size-12 -translate-y-1/2 items-center justify-center bg-charcoal/60 text-on-charcoal hover:text-gold md:right-6">
                    <ChevronRight className="size-6" />
                  </button>
                </>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
