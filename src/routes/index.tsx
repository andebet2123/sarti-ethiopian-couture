import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { Star } from "lucide-react";
import { designsQuery, servicesQuery, testimonialsQuery } from "@/lib/queries";
import { formatPrice, useT } from "@/lib/i18n";
import { pick } from "@/lib/lang";
import { DESIGNER_PHOTOS, IMAGES } from "@/lib/images";
import { DesignCard } from "@/components/site/DesignCard";
import { RouteError, RouteNotFound } from "@/components/site/RouteStates";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Sarti's Fashion — Ethiopian Couture Atelier in Addis Ababa" },
      { name: "description", content: "Bespoke bridal couture, habesha kemis and evening wear, hand-embroidered with tibeb in Addis Ababa. Book a consultation." },
      { property: "og:title", content: "Sarti's Fashion — Ethiopian Couture Atelier" },
      { property: "og:description", content: "Bridal couture, habesha kemis and evening wear, made to one person in Addis Ababa." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  loader: ({ context }) =>
    Promise.all([
      context.queryClient.ensureQueryData(designsQuery),
      context.queryClient.ensureQueryData(servicesQuery),
      context.queryClient.ensureQueryData(testimonialsQuery),
    ]),
  component: Home,
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
});

const ctaGold = "inline-flex h-12 items-center justify-center bg-gold px-7 text-xs font-medium uppercase tracking-[0.14em] text-gold-foreground transition-colors hover:bg-gold/85";
const ctaLine = "inline-flex h-12 items-center justify-center border border-current px-7 text-xs font-medium uppercase tracking-[0.14em] transition-colors";

