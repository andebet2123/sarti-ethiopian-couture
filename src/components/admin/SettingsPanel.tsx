import { useQueryClient } from "@tanstack/react-query";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import type { Json } from "@/integrations/supabase/types";
import { parseSettings, type SiteSettings } from "@/lib/settings";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { BilingualField, Field } from "./fields";
import { PanelError } from "./AppointmentsPanel";

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export function SettingsPanel() {
  const q = useQuery({
    queryKey: ["admin", "settings"],
    queryFn: async () => {
      const { data, error } = await supabase.from("website_settings").select("key, value");
      if (error) throw error;
      return parseSettings(data);
    },
  });
  if (q.isPending) return <div className="h-64 skeleton-silk" />;
  if (q.isError) return <PanelError onRetry={() => q.refetch()} />;
  return <SettingsForm initial={q.data} />;
}

function SettingsForm({ initial }: { initial: SiteSettings }) {
  const qc = useQueryClient();
  const [s, setS] = useState<SiteSettings>(initial);
  const [slotsText, setSlotsText] = useState(initial.booking.slots.join(", "));
  const [saving, setSaving] = useState(false);
  const c = s.contact;
  const setContact = (k: keyof SiteSettings["contact"], v: string) => setS({ ...s, contact: { ...s.contact, [k]: v } });
  const setSocial = (k: keyof SiteSettings["social"], v: string) => setS({ ...s, social: { ...s.social, [k]: v } });

  async function save() {
    const slots = slotsText
      .split(/[,\s]+/)
      .map((x) => x.trim())
      .filter(Boolean)
      .map((x) => (/^\d:\d\d$/.test(x) ? `0${x}` : x));
    if (slots.some((x) => !/^([01]\d|2[0-3]):[0-5]\d$/.test(x))) { toast.error("Write times as 24-hour HH:MM, separated by commas — e.g. 10:00, 13:30."); return; }
    const booking = { ...s.booking, slots: [...new Set(slots)].sort() };
    setSaving(true);
    const rows = [
      { key: "contact", value: s.contact as unknown as NonNullable<Json> },
      { key: "social", value: s.social as unknown as NonNullable<Json> },
      { key: "booking", value: booking as unknown as NonNullable<Json> },
    ];
    const { error } = await supabase.from("website_settings").upsert(rows, { onConflict: "key" });
    setSaving(false);
    if (error) { toast.error(error.message); return; }
    setS({ ...s, booking });
    setSlotsText(booking.slots.join(", "));
    toast.success("Site details saved");
    void qc.invalidateQueries({ queryKey: ["settings"] });
    void qc.invalidateQueries({ queryKey: ["admin", "settings"] });
  }

  return (
    <div className="space-y-12">
      <section className="space-y-4">
        <h3 className="font-display text-2xl">Contact details</h3>
        <p className="text-sm text-muted-foreground">Shown on the contact page and in the footer.</p>
        <BilingualField label="Address" max={300} en={c.address_en} am={c.address_am} onEn={(v) => setContact("address_en", v)} onAm={(v) => setContact("address_am", v)} />
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Phone">
            <Input type="tel" maxLength={40} value={c.phone} onChange={(e) => setContact("phone", e.target.value)} />
          </Field>
          <Field label="Email">
            <Input type="email" maxLength={255} value={c.email} onChange={(e) => setContact("email", e.target.value)} />
          </Field>
        </div>
        <BilingualField label="Opening hours" max={200} en={c.hours_en} am={c.hours_am} onEn={(v) => setContact("hours_en", v)} onAm={(v) => setContact("hours_am", v)} />
        <Field label="Map search" hint="What to search on Google Maps, e.g. a landmark near the atelier.">
          <Input maxLength={200} value={c.map_query} onChange={(e) => setContact("map_query", e.target.value)} />
        </Field>
      </section>

      <section className="space-y-4">
        <h3 className="font-display text-2xl">Social links</h3>
        <p className="text-sm text-muted-foreground">Full links. Leave one empty to hide its icon.</p>
        <div className="grid gap-3 sm:grid-cols-2">
          {(["instagram", "tiktok", "telegram", "facebook"] as const).map((k) => (
            <Field key={k} label={k[0]!.toUpperCase() + k.slice(1)}>
              <Input type="url" maxLength={300} placeholder="https://" value={s.social[k]} onChange={(e) => setSocial(k, e.target.value)} />
            </Field>
          ))}
        </div>
      </section>

      <section className="space-y-4">
        <h3 className="font-display text-2xl">Booking</h3>
        <Field label="Appointment times" hint="24-hour times, separated by commas.">
          <Input value={slotsText} onChange={(e) => setSlotsText(e.target.value)} />
        </Field>
        <Field label="Closed on">
          <div className="flex flex-wrap gap-1.5">
            {DAYS.map((d, i) => {
              const closed = s.booking.closed_weekdays.includes(i);
              return (
                <button
                  key={d}
                  type="button"
                  aria-pressed={closed}
                  onClick={() =>
                    setS({ ...s, booking: { ...s.booking, closed_weekdays: closed ? s.booking.closed_weekdays.filter((x) => x !== i) : [...s.booking.closed_weekdays, i].sort() } })
                  }
                  className={cn("min-h-9 min-w-12 border px-3 text-xs", closed ? "border-charcoal bg-charcoal text-on-charcoal" : "border-border hover:border-gold")}
                >
                  {d}
                </button>
              );
            })}
          </div>
        </Field>
        <Field label="Book up to (days ahead)">
          <Input
            type="number"
            min={1}
            max={365}
            className="w-32"
            value={s.booking.max_days_ahead}
            onChange={(e) => setS({ ...s, booking: { ...s.booking, max_days_ahead: Math.min(365, Math.max(1, Number(e.target.value) || 1)) } })}
          />
        </Field>
      </section>

      <div className="sticky bottom-0 flex justify-end border-t border-border bg-background/95 py-4 backdrop-blur">
        <Button variant="luxe" onClick={save} disabled={saving} className="h-11 px-8">
          {saving && <Loader2 className="size-4 animate-spin" />} Save site details
        </Button>
      </div>
    </div>
  );
}
