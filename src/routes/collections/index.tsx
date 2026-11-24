import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { categoriesQuery, designsQuery } from "@/lib/queries";
import { useT } from "@/lib/i18n";
import { pick } from "@/lib/lang";
import { cn } from "@/lib/utils";
import { PageIntro } from "@/components/site/PageIntro";
import { DesignCard } from "@/components/site/DesignCard";
import { RouteError, RouteNotFound } from "@/components/site/RouteStates";

export const Route = createFileRoute("/collections/")({
  validateSearch: (s: Record<string, unknown>): { category?: string } =>
    typeof s["category"] === "string" && s["category"] ? { category: s["category"] } : {},
  head: () => ({
    meta: [
      { title: "Collections — Sarti's Fashion" },
      { name: "description", content: "Bridal gowns, habesha kemis, evening wear and menswear from the Sarti's Fashion atelier. Every design made to measure." },
      { property: "og:title", content: "Collections — Sarti's Fashion" },
      { property: "og:description", content: "Explore bridal, cultural, evening and menswear designs, each adapted to you." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  loader: ({ context }) =>
    Promise.all([context.queryClient.ensureQueryData(categoriesQuery), context.queryClient.ensureQueryData(designsQuery)]),
  component: Collections,
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
});

function Collections() {
  const { t, lang } = useT();
  const { category } = Route.useSearch();
  const { data: categories } = useSuspenseQuery(categoriesQuery);
  const { data: designs } = useSuspenseQuery(designsQuery);
  const active = categories.find((c) => c.slug === category);
  const list = active ? designs.filter((d) => d.category_id === active.id) : designs;

  const chip = "shrink-0 border px-4 py-2 text-xs tracking-[0.08em] transition-colors min-h-10";
  return (
    <>
      <PageIntro eyebrow={t("collections.eyebrow")} title={t("collections.title")} lead={t("collections.lead")} />
      <div className="sticky top-16 z-30 border-y border-border bg-background/95 backdrop-blur-md md:top-[7.6rem] lg:top-20">
        <nav aria-label={t("collections.eyebrow")} className="no-scrollbar mx-auto flex max-w-7xl gap-2 overflow-x-auto px-6 py-3 md:px-8">
          <Link to="/collections" search={{}} className={cn(chip, !active ? "border-charcoal bg-charcoal text-on-charcoal" : "border-border hover:border-gold")}>
            {t("collections.all")}
          </Link>
          {categories.map((c) => (
            <Link
              key={c.id}
              to="/collections"
              search={{ category: c.slug }}
              className={cn(chip, active?.id === c.id ? "border-charcoal bg-charcoal text-on-charcoal" : "border-border hover:border-gold")}
            >
              {pick(c, "name", lang)}
            </Link>
          ))}
        </nav>
      </div>
      <section className="mx-auto max-w-7xl px-6 py-12 md:px-8 md:py-16">
        {active && <p className="mb-8 max-w-2xl text-muted-foreground">{pick(active, "description", lang)}</p>}
        <p className="mb-6 text-xs uppercase tracking-[0.14em] text-muted-foreground">
          {list.length} {t("collections.count")}
        </p>
        {list.length === 0 ? (
          <div className="border border-dashed border-border px-6 py-16 text-center">
            <h2 className="font-display text-3xl">{t("collections.empty.title")}</h2>
            <p className="mx-auto mt-3 max-w-md text-muted-foreground">{t("collections.empty.body")}</p>
            <Link to="/contact" className="mt-8 inline-flex h-11 items-center bg-charcoal px-6 text-xs uppercase tracking-[0.12em] text-on-charcoal">
              {t("nav.contact")}
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-x-4 gap-y-10 md:gap-x-6 lg:grid-cols-3 xl:grid-cols-4">
            {list.map((d, i) => (
              <DesignCard key={d.id} design={d} eager={i < 4} />
            ))}
          </div>
        )}
      </section>
    </>
  );
}