function Home() {
  const { t, lang } = useT();
  const { data: designs } = useSuspenseQuery(designsQuery);
  const { data: services } = useSuspenseQuery(servicesQuery);
  const { data: testimonials } = useSuspenseQuery(testimonialsQuery);
  const featured = designs.filter((d) => d.is_featured).slice(0, 4);
  const mainServices = services.filter((s) => s.kind === "service");

  return (
    <>
      {/* Hero */}
      <section className="relative overflow-hidden bg-charcoal text-on-charcoal">
        <img src={IMAGES.hero} alt="" className="absolute inset-0 size-full object-cover object-[60%_20%] opacity-80" />
        <div className="absolute inset-0 bg-[image:var(--gradient-veil)]" />
        <div className="relative mx-auto flex min-h-[78vh] max-w-7xl flex-col justify-end px-6 pb-14 pt-32 md:min-h-[86vh] md:px-8 md:pb-20">
          <p className="eyebrow animate-fade-up text-gold">{t("home.hero.eyebrow")}</p>
          <h1 className="display-xl mt-5 max-w-4xl animate-fade-up text-balance [animation-delay:120ms]">{t("home.hero.title")}</h1>
          <p className="mt-6 max-w-xl animate-fade-up text-base leading-relaxed text-on-charcoal/85 [animation-delay:240ms] md:text-lg">{t("home.hero.body")}</p>
          <div className="mt-9 flex animate-fade-up flex-col gap-3 [animation-delay:360ms] sm:flex-row">
            <Link to="/booking" className={ctaGold}>
              {t("home.hero.cta")}
            </Link>
            <Link to="/collections" className={`${ctaLine} text-on-charcoal hover:bg-on-charcoal/10`}>
              {t("home.hero.secondary")}
            </Link>
          </div>
        </div>
        <div className="tibeb-border relative opacity-90" />
      </section>

      {/* Story + stats */}
      <section className="mx-auto grid max-w-7xl gap-12 px-6 py-20 md:grid-cols-2 md:gap-16 md:px-8 md:py-28">
        <div>
          <p className="eyebrow">{t("home.story.eyebrow")}</p>
          <h2 className="display-lg mt-4 text-balance">{t("home.story.title")}</h2>
          <p className="mt-6 max-w-lg leading-relaxed text-muted-foreground">{t("home.story.body")}</p>
          <dl className="mt-10 grid grid-cols-3 gap-6 border-t border-border pt-8">
            {[
              ["320", t("home.stat.hours")],
              ["3", t("home.stat.fittings")],
              ["11", t("home.stat.weavers")],
            ].map(([n, label]) => (
              <div key={label}>
                <dt className="font-display text-4xl text-gold-deep md:text-5xl">{n}</dt>
                <dd className="mt-2 text-xs leading-snug text-muted-foreground">{label}</dd>
              </div>
            ))}
          </dl>
        </div>
        <div className="relative">
          <img src={IMAGES.craft} alt="" loading="lazy" className="aspect-[4/5] w-full object-cover" />
          <div className="absolute -bottom-4 -left-4 hidden size-28 border border-gold md:block" aria-hidden />
        </div>
      </section>

      {/* Featured designs */}
      <section className="bg-ivory-deep/60 py-20 md:py-28">
        <div className="mx-auto max-w-7xl px-6 md:px-8">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <div>
              <p className="eyebrow">{t("home.featured.eyebrow")}</p>
              <h2 className="display-lg mt-4">{t("home.featured.title")}</h2>
            </div>
            <Link to="/collections" className="text-sm underline decoration-gold underline-offset-8 hover:text-gold-deep">
              {t("home.featured.all")} →
            </Link>
          </div>
          <div className="no-scrollbar -mx-6 mt-12 flex snap-x gap-5 overflow-x-auto px-6 md:mx-0 md:grid md:grid-cols-4 md:gap-6 md:overflow-visible md:px-0">
            {featured.map((d) => (
              <DesignCard key={d.id} design={d} className="w-[72vw] shrink-0 snap-start sm:w-[44vw] md:w-auto" />
            ))}
          </div>
        </div>
      </section>

      {/* Designer spotlight */}
      <section className="mx-auto grid max-w-7xl items-center gap-12 px-6 py-20 md:grid-cols-[0.9fr_1.1fr] md:gap-20 md:px-8 md:py-28">
        <img src={DESIGNER_PHOTOS[0]} alt="Sarti" loading="lazy" className="aspect-[4/5] w-full object-cover" />
        <div>
          <p className="eyebrow">{t("home.designer.eyebrow")}</p>
          <h2 className="display-lg mt-4">{t("home.designer.title")}</h2>
          <p className="mt-6 max-w-lg leading-relaxed text-muted-foreground">{t("home.designer.body")}</p>
          <blockquote className="mt-8 border-l-2 border-gold pl-5 font-display text-2xl italic leading-snug">“{t("about.quote")}”</blockquote>
          <Link to="/about" className={`${ctaLine} mt-10 text-foreground hover:bg-foreground/5`}>
            {t("home.designer.cta")}
          </Link>
        </div>
      </section>

      {/* Services */}
      <section className="border-y border-border bg-card py-20 md:py-28">
        <div className="mx-auto max-w-7xl px-6 md:px-8">
          <p className="eyebrow">{t("home.services.eyebrow")}</p>
          <h2 className="display-lg mt-4">{t("home.services.title")}</h2>
          <div className="mt-12 grid gap-px bg-border sm:grid-cols-2 lg:grid-cols-4">
            {mainServices.map((s, i) => (
              <Link key={s.id} to="/booking" search={{ service: s.slug }} className="group flex flex-col bg-card p-7 transition-colors hover:bg-ivory">
                <span className="font-display text-lg text-gold-deep">0{i + 1}</span>
                <h3 className="mt-6 font-display text-2xl">{pick(s, "name", lang)}</h3>
                <p className="mt-3 line-clamp-4 flex-1 text-sm leading-relaxed text-muted-foreground">{pick(s, "description", lang)}</p>
                <p className="mt-6 text-xs uppercase tracking-[0.12em] text-gold-deep">{formatPrice(s.price_from, lang) ?? t("design.priceOnRequest")}</p>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Testimonials */}
      {testimonials.length > 0 && (
        <section className="mx-auto max-w-7xl px-6 py-20 md:px-8 md:py-28">
          <p className="eyebrow">{t("home.testimonials.eyebrow")}</p>
          <h2 className="display-lg mt-4">{t("home.testimonials.title")}</h2>
          <div className="mt-12 grid gap-6 md:grid-cols-3">
            {testimonials.slice(0, 3).map((q) => (
              <figure key={q.id} className="flex flex-col border border-border bg-card p-7">
                <div className="flex gap-0.5 text-gold" aria-label={`${q.rating} ${t("testimonial.rating")}`}>
                  {Array.from({ length: q.rating }).map((_, i) => (
                    <Star key={i} className="size-3.5 fill-current" />
                  ))}
                </div>
                <blockquote className="mt-5 flex-1 font-display text-xl leading-snug">“{pick(q, "quote", lang)}”</blockquote>
                <figcaption className="mt-6 text-sm">
                  <span className="font-medium">{q.client_name}</span>
                  <span className="block text-muted-foreground">{pick(q, "context", lang)}</span>
                </figcaption>
              </figure>
            ))}
          </div>
        </section>
      )}

      {/* Birthday teaser */}
      <section className="bg-rose-soft">
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-6 py-16 md:grid-cols-2 md:gap-16 md:px-8 md:py-24">
          <div className="order-2 md:order-1">
            <p className="eyebrow">{t("home.birthday.eyebrow")}</p>
            <h2 className="display-lg mt-4 text-balance">{t("home.birthday.title")}</h2>
            <p className="mt-6 max-w-md leading-relaxed text-foreground/75">{t("home.birthday.body")}</p>
            <Link to="/birthday" className={`${ctaGold} mt-9`}>
              {t("home.birthday.cta")}
            </Link>
          </div>
          <img src={IMAGES.birthday} alt="" loading="lazy" className="order-1 aspect-[4/3] w-full object-cover md:order-2" />
        </div>
      </section>

      {/* Closing CTA */}
      <section className="mx-auto max-w-3xl px-6 py-20 text-center md:py-28">
        <div className="hairline mx-auto w-40" />
        <h2 className="display-lg mt-10">{t("home.cta.title")}</h2>
        <p className="mx-auto mt-5 max-w-xl leading-relaxed text-muted-foreground">{t("home.cta.body")}</p>
        <Link to="/booking" className="mt-9 inline-flex h-12 items-center bg-charcoal px-8 text-xs uppercase tracking-[0.14em] text-on-charcoal hover:bg-charcoal-soft">
          {t("nav.bookAppointment")}
        </Link>
      </section>
    </>
  );
}
