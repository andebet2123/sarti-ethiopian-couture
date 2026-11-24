import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { useRef } from "react";
import { servicesQuery, settingsQuery } from "@/lib/queries";
import { formatPrice, useT } from "@/lib/i18n";
import { pick } from "@/lib/lang";
import { IMAGES } from "@/lib/images";
import { BookingWizard } from "@/components/booking/BookingWizard";
import { RouteError, RouteNotFound } from "@/components/site/RouteStates";

export const Route = createFileRoute("/birthday")({
  head: () => ({
    meta: [
      { title: "Birthday Surprise — Sarti's Fashion" },
      { name: "description", content: "Plan a secret birthday gift: a made-to-measure celebration outfit, a styling session or our bespoke birthday package." },
      { property: "og:title", content: "Birthday Surprise — Sarti's Fashion" },
      { property: "og:description", content: "Dress someone you love for their day — planned with you, kept secret from them." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  loader: ({ context }) =>
    Promise.all([context.queryClient.ensureQueryData(servicesQuery), context.queryClient.ensureQueryData(settingsQuery)]),
  component: BirthdayPage,
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
});

function BirthdayPage() {
  const { t, lang } = useT();
  const { data: services } = useSuspenseQuery(servicesQuery);
  const { data: settings } = useSuspenseQuery(settingsQuery);
  const packages = services.filter((s) => s.kind === "birthday_package");
  const planner = useRef<HTMLDivElement>(null);
  const how = ["birthday.how1", "birthday.how2", "birthday.how3"] as const;

  return (
    <>
      <section className="bg-rose-soft">
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-6 py-12 md:grid-cols-2 md:gap-16 md:px-8 md:py-20">
          <div>
            <p className="eyebrow">{t("birthday.eyebrow")}</p>
            <h1 className="display-xl mt-4 text-balance">{t("birthday.title")}</h1>
            <p className="mt-6 max-w-lg leading-relaxed text-foreground/75">{t("birthday.lead")}</p>
            <button
              type="button"
              onClick={() => planner.current?.scrollIntoView({ behavior: "smooth" })}
              className="mt-9 inline-flex h-12 items-center bg-gold px-7 text-xs font-medium uppercase tracking-[0.14em] text-gold-foreground hover:bg-gold/85"
            >
              {t("birthday.start")}
            </button>
          </div>
          <img src={IMAGES.birthday} alt="" className="aspect-[4/3] w-full object-cover" />
        </div>
        <div className="tibeb-border opacity-70" />
      </section>

      <section className="mx-auto max-w-7xl px-6 py-16 md:px-8 md:py-24">
        <div className="grid gap-6 md:grid-cols-3">
          {packages.map((p) => (
            <div key={p.id} className="flex flex-col border border-border bg-card p-7">
              <h2 className="font-display text-2xl">{pick(p, "name", lang)}</h2>
              <p className="mt-3 flex-1 text-sm leading-relaxed text-muted-foreground">{pick(p, "description", lang)}</p>
              <p className="mt-6 font-display text-xl text-gold-deep">{formatPrice(p.price_from, lang) ?? t("design.priceOnRequest")}</p>
            </div>
          ))}
        </div>
        <h2 className="display-lg mt-20">{t("birthday.how.title")}</h2>
        <ol className="mt-10 grid gap-8 md:grid-cols-3">
          {how.map((k, i) => (
            <li key={k} className="border-t border-gold pt-6">
              <span className="font-display text-2xl text-gold-deep">0{i + 1}</span>
              <p className="mt-3 leading-relaxed">{t(k)}</p>
            </li>
          ))}
        </ol>
      </section>

      <section ref={planner} id="plan" className="scroll-mt-24 border-t border-border bg-ivory-deep/50 px-6 py-16 md:px-8 md:py-24">
        <h2 className="display-lg mx-auto mb-10 max-w-3xl">{t("birthday.start")}</h2>
        <BookingWizard mode="birthday" services={packages} settings={settings.booking} />
      </section>
    </>
  );
}
