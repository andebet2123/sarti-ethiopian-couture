import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { Check, Clock, Loader2, Mail, MapPin, Phone } from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";
import { settingsQuery } from "@/lib/queries";
import { useT } from "@/lib/i18n";
import { pick } from "@/lib/lang";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { PageIntro } from "@/components/site/PageIntro";
import { SocialLinks } from "@/components/site/SocialLinks";
import { RouteError, RouteNotFound } from "@/components/site/RouteStates";

export const Route = createFileRoute("/contact")({
  head: () => ({
    meta: [
      { title: "Contact & Visit — Sarti's Fashion" },
      { name: "description", content: "Visit the Sarti's Fashion atelier in Addis Ababa, call, email or send an inquiry. Opening hours and directions." },
      { property: "og:title", content: "Visit the atelier — Sarti's Fashion" },
      { property: "og:description", content: "Address, phone, opening hours and an inquiry form for the Sarti's Fashion atelier." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(settingsQuery),
  component: Contact,
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
});

const empty = { fullName: "", email: "", phone: "", subject: "", message: "" };

function Contact() {
  const { t, lang } = useT();
  const { data: settings } = useSuspenseQuery(settingsQuery);
  const c = settings.contact;
  const [form, setForm] = useState(empty);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);

  const schema = z.object({
    fullName: z.string().trim().min(2, t("form.required")).max(120),
    email: z.string().trim().email(t("form.invalidEmail")).max(255),
    phone: z.string().trim().max(40).refine((v) => v === "" || /^[+\d][\d\s()-]{5,39}$/.test(v), t("form.invalidPhone")),
    subject: z.string().trim().max(160),
    message: z.string().trim().min(5, t("form.tooShort")).max(3000),
  });

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    const r = schema.safeParse(form);
    if (!r.success) {
      const errs: Record<string, string> = {};
      for (const i of r.error.issues) errs[String(i.path[0])] ??= i.message;
      setErrors(errs);
      return;
    }
    setErrors({});
    setSending(true);
    const { error } = await supabase.from("inquiries").insert({
      full_name: r.data.fullName,
      email: r.data.email,
      phone: r.data.phone,
      subject: r.data.subject,
      message: r.data.message,
      status: "new",
    });
    setSending(false);
    if (error) {
      console.error(error);
      toast.error(t("contact.toast.error"));
      return;
    }
    toast.success(t("contact.toast.success"));
    setSent(true);
    setForm(empty);
  }

  const err = (k: string) => errors[k] && <p className="mt-1.5 text-sm text-destructive">{errors[k]}</p>;
  const mapSrc = c.map_query ? `https://www.google.com/maps?q=${encodeURIComponent(c.map_query)}&output=embed` : null;

  return (
    <>
      <PageIntro eyebrow={t("contact.eyebrow")} title={t("contact.title")} lead={t("contact.lead")} />
      <section className="mx-auto grid max-w-7xl gap-14 px-6 pb-20 md:grid-cols-[0.9fr_1.1fr] md:gap-20 md:px-8 md:pb-28">
        <div>
          <ul className="space-y-7">
            {[
              { Icon: MapPin, label: t("contact.address"), value: pick(c, "address", lang) },
              { Icon: Phone, label: t("contact.phone"), value: c.phone, href: c.phone ? `tel:${c.phone.replace(/\s/g, "")}` : undefined },
              { Icon: Mail, label: t("contact.email"), value: c.email, href: c.email ? `mailto:${c.email}` : undefined },
              { Icon: Clock, label: t("contact.hours"), value: pick(c, "hours", lang) },
            ]
              .filter((i) => i.value)
              .map(({ Icon, label, value, href }) => (
                <li key={label} className="flex gap-4">
                  <span className="flex size-11 shrink-0 items-center justify-center border border-gold/60 text-gold-deep">
                    <Icon className="size-4" />
                  </span>
                  <div>
                    <p className="text-xs uppercase tracking-[0.12em] text-muted-foreground">{label}</p>
                    {href ? (
                      <a href={href} className="mt-1 block font-display text-xl hover:text-gold-deep">
                        {value}
                      </a>
                    ) : (
                      <p className="mt-1 font-display text-xl">{value}</p>
                    )}
                  </div>
                </li>
              ))}
          </ul>
          <div className="mt-10">
            <p className="text-xs uppercase tracking-[0.12em] text-muted-foreground">{t("contact.social")}</p>
            <SocialLinks social={settings.social} className="mt-3" />
          </div>
          {mapSrc && (
            <div className="mt-10">
              <iframe title={t("contact.directions")} src={mapSrc} loading="lazy" className="aspect-[4/3] w-full border border-border grayscale-[40%]" referrerPolicy="no-referrer-when-downgrade" />
              <a
                href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(c.map_query)}`}
                target="_blank"
                rel="noreferrer"
                className="mt-3 inline-block text-sm underline decoration-gold underline-offset-4"
              >
                {t("contact.directions")} →
              </a>
            </div>
          )}
        </div>

        <div className="border border-border bg-card p-6 md:p-10">
          {sent ? (
            <div className="py-10 text-center">
              <span className="mx-auto flex size-14 items-center justify-center rounded-full bg-gold text-gold-foreground">
                <Check className="size-6" />
              </span>
              <h2 className="mt-6 font-display text-3xl">{t("contact.success.title")}</h2>
              <p className="mt-3 text-muted-foreground">{t("contact.success.body")}</p>
              <button type="button" onClick={() => setSent(false)} className="mt-8 text-sm underline decoration-gold underline-offset-4">
                {t("contact.success.again")}
              </button>
            </div>
          ) : (
            <form onSubmit={onSubmit} noValidate className="space-y-5">
              <h2 className="font-display text-3xl">{t("contact.form.title")}</h2>
              <div>
                <Label htmlFor="c-name">{t("booking.fullName")}</Label>
                <Input id="c-name" autoComplete="name" maxLength={120} className="mt-2 h-12" value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} />
                {err("fullName")}
              </div>
              <div className="grid gap-5 sm:grid-cols-2">
                <div>
                  <Label htmlFor="c-email">{t("booking.email")}</Label>
                  <Input id="c-email" type="email" autoComplete="email" maxLength={255} className="mt-2 h-12" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
                  {err("email")}
                </div>
                <div>
                  <Label htmlFor="c-phone">{t("booking.phone")}</Label>
                  <Input id="c-phone" type="tel" autoComplete="tel" maxLength={40} className="mt-2 h-12" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
                  {err("phone")}
                </div>
              </div>
              <div>
                <Label htmlFor="c-subject">{t("contact.form.subject")}</Label>
                <Input id="c-subject" maxLength={160} className="mt-2 h-12" value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} />
              </div>
              <div>
                <Label htmlFor="c-message">{t("contact.form.message")}</Label>
                <Textarea id="c-message" rows={6} maxLength={3000} className="mt-2" value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} />
                {err("message")}
              </div>
              <button type="submit" disabled={sending} className="inline-flex h-12 w-full items-center justify-center gap-2 bg-charcoal text-xs uppercase tracking-[0.12em] text-on-charcoal hover:bg-charcoal-soft disabled:opacity-60">
                {sending && <Loader2 className="size-4 animate-spin" />}
                {sending ? t("contact.form.sending") : t("contact.form.send")}
              </button>
            </form>
          )}
        </div>
      </section>
    </>
  );
}
