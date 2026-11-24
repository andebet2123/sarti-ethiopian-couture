import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Gift, Mail, Phone } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { bookingReference, formatSlot, todayInAddis } from "@/lib/booking";
import { formatDate } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";

const STATUSES = ["pending", "confirmed", "completed", "cancelled"] as const;
type Status = (typeof STATUSES)[number];
const statusTone: Record<string, string> = {
  pending: "bg-rose-soft text-foreground",
  confirmed: "bg-gold/25 text-foreground",
  completed: "bg-muted text-muted-foreground",
  cancelled: "bg-muted text-muted-foreground line-through",
};

export function AppointmentsPanel() {
  const qc = useQueryClient();
  const [filter, setFilter] = useState<"upcoming" | "all" | Status>("upcoming");
  const services = useQuery({
    queryKey: ["admin", "services"],
    queryFn: async () => {
      const { data, error } = await supabase.from("services").select("id, name_en").order("sort_order");
      if (error) throw error;
      return data;
    },
  });
  const q = useQuery({
    queryKey: ["admin", "appointments"],
    queryFn: async () => {
      const { data, error } = await supabase.from("appointments").select("*").order("appointment_date", { ascending: true }).order("appointment_time");
      if (error) throw error;
      return data;
    },
  });
  const update = useMutation({
    mutationFn: async (v: { id: string; status?: Status; admin_notes?: string }) => {
      const { id, ...patch } = v;
      const { error } = await supabase.from("appointments").update(patch).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Appointment updated");
      void qc.invalidateQueries({ queryKey: ["admin", "appointments"] });
      void qc.invalidateQueries({ queryKey: ["booked-slots"] });
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Update failed"),
  });

  if (q.isPending) return <div className="h-48 skeleton-silk" />;
  if (q.isError) return <PanelError onRetry={() => q.refetch()} />;

  const today = todayInAddis();
  const rows = q.data.filter((a) => (filter === "upcoming" ? a.appointment_date >= today && a.status !== "cancelled" : filter === "all" ? true : a.status === filter));
  const serviceName = (id: string | null) => services.data?.find((s) => s.id === id)?.name_en ?? "General consultation";
  const pending = q.data.filter((a) => a.status === "pending").length;

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">
          {pending} waiting for confirmation · {q.data.length} total
        </p>
        <div className="flex flex-wrap gap-1.5">
          {(["upcoming", "all", ...STATUSES] as const).map((f) => (
            <button key={f} type="button" onClick={() => setFilter(f)} className={cn("min-h-9 border px-3 text-xs capitalize", filter === f ? "border-charcoal bg-charcoal text-on-charcoal" : "border-border hover:border-gold")}>
              {f}
            </button>
          ))}
        </div>
      </div>
      {rows.length === 0 ? (
        <p className="mt-6 border border-dashed border-border p-10 text-center text-muted-foreground">No appointments here yet.</p>
      ) : (
        <ul className="mt-6 space-y-3">
          {rows.map((a) => (
            <li key={a.id} className="border border-border bg-card p-5">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="min-w-0">
                  <p className="flex items-center gap-2 text-xs uppercase tracking-[0.12em] text-muted-foreground">
                    {bookingReference(a.id)} {a.booking_type === "birthday" && <Gift className="size-3.5 text-gold-deep" aria-label="Birthday surprise" />} · {a.language === "am" ? "Amharic" : "English"}
                  </p>
                  <p className="mt-1 font-display text-2xl">{a.full_name}</p>
                  <p className="text-sm">
                    {formatDate(a.appointment_date, "en", { weekday: "short", day: "numeric", month: "short", year: "numeric" })} · {formatSlot(a.appointment_time, "en")} · {serviceName(a.service_id)}
                  </p>
                  <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
                    <a href={`tel:${a.phone.replace(/\s/g, "")}`} className="inline-flex items-center gap-1 hover:text-foreground">
                      <Phone className="size-3.5" /> {a.phone}
                    </a>
                    <a href={`mailto:${a.email}`} className="inline-flex items-center gap-1 hover:text-foreground">
                      <Mail className="size-3.5" /> {a.email}
                    </a>
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <span className={cn("px-2 py-1 text-xs capitalize", statusTone[a.status])}>{a.status}</span>
                  <Select value={a.status} onValueChange={(v) => update.mutate({ id: a.id, status: v as Status })}>
                    <SelectTrigger className="h-9 w-36" aria-label="Change status">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {STATUSES.map((s) => (
                        <SelectItem key={s} value={s} className="capitalize">
                          {s}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              {a.booking_type === "birthday" && (
                <p className="mt-3 border-l-2 border-rose pl-3 text-sm">
                  For <strong>{a.recipient_name || "—"}</strong>
                  {a.celebration_date && <> · birthday {formatDate(a.celebration_date, "en", { day: "numeric", month: "short", year: "numeric", weekday: undefined })}</>}
                  {a.budget && <> · budget {a.budget}</>}
                  {a.keep_surprise && <> · keep it a surprise</>}
                </p>
              )}
              {(a.measurements || a.notes) && (
                <div className="mt-3 grid gap-2 text-sm text-foreground/80 md:grid-cols-2">
                  {a.measurements && (
                    <p className="whitespace-pre-line">
                      <span className="text-xs uppercase tracking-[0.1em] text-muted-foreground">Measurements</span>
                      <br />
                      {a.measurements}
                    </p>
                  )}
                  {a.notes && (
                    <p className="whitespace-pre-line">
                      <span className="text-xs uppercase tracking-[0.1em] text-muted-foreground">Notes</span>
                      <br />
                      {a.notes}
                    </p>
                  )}
                </div>
              )}
              <AdminNotes id={a.id} initial={a.admin_notes} onSave={(v) => update.mutate({ id: a.id, admin_notes: v })} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function AdminNotes({ id, initial, onSave }: { id: string; initial: string; onSave: (v: string) => void }) {
  const [v, setV] = useState(initial);
  return (
    <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-end">
      <Textarea aria-label="Private notes" id={`notes-${id}`} rows={1} maxLength={2000} placeholder="Private notes for the team" className="min-h-10 flex-1" value={v} onChange={(e) => setV(e.target.value)} />
      {v !== initial && (
        <Button size="sm" variant="luxe" onClick={() => onSave(v)}>
          Save note
        </Button>
      )}
    </div>
  );
}

export function PanelError({ onRetry }: { onRetry: () => void }) {
  return (
    <div role="alert" className="border border-destructive/40 p-8 text-center">
      <p>This section didn't load.</p>
      <Button variant="outline" size="sm" className="mt-4" onClick={onRetry}>
        Try again
      </Button>
    </div>
  );
}
