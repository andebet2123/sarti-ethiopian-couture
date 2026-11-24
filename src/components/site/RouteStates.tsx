import { Link, useRouter, type ErrorComponentProps } from "@tanstack/react-router";
import { useT } from "@/lib/i18n";

export function RouteError({ error, reset }: ErrorComponentProps) {
  const { t } = useT();
  const router = useRouter();
  if (error) console.error(error);
  return (
    <div role="alert" className="mx-auto flex min-h-[55vh] max-w-md flex-col items-center justify-center px-6 text-center">
      <p className="eyebrow">{t("state.error.title")}</p>
      <p className="mt-4 text-muted-foreground">{t("state.error.body")}</p>
      <button
        type="button"
        onClick={() => {
          void router.invalidate();
          reset();
        }}
        className="mt-8 inline-flex h-11 items-center bg-charcoal px-6 text-xs uppercase tracking-[0.12em] text-on-charcoal"
      >
        {t("state.retry")}
      </button>
    </div>
  );
}

export function RouteNotFound() {
  const { t } = useT();
  return (
    <div className="mx-auto flex min-h-[55vh] max-w-md flex-col items-center justify-center px-6 text-center">
      <p className="eyebrow">404</p>
      <h1 className="display-lg mt-4">{t("design.notFound")}</h1>
      <Link to="/collections" className="mt-8 inline-flex h-11 items-center bg-charcoal px-6 text-xs uppercase tracking-[0.12em] text-on-charcoal">
        {t("design.back")}
      </Link>
    </div>
  );
}
