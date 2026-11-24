import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { Clock } from "lucide-react";
import { servicesQuery } from "@/lib/queries";
import { formatPrice, useT } from "@/lib/i18n";
import { pick } from "@/lib/lang";
import { IMAGES } from "@/lib/images";
import { PageIntro } from "@/components/site/PageIntro";
import { RouteError, RouteNotFound } from "@/components/site/RouteStates";

export const Route = createFileRoute("/services")({
  head: () => ({
    meta: [
      { title: "Services — Sarti's Fashion" },
      { name: "description", content: "Bespoke tailoring, bridal couture, cultural attire and fashion consulting at our Addis Ababa atelier." },
      { property: "og:title", content: "Services — Sarti's Fashion" },
      { property: "og:description", content: "From a single kemis to a full wedding wardrobe — every service begins with a consultation." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(servicesQuery),
  component: Services,
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
});

function Services() {
  const { t, lang } = useT();
  const { data } = useSuspenseQuery(servicesQuery);
  const services = data.filter((s) => s.kind === "service");
  const steps = [1, 2, 3, 4] as const;
  return (
    <>
      <PageIntro eyebrow={t("services.eyebrow")} title={t("services.title")} lead={t("services.lead")} />
      <section className="mx-auto max-w-7xl px-6 pb-20 md:px-8">
        <ul className="divide-y divide-border border-y border-border">
          {services.map((s, i) => (
            <li key={s.id} className="grid gap-6 py-10 md:grid-cols-[5rem_1fr_auto] md:items-start md:gap-10">
              <span className="font-display text-2xl text-gold-deep">0{i + 1}</span>
              <div>
                <h2 className="font-display text-3xl">{pick(s, "name", lang)}</h2>
                <p className="mt-3 max-w-2xl leading-relaxed text-muted-foreground">{pick(s, "description", lang)}</p>
                <p className="mt-4 inline-flex items-center gap-2 text-sm text-foreground/70">
                  <Clock className="size-4 text-gold-deep" /> {s.duration_minutes} {t("services.duration")}
                </p>
              </div>
              <div className="flex flex-col gap-3 md:items-end">
                <p className="font-display text-2xl">{formatPrice(s.price_from, lang) ?? t("design.priceOnRequest")}</p>
                <Link to="/booking" search={{ service: s.slug }} className="inline-flex h-11 items-center justify-center bg-charcoal px-6 text-xs uppercase tracking-[0.12em] text-on-charcoal hover:bg-charcoal-soft">
                  {t("services.book")}
                </Link>
              </div>
            </li>
          ))}
        </ul>
      </section>
      <section className="bg-charcoal text-on-charcoal">
        <div className="mx-auto grid max-w-7xl gap-12 px-6 py-20 md:grid-cols-[1fr_1.2fr] md:px-8 md:py-28">
          <img src={IMAGES.fitting} alt="" loading="lazy" className="aspect-[4/5] w-full object-cover" />
          <div>
            <p className="eyebrow text-gold">{t("services.eyebrow")}</p>
            <h2 className="display-lg mt-4">{t("services.process.title")}</h2>
            <ol className="mt-10 space-y-8">
              {steps.map((n) => (
                <li key={n} className="grid grid-cols-[3rem_1fr] gap-4 border-t border-on-charcoal/15 pt-6">
                  <span className="font-display text-2xl text-gold">0{n}</span>
                  <div>
                    <h3 className="font-display text-2xl">{t(`services.step${n}.title`)}</h3>
                    <p className="mt-2 text-on-charcoal-muted">{t(`services.step${n}.body`)}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>
    </>
  );
}
