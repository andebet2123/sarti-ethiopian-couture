import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useSuspenseQuery } from "@tanstack/react-query";
import { designQuery, servicesQuery, settingsQuery } from "@/lib/queries";
import { translate, useT } from "@/lib/i18n";
import { pick } from "@/lib/lang";
import { PageIntro } from "@/components/site/PageIntro";
import { BookingWizard } from "@/components/booking/BookingWizard";
import { RouteError, RouteNotFound } from "@/components/site/RouteStates";

const SLUG = /^[a-z0-9-]{2,80}$/;

export const Route = createFileRoute("/booking")({
  validateSearch: (s: Record<string, unknown>): { service?: string; design?: string } => {
    const out: { service?: string; design?: string } = {};
    if (typeof s["service"] === "string" && SLUG.test(s["service"])) out.service = s["service"];
    if (typeof s["design"] === "string" && SLUG.test(s["design"])) out.design = s["design"];
    return out;
  },
  head: () => ({
    meta: [
      { title: "Book a Consultation — Sarti's Fashion" },
      { name: "description", content: "Choose a service and a time for your consultation at the Sarti's Fashion atelier in Addis Ababa." },
      { property: "og:title", content: "Book a Consultation — Sarti's Fashion" },
      { property: "og:description", content: "Pick a service, a day and a time. We confirm within one working day." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  loader: ({ context }) =>
    Promise.all([context.queryClient.ensureQueryData(servicesQuery), context.queryClient.ensureQueryData(settingsQuery)]),
  component: BookingPage,
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
});

function BookingPage() {
  const { t, lang } = useT();
  const { service, design } = Route.useSearch();
  const { data: services } = useSuspenseQuery(servicesQuery);
  const { data: settings } = useSuspenseQuery(settingsQuery);
  const designInfo = useQuery({ ...designQuery(design ?? ""), enabled: !!design });

  const list = services.filter((s) => s.kind === "service");
  const waitingForDesign = !!design && designInfo.isPending;
  const notes = designInfo.data ? `${translate(lang, "booking.interestedIn")}: ${pick(designInfo.data, "title", lang)}` : "";

  return (
    <>
      <PageIntro eyebrow={t("booking.eyebrow")} title={t("booking.title")} lead={t("booking.lead")} />
      <section className="px-6 pb-20 md:px-8 md:pb-28">
        {waitingForDesign ? (
          <div className="mx-auto h-64 max-w-3xl skeleton-silk" />
        ) : (
          <BookingWizard key={`${service ?? ""}-${design ?? ""}`} mode="consultation" services={list} settings={settings.booking} initialServiceSlug={service} initialNotes={notes} />
        )}
      </section>
    </>
  );
}
