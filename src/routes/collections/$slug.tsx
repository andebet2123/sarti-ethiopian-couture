import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { useState } from "react";
import { ArrowLeft, Maximize2 } from "lucide-react";
import { categoriesQuery, designQuery, designsQuery } from "@/lib/queries";
import { formatPrice, useT } from "@/lib/i18n";
import { pick } from "@/lib/lang";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { DesignCard } from "@/components/site/DesignCard";
import { RouteError, RouteNotFound } from "@/components/site/RouteStates";

export const Route = createFileRoute("/collections/$slug")({
  loader: async ({ context, params }) => {
    const [design] = await Promise.all([
      context.queryClient.ensureQueryData(designQuery(params.slug)),
      context.queryClient.ensureQueryData(designsQuery),
      context.queryClient.ensureQueryData(categoriesQuery),
    ]);
    if (!design) throw notFound();
    return { title: design.title_en, summary: design.summary_en };
  },
  head: ({ loaderData }) => {
    const title = loaderData ? `${loaderData.title} — Sarti's Fashion` : "Design unavailable — Sarti's Fashion";
    const description = loaderData?.summary || "A made-to-measure design from the Sarti's Fashion atelier in Addis Ababa.";
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:type", content: "product" },
        { name: "twitter:card", content: "summary_large_image" },
        ...(loaderData ? [] : [{ name: "robots", content: "noindex" }]),
      ],
    };
  },
  component: DesignPage,
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
});

function DesignPage() {
  const { slug } = Route.useParams();
  const { t, lang } = useT();
  const { data: design } = useSuspenseQuery(designQuery(slug));
  const { data: designs } = useSuspenseQuery(designsQuery);
  const { data: categories } = useSuspenseQuery(categoriesQuery);
  const [zoom, setZoom] = useState(false);
  if (!design) return <RouteNotFound />;

  const category = categories.find((c) => c.id === design.category_id);
  const related = designs.filter((d) => d.id !== design.id && d.category_id === design.category_id).concat(designs.filter((d) => d.id !== design.id && d.category_id !== design.category_id)).slice(0, 3);
  const title = pick(design, "title", lang);
  const sections = [
    ["design.description", pick(design, "description", lang)],
    ["design.fabric", pick(design, "fabric", lang)],
    ["design.craft", pick(design, "craftsmanship", lang)],
  ] as const;

  return (
    <>
      <div className="mx-auto max-w-7xl px-6 pt-6 md:px-8 md:pt-10">
        <Link to="/collections" className="inline-flex min-h-10 items-center gap-2 text-sm text-muted-foreground hover:text-foreground">
          <ArrowLeft className="size-4" /> {t("design.back")}
        </Link>
      </div>
      <article className="mx-auto grid max-w-7xl gap-10 px-6 pb-20 pt-6 md:grid-cols-2 md:gap-16 md:px-8 md:pb-28">
        <div className="md:sticky md:top-28 md:self-start">
          <button type="button" onClick={() => setZoom(true)} className="group relative block w-full overflow-hidden bg-muted" aria-label={t("design.zoom")}>
            <img src={design.image_url} alt={title} className="aspect-[3/4] w-full object-cover" />
            <span className="absolute bottom-4 right-4 flex size-10 items-center justify-center bg-background/90 text-foreground">
              <Maximize2 className="size-4" />
            </span>
          </button>
        </div>
        <div>
          {category && (
            <Link to="/collections" search={{ category: category.slug }} className="eyebrow hover:underline">
              {pick(category, "name", lang)}
            </Link>
          )}
          <h1 className="display-lg mt-4">{title}</h1>
          <p className="mt-5 text-lg leading-relaxed text-muted-foreground">{pick(design, "summary", lang)}</p>
          <dl className="mt-8 grid grid-cols-2 gap-6 border-y border-border py-6">
            <div>
              <dt className="text-xs uppercase tracking-[0.12em] text-muted-foreground">{t("design.from")}</dt>
              <dd className="mt-1 font-display text-2xl">{formatPrice(design.price_from, lang) ?? t("design.priceOnRequest")}</dd>
            </div>
            {design.lead_time_weeks != null && (
              <div>
                <dt className="text-xs uppercase tracking-[0.12em] text-muted-foreground">{t("design.leadTime")}</dt>
                <dd className="mt-1 font-display text-2xl">
                  {design.lead_time_weeks} {t("design.weeks")}
                </dd>
              </div>
            )}
          </dl>
          <Link
            to="/booking"
            search={{ design: design.slug }}
            className="mt-8 flex h-13 w-full items-center justify-center bg-gold text-xs font-medium uppercase tracking-[0.14em] text-gold-foreground hover:bg-gold/85 sm:w-auto sm:px-10"
          >
            {t("design.request")}
          </Link>
          <div className="mt-12 space-y-10">
            {sections.map(([key, body]) =>
              body ? (
                <section key={key}>
                  <h2 className="font-display text-2xl">{t(key)}</h2>
                  <div className="mt-2 hairline w-16" />
                  <p className="mt-4 whitespace-pre-line leading-relaxed text-foreground/80">{body}</p>
                </section>
              ) : null,
            )}
          </div>
        </div>
      </article>

      {related.length > 0 && (
        <section className="border-t border-border bg-ivory-deep/50 py-16 md:py-24">
          <div className="mx-auto max-w-7xl px-6 md:px-8">
            <h2 className="display-lg">{t("design.related")}</h2>
            <div className="mt-10 grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-3 md:gap-x-6">
              {related.map((d) => (
                <DesignCard key={d.id} design={d} />
              ))}
            </div>
          </div>
        </section>
      )}

      <Dialog open={zoom} onOpenChange={setZoom}>
        <DialogContent className="max-h-[95vh] max-w-[95vw] border-none bg-charcoal p-0 sm:max-w-4xl">
          <DialogTitle className="sr-only">{title}</DialogTitle>
          <img src={design.image_url} alt={title} className="max-h-[92vh] w-full object-contain" />
        </DialogContent>
      </Dialog>
    </>
  );
}
