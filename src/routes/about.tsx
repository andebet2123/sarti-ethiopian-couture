import { createFileRoute, Link } from "@tanstack/react-router";
import { useT } from "@/lib/i18n";
import { IMAGES } from "@/lib/images";
import { PageIntro } from "@/components/site/PageIntro";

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
    </>
  );
}
