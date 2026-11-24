import { Link } from "@tanstack/react-router";
import type { Design } from "@/lib/queries";
import { formatPrice, useT } from "@/lib/i18n";
import { pick } from "@/lib/lang";
import { cn } from "@/lib/utils";

export function DesignCard({ design, className, eager = false }: { design: Design; className?: string; eager?: boolean }) {
  const { t, lang } = useT();
  const price = formatPrice(design.price_from, lang);
  return (
    <Link to="/collections/$slug" params={{ slug: design.slug }} className={cn("group block", className)}>
      <div className="relative aspect-[3/4] overflow-hidden bg-muted">
        {design.image_url && (
          <img
            src={design.image_url}
            alt={pick(design, "title", lang)}
            loading={eager ? "eager" : "lazy"}
            className="size-full object-cover transition-transform duration-700 group-hover:scale-[1.03]"
          />
        )}
        <div className="pointer-events-none absolute inset-2 border border-gold/0 transition-colors duration-500 group-hover:border-gold/60" />
      </div>
      <div className="mt-4 flex items-start justify-between gap-4">
        <div className="min-w-0">
          <h3 className="font-display text-xl leading-tight md:text-2xl">{pick(design, "title", lang)}</h3>
          <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{pick(design, "summary", lang)}</p>
        </div>
      </div>
      <p className="mt-2 text-xs uppercase tracking-[0.12em] text-gold-deep">{price ?? t("design.priceOnRequest")}</p>
    </Link>
  );
}
