import { Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo, useState, type ReactNode } from "react";
import { Check, Gift, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";
import type { Service } from "@/lib/queries";
import type { BookingSettings } from "@/lib/settings";
import { availableSlots, bookingReference, daysBetween, formatSlot, fromIsoDate, isBookableDay, todayInAddis, toIsoDate } from "@/lib/booking";
import { fetchBookedSlots, submitAppointment } from "@/lib/booking-client";
import { formatDate, formatPrice, useT, type TKey } from "@/lib/i18n";
import { pick } from "@/lib/lang";
import { cn } from "@/lib/utils";
import { Calendar } from "@/components/ui/calendar";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";

type Mode = "consultation" | "birthday";
type StepId = "service" | "celebration" | "datetime" | "details" | "review";

interface Details {
  fullName: string;
  email: string;
  phone: string;
  measurements: string;
  notes: string;
}
interface Celebration {
  recipient: string;
  date: string;
  budget: string;
  keepSurprise: boolean;
}

const BUDGETS = ["", "< 10,000 ETB", "10,000 – 25,000 ETB", "25,000 – 50,000 ETB", "50,000+ ETB"];

export function BookingWizard({
  mode,
  services,
  settings,
  initialServiceSlug,
  initialNotes = "",
}: {
  mode: Mode;
  services: Service[];
  settings: BookingSettings;
  initialServiceSlug?: string | undefined;
  initialNotes?: string;
}) {
  const { t, lang } = useT();
  const qc = useQueryClient();
  const steps: StepId[] = mode === "birthday" ? ["service", "celebration", "datetime", "details", "review"] : ["service", "datetime", "details", "review"];
  const stepLabel: Record<StepId, TKey> = {
    service: mode === "birthday" ? "booking.step.package" : "booking.step.service",
    celebration: "booking.step.celebration",
    datetime: "booking.step.datetime",
    details: "booking.step.details",
    review: "booking.step.review",
  };

  const initialService = services.find((s) => s.slug === initialServiceSlug);
  const [step, setStep] = useState(0);
  const [serviceId, setServiceId] = useState<string | null>(initialService?.id ?? null);
  const [generalConsult, setGeneralConsult] = useState(false);
  const [date, setDate] = useState<string | null>(null);
  const [time, setTime] = useState<string | null>(null);
  const [details, setDetails] = useState<Details>({ fullName: "", email: "", phone: "", measurements: "", notes: initialNotes });
  const [celebration, setCelebration] = useState<Celebration>({ recipient: "", date: "", budget: "", keepSurprise: true });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [doneId, setDoneId] = useState<string | null>(null);

  const today = todayInAddis();
  const booked = useQuery({
    queryKey: ["booked-slots", date],
    queryFn: () => fetchBookedSlots(date!),
    enabled: !!date,
    staleTime: 15_000,
  });
  const slots = useMemo(() => (date && booked.data ? availableSlots(date, settings, booked.data) : []), [date, booked.data, settings]);
  const service = services.find((s) => s.id === serviceId);
  const current = steps[step]!;

  const detailsSchema = z.object({
    fullName: z.string().trim().min(2, t("form.required")).max(120),
    email: z.string().trim().email(t("form.invalidEmail")).max(255),
    phone: z.string().trim().regex(/^[+\d][\d\s()-]{5,39}$/, t("form.invalidPhone")),
    measurements: z.string().max(2000),
    notes: z.string().max(2000),
  });

  function validate(id: StepId): boolean {
    const e: Record<string, string> = {};
    if (id === "service" && !serviceId && !(mode === "consultation" && generalConsult)) e["service"] = t("form.chooseOption");
    if (id === "celebration") {
      if (celebration.recipient.trim().length < 2) e["recipient"] = t("form.required");
      if (!celebration.date) e["celebrationDate"] = t("form.required");
    }
    if (id === "datetime" && (!date || !time)) e["datetime"] = t("form.chooseOption");
    if (id === "details") {
      const r = detailsSchema.safeParse(details);
      if (!r.success) for (const issue of r.error.issues) e[String(issue.path[0])] ??= issue.message;
    }
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  function next() {
    if (!validate(current)) return;
    setStep((s) => Math.min(s + 1, steps.length - 1));
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function submit() {
    if (!date || !time) return;
    if (typeof navigator !== "undefined" && !navigator.onLine) {
      toast.error(t("booking.toast.offline"));
      return;
    }
    setSubmitting(true);
    const d = detailsSchema.parse(details);
    const ideas = mode === "birthday" ? d.notes : d.notes;
    const res = await submitAppointment({
      booking_type: mode === "birthday" ? "birthday" : "consultation",
      service_id: serviceId,
      appointment_date: date,
      appointment_time: time,
      full_name: d.fullName,
      email: d.email,
      phone: d.phone,
      measurements: d.measurements,
      notes: ideas,
      language: lang,
      recipient_name: mode === "birthday" ? celebration.recipient.trim() : "",
      celebration_date: mode === "birthday" && celebration.date ? celebration.date : null,
      budget: mode === "birthday" ? celebration.budget : "",
      keep_surprise: mode === "birthday" ? celebration.keepSurprise : false,
    });
    setSubmitting(false);
    if (res.ok) {
      setDoneId(res.id);
      toast.success(t("booking.toast.success"));
      void qc.invalidateQueries({ queryKey: ["booked-slots", date] });
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    if (res.reason === "taken" || res.reason === "invalid") {
      toast.error(t("booking.toast.taken"));
      setTime(null);
      void qc.invalidateQueries({ queryKey: ["booked-slots", date] });
      setStep(steps.indexOf("datetime"));
      return;
    }
    toast.error(t("booking.toast.error"));
  }

  function reset() {
    setDoneId(null);
    setStep(0);
    setDate(null);
    setTime(null);
    setServiceId(null);
    setDetails({ fullName: "", email: "", phone: "", measurements: "", notes: "" });
    setCelebration({ recipient: "", date: "", budget: "", keepSurprise: true });
  }

  if (doneId) {
    return (
      <div className="mx-auto max-w-xl border border-gold/50 bg-card px-6 py-12 text-center md:px-12">
        <span className="mx-auto flex size-14 items-center justify-center rounded-full bg-gold text-gold-foreground">
          {mode === "birthday" ? <Gift className="size-6" /> : <Check className="size-6" />}
        </span>
        <h2 className="display-lg mt-6">{t(mode === "birthday" ? "birthday.success.title" : "booking.success.title")}</h2>
        <p className="mt-4 text-muted-foreground">{t("booking.success.body")}</p>
        <div className="mx-auto mt-8 max-w-xs border-y border-border py-4">
          <p className="text-xs uppercase tracking-[0.14em] text-muted-foreground">{t("booking.success.ref")}</p>
          <p className="mt-1 font-display text-3xl tracking-[0.08em]">{bookingReference(doneId)}</p>
          {date && time && (
            <p className="mt-2 text-sm text-foreground/75">
              {formatDate(date, lang)} · {formatSlot(time, lang)}
            </p>
          )}
        </div>
        <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
          <button type="button" onClick={reset} className="inline-flex h-11 items-center justify-center border border-border px-6 text-xs uppercase tracking-[0.12em] hover:border-gold">
            {t("booking.success.another")}
          </button>
          <Link to="/" className="inline-flex h-11 items-center justify-center bg-charcoal px-6 text-xs uppercase tracking-[0.12em] text-on-charcoal">
            {t("booking.success.home")}
          </Link>
        </div>
      </div>
    );
  }

  const fieldError = (k: string) => errors[k] && <p className="mt-1.5 text-sm text-destructive">{errors[k]}</p>;
  const option = (selected: boolean) =>
    cn("w-full border p-5 text-left transition-colors", selected ? "border-charcoal bg-card ring-1 ring-charcoal" : "border-border bg-card/60 hover:border-gold");

  return (
    <div className="mx-auto max-w-3xl">
      {/* Progress */}
      <ol className="mb-10 flex gap-2" aria-label={t("booking.title")}>
        {steps.map((s, i) => (
          <li key={s} className="flex-1">
            <div className={cn("h-0.5", i <= step ? "bg-gold" : "bg-border")} />
            <p className={cn("mt-2 hidden text-[0.7rem] uppercase tracking-[0.12em] sm:block", i === step ? "text-foreground" : "text-muted-foreground")}>{t(stepLabel[s])}</p>
          </li>
        ))}
      </ol>
      <p className="mb-2 text-xs uppercase tracking-[0.14em] text-muted-foreground sm:hidden">
        {step + 1} / {steps.length} · {t(stepLabel[current])}
      </p>

      {current === "service" && (
        <section>
          <h2 className="font-display text-3xl">{t(mode === "birthday" ? "birthday.choosePackage" : "booking.chooseService")}</h2>
          <div className="mt-6 grid gap-3">
            {services.map((s) => (
              <button
                key={s.id}
                type="button"
                aria-pressed={serviceId === s.id}
                onClick={() => {
                  setServiceId(s.id);
                  setGeneralConsult(false);
                }}
                className={option(serviceId === s.id)}
              >
                <span className="flex items-baseline justify-between gap-4">
                  <span className="font-display text-2xl">{pick(s, "name", lang)}</span>
                  <span className="shrink-0 text-xs uppercase tracking-[0.1em] text-gold-deep">{formatPrice(s.price_from, lang) ?? t("design.priceOnRequest")}</span>
                </span>
                <span className="mt-2 line-clamp-2 block text-sm text-muted-foreground">{pick(s, "description", lang)}</span>
                <span className="mt-2 block text-xs text-foreground/60">
                  {s.duration_minutes} {t("services.duration")}
                </span>
              </button>
            ))}
            {mode === "consultation" && (
              <button
                type="button"
                aria-pressed={generalConsult}
                onClick={() => {
                  setServiceId(null);
                  setGeneralConsult(true);
                }}
                className={option(generalConsult)}
              >
                <span className="font-display text-2xl">{t("booking.anyService")}</span>
              </button>
            )}
          </div>
          {fieldError("service")}
        </section>
      )}

      {current === "celebration" && (
        <section className="space-y-6">
          <h2 className="font-display text-3xl">{t("booking.step.celebration")}</h2>
          <div>
            <Label htmlFor="recipient">{t("birthday.recipient")}</Label>
            <Input id="recipient" className="mt-2 h-12 bg-card" maxLength={120} value={celebration.recipient} onChange={(e) => setCelebration({ ...celebration, recipient: e.target.value })} />
            {fieldError("recipient")}
          </div>
          <div>
            <Label htmlFor="bday">{t("birthday.celebrationDate")}</Label>
            <Input id="bday" type="date" min={today} className="mt-2 h-12 bg-card" value={celebration.date} onChange={(e) => setCelebration({ ...celebration, date: e.target.value })} />
            {fieldError("celebrationDate")}
            {celebration.date && celebration.date >= today && daysBetween(today, celebration.date) < 21 && (
              <p className="mt-2 border-l-2 border-rose pl-3 text-sm text-foreground/75">{t("birthday.tightTimeline")}</p>
            )}
          </div>
          <div>
            <Label>{t("birthday.budget")}</Label>
            <div className="mt-2 flex flex-wrap gap-2">
              {BUDGETS.map((b) => (
                <button
                  key={b || "any"}
                  type="button"
                  aria-pressed={celebration.budget === b}
                  onClick={() => setCelebration({ ...celebration, budget: b })}
                  className={cn("min-h-10 border px-4 text-sm", celebration.budget === b ? "border-charcoal bg-charcoal text-on-charcoal" : "border-border bg-card hover:border-gold")}
                >
                  {b || t("birthday.budget.any")}
                </button>
              ))}
            </div>
          </div>
          <div className="flex items-start justify-between gap-6 border border-border bg-card p-5">
            <div>
              <Label htmlFor="surprise" className="text-base">
                {t("birthday.keepSurprise")}
              </Label>
              <p className="mt-1 text-sm text-muted-foreground">{t("birthday.keepSurpriseHint")}</p>
            </div>
            <Switch id="surprise" checked={celebration.keepSurprise} onCheckedChange={(v) => setCelebration({ ...celebration, keepSurprise: v })} />
          </div>
        </section>
      )}

      {current === "datetime" && (
        <section>
          <h2 className="font-display text-3xl">{t(mode === "birthday" ? "birthday.consultTitle" : "booking.chooseDate")}</h2>
          <div className="mt-6 grid gap-8 md:grid-cols-[auto_1fr]">
            <div className="border border-border bg-card p-2">
              <Calendar
                mode="single"
                selected={date ? fromIsoDate(date) : undefined}
                onSelect={(d) => {
                  setDate(d ? toIsoDate(d) : null);
                  setTime(null);
                }}
                disabled={(d) => !isBookableDay(toIsoDate(d), settings, today)}
                startMonth={fromIsoDate(today)}
                formatters={
                  lang === "am"
                    ? {
                        formatCaption: (d) => new Intl.DateTimeFormat("am-ET", { month: "long", year: "numeric" }).format(d),
                        formatWeekdayName: (d) => new Intl.DateTimeFormat("am-ET", { weekday: "narrow" }).format(d),
                      }
                    : {}
                }
                className="[--cell-size:2.6rem]"
              />
              {settings.closed_weekdays.includes(0) && <p className="px-3 pb-2 text-xs text-muted-foreground">{t("booking.closedNote")}</p>}
            </div>
            <div>
              <p className="text-sm font-medium">{t("booking.chooseTime")}</p>
              {date && <p className="mt-1 text-sm text-muted-foreground">{formatDate(date, lang)}</p>}
              <div className="mt-4">
                {!date ? (
                  <p className="text-sm text-muted-foreground">{t("booking.pickDayFirst")}</p>
                ) : booked.isPending ? (
                  <p className="inline-flex items-center gap-2 text-sm text-muted-foreground">
                    <Loader2 className="size-4 animate-spin" /> {t("booking.loadingSlots")}
                  </p>
                ) : booked.isError ? (
                  <div className="text-sm">
                    <p className="text-destructive">{t("state.error.body")}</p>
                    <button type="button" onClick={() => booked.refetch()} className="mt-2 underline decoration-gold underline-offset-4">
                      {t("state.retry")}
                    </button>
                  </div>
                ) : slots.every((s) => !s.available) ? (
                  <p className="text-sm text-muted-foreground">{t("booking.noSlots")}</p>
                ) : (
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-2 lg:grid-cols-3">
                    {slots.map((s) => (
                      <button
                        key={s.time}
                        type="button"
                        disabled={!s.available}
                        aria-pressed={time === s.time}
                        onClick={() => setTime(s.time)}
                        className={cn(
                          "min-h-12 border px-3 text-sm transition-colors",
                          !s.available && "cursor-not-allowed border-dashed text-muted-foreground line-through",
                          s.available && (time === s.time ? "border-charcoal bg-charcoal text-on-charcoal" : "border-border bg-card hover:border-gold"),
                        )}
                      >
                        {formatSlot(s.time, lang)}
                        {!s.available && <span className="sr-only"> — {t("booking.slotTaken")}</span>}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
          {fieldError("datetime")}
        </section>
      )}

      {current === "details" && (
        <section className="space-y-5">
          <h2 className="font-display text-3xl">{t("booking.step.details")}</h2>
          <div className="grid gap-5 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <Label htmlFor="fullName">{t("booking.fullName")}</Label>
              <Input id="fullName" autoComplete="name" className="mt-2 h-12 bg-card" maxLength={120} value={details.fullName} onChange={(e) => setDetails({ ...details, fullName: e.target.value })} />
              {fieldError("fullName")}
            </div>
            <div>
              <Label htmlFor="email">{t("booking.email")}</Label>
              <Input id="email" type="email" autoComplete="email" inputMode="email" className="mt-2 h-12 bg-card" maxLength={255} value={details.email} onChange={(e) => setDetails({ ...details, email: e.target.value })} />
              {fieldError("email")}
            </div>
            <div>
              <Label htmlFor="phone">{t("booking.phone")}</Label>
              <Input id="phone" type="tel" autoComplete="tel" inputMode="tel" placeholder="+251 9…" className="mt-2 h-12 bg-card" maxLength={40} value={details.phone} onChange={(e) => setDetails({ ...details, phone: e.target.value })} />
              {fieldError("phone")}
            </div>
          </div>
          {mode === "consultation" && (
            <div>
              <Label htmlFor="measurements">{t("booking.measurements")}</Label>
              <p className="mt-1 text-xs text-muted-foreground">{t("booking.measurementsHint")}</p>
              <Textarea id="measurements" rows={3} maxLength={2000} className="mt-2 bg-card" value={details.measurements} onChange={(e) => setDetails({ ...details, measurements: e.target.value })} />
            </div>
          )}
          <div>
            <Label htmlFor="notes">{t(mode === "birthday" ? "birthday.ideas" : "booking.notes")}</Label>
            {mode === "consultation" && <p className="mt-1 text-xs text-muted-foreground">{t("booking.notesHint")}</p>}
            <Textarea id="notes" rows={4} maxLength={2000} className="mt-2 bg-card" value={details.notes} onChange={(e) => setDetails({ ...details, notes: e.target.value })} />
          </div>
        </section>
      )}

      {current === "review" && (
        <section>
          <h2 className="font-display text-3xl">{t("booking.review.title")}</h2>
          <dl className="mt-6 divide-y divide-border border-y border-border">
            <ReviewRow label={t(mode === "birthday" ? "birthday.review.package" : "booking.review.service")} onEdit={() => setStep(steps.indexOf("service"))} editLabel={t("booking.review.edit")}>
              {service ? pick(service, "name", lang) : t("booking.anyService")}
            </ReviewRow>
            {mode === "birthday" && (
              <ReviewRow label={t("birthday.review.for")} onEdit={() => setStep(steps.indexOf("celebration"))} editLabel={t("booking.review.edit")}>
                {celebration.recipient}
                {celebration.date && <span className="block text-sm text-muted-foreground">{formatDate(celebration.date, lang)}</span>}
                {celebration.keepSurprise && <span className="block text-sm text-gold-deep">{t("birthday.keepSurprise")}</span>}
              </ReviewRow>
            )}
            <ReviewRow label={t("booking.review.when")} onEdit={() => setStep(steps.indexOf("datetime"))} editLabel={t("booking.review.edit")}>
              {date && formatDate(date, lang)}
              {time && <span className="block text-sm text-muted-foreground">{formatSlot(time, lang)}</span>}
            </ReviewRow>
            <ReviewRow label={t("booking.review.contact")} onEdit={() => setStep(steps.indexOf("details"))} editLabel={t("booking.review.edit")}>
              {details.fullName}
              <span className="block text-sm text-muted-foreground">
                {details.email} · {details.phone}
              </span>
            </ReviewRow>
          </dl>
        </section>
      )}

      {/* Actions */}
      <div className="sticky bottom-[4.5rem] z-20 -mx-6 mt-10 flex gap-3 border-t border-border bg-background/95 px-6 py-4 backdrop-blur md:static md:mx-0 md:border-none md:bg-transparent md:px-0">
        {step > 0 && (
          <button type="button" onClick={() => setStep(step - 1)} className="h-12 flex-1 border border-border px-6 text-xs uppercase tracking-[0.12em] hover:border-gold md:flex-none">
            {t("booking.back")}
          </button>
        )}
        {current !== "review" ? (
          <button type="button" onClick={next} className="h-12 flex-[2] bg-charcoal px-8 text-xs uppercase tracking-[0.12em] text-on-charcoal hover:bg-charcoal-soft md:ml-auto md:flex-none">
            {t("booking.next")}
          </button>
        ) : (
          <button
            type="button"
            onClick={submit}
            disabled={submitting}
            className="inline-flex h-12 flex-[2] items-center justify-center gap-2 bg-gold px-8 text-xs font-medium uppercase tracking-[0.12em] text-gold-foreground hover:bg-gold/85 disabled:opacity-60 md:ml-auto md:flex-none"
          >
            {submitting && <Loader2 className="size-4 animate-spin" />}
            {submitting ? t("booking.submitting") : t("booking.confirm")}
          </button>
        )}
      </div>
    </div>
  );
}

function ReviewRow({ label, children, onEdit, editLabel }: { label: string; children: ReactNode; onEdit: () => void; editLabel: string }) {
  return (
    <div className="flex items-start justify-between gap-6 py-5">
      <div>
        <dt className="text-xs uppercase tracking-[0.12em] text-muted-foreground">{label}</dt>
        <dd className="mt-1.5 font-display text-xl">{children}</dd>
      </div>
      <button type="button" onClick={onEdit} className="min-h-10 shrink-0 text-sm underline decoration-gold underline-offset-4">
        {editLabel}
      </button>
    </div>
  );
}
