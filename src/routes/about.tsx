import { createFileRoute, Link } from "@tanstack/react-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { useT } from "@/lib/i18n";
import { DESIGNER_PHOTOS, IMAGES } from "@/lib/images";
import { PageIntro } from "@/components/site/PageIntro";
import { Dialog, DialogClose, DialogContent, DialogTitle } from "@/components/ui/dialog";

export const Route = createFileRoute("/about")({
  head: () => ({
    meta: [
      { title: "The Designer — Sarti's Fashion" },
      { name: "description", content: "Meet Sarti: trained in Milan, rooted in Addis Ababa. The story, philosophy and Ethiopian heritage behind the atelier." },
      { property: "og:title", content: "Meet Sarti — the designer behind Sarti's Fashion" },
      { property: "og:description", content: "The atelier story, our philosophy of making, and the Ethiopian couture heritage we carry forward." },
      { property: "og:type", content: "profile" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: About,
});

function About() {
  const { t } = useT();
  const pillars = [1, 2, 3] as const;
  const [index, setIndex] = useState<number | null>(null);
  const touchX = useRef<number | null>(null);

  const go = useCallback(
    (dir: 1 | -1) => setIndex((i) => (i == null ? i : (i + dir + DESIGNER_PHOTOS.length) % DESIGNER_PHOTOS.length)),
    [],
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

  const current = index != null ? DESIGNER_PHOTOS[index] : undefined;

  return (
    <>
      <PageIntro eyebrow={t("about.eyebrow")} title={t("about.title")} lead={t("about.lead")} />

      <section className="mx-auto grid max-w-7xl gap-12 px-6 pb-20 md:grid-cols-[1fr_1fr] md:gap-20 md:px-8 md:pb-28">
        <div className="relative">
          <img src={IMAGES.designer} alt="Sarti in the atelier" className="aspect-[4/5] w-full object-cover" />
          <div className="absolute -right-3 -top-3 hidden h-2/3 w-2/3 border border-gold md:block" aria-hidden style={{ zIndex: -1 }} />
        </div>
        <div className="md:pt-10">
          <h2 className="font-display text-3xl md:text-4xl">{t("about.story.title")}</h2>
          <p className="mt-6 leading-relaxed text-foreground/80">{t("about.story.p1")}</p>
          <p className="mt-5 leading-relaxed text-foreground/80">{t("about.story.p2")}</p>
          <blockquote className="mt-10 border-l-2 border-gold pl-5 font-display text-3xl italic leading-snug">“{t("about.quote")}”</blockquote>
        </div>
      </section>

      {/* Photos of the designer wearing atelier pieces */}
      <section className="bg-ivory-deep/60 py-20 md:py-28">
        <div className="mx-auto max-w-7xl px-6 md:px-8">
          <p className="eyebrow">{t("about.gallery.eyebrow")}</p>
          <h2 className="display-lg mt-4">{t("about.gallery.title")}</h2>
          <p className="mt-5 max-w-xl leading-relaxed text-muted-foreground">{t("about.gallery.lead")}</p>
          <div className="no-scrollbar -mx-6 mt-12 flex snap-x gap-4 overflow-x-auto px-6 md:mx-0 md:grid md:grid-cols-5 md:gap-5 md:overflow-visible md:px-0">
            {DESIGNER_PHOTOS.map((src, i) => (
              <button
                key={src}
                type="button"
                onClick={() => setIndex(i)}
                aria-label={`${t("about.gallery.open")} ${i + 1}`}
                className="group relative w-[58vw] shrink-0 snap-start overflow-hidden bg-muted sm:w-[32vw] md:w-auto"
              >
                <img src={src} alt="" loading="lazy" className="aspect-[3/4] w-full object-cover transition-transform duration-700 group-hover:scale-[1.03]" />
                <span className="pointer-events-none absolute inset-0 border border-transparent transition-colors group-hover:border-gold" aria-hidden />
              </button>
            ))}
          </div>
        </div>
      </section>

      <section className="border-y border-border bg-card py-20 md:py-28">
        <div className="mx-auto max-w-7xl px-6 md:px-8">
          <p className="eyebrow">{t("about.philosophy.eyebrow")}</p>
          <h2 className="display-lg mt-4">{t("about.philosophy.title")}</h2>
          <div className="mt-12 grid gap-10 md:grid-cols-3">
            {pillars.map((n) => (
              <div key={n} className="border-t border-gold pt-6">
                <span className="font-display text-lg text-gold-deep">0{n}</span>
                <h3 className="mt-3 font-display text-2xl">{t(`about.pillar${n}.title`)}</h3>
                <p className="mt-3 leading-relaxed text-muted-foreground">{t(`about.pillar${n}.body`)}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto grid max-w-7xl items-center gap-12 px-6 py-20 md:grid-cols-[1.1fr_0.9fr] md:gap-20 md:px-8 md:py-28">
        <div>
          <p className="eyebrow">{t("about.heritage.eyebrow")}</p>
          <h2 className="display-lg mt-4">{t("about.heritage.title")}</h2>
          <p className="mt-6 leading-relaxed text-foreground/80">{t("about.heritage.body")}</p>
          <Link to="/booking" className="mt-10 inline-flex h-12 items-center bg-gold px-7 text-xs font-medium uppercase tracking-[0.14em] text-gold-foreground hover:bg-gold/85">
            {t("home.hero.cta")}
          </Link>
        </div>
        <img src={IMAGES.fabrics} alt="" loading="lazy" className="aspect-square w-full object-cover" />
      </section>

      <Dialog open={index != null} onOpenChange={(o) => !o && setIndex(null)}>
        <DialogContent className="flex h-[100dvh] max-h-none w-screen max-w-none flex-col items-center justify-center gap-0 border-none bg-charcoal p-0 text-on-charcoal sm:max-w-none [&>button:last-child]:hidden">
          <DialogTitle className="sr-only">{t("about.gallery.title")}</DialogTitle>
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
              <img src={current} alt="" className="max-h-full max-w-full object-contain" />
              <div className="absolute inset-x-0 top-0 flex items-center justify-between px-4 py-4 text-sm text-on-charcoal-muted">
                <span>
                  {(index ?? 0) + 1} / {DESIGNER_PHOTOS.length}
                </span>
                <DialogClose className="flex size-11 items-center justify-center text-on-charcoal hover:text-gold" aria-label={t("nav.close")}>
                  <X className="size-5" />
                </DialogClose>
              </div>
              {DESIGNER_PHOTOS.length > 1 && (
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
