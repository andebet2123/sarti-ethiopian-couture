import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Loader2, Plus } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { BilingualField, Field } from "./fields";
import { PanelError } from "./AppointmentsPanel";

type ServiceRow = Tables<"services">;
type TestimonialRow = Tables<"testimonials">;

export function ContentPanel() {
  return (
    <div className="space-y-14">
      <ServicesEditor />
      <TestimonialsEditor />
    </div>
  );
}

function ServicesEditor() {
  const qc = useQueryClient();
  const q = useQuery({
    queryKey: ["admin", "services-full"],
    queryFn: async () => {
      const { data, error } = await supabase.from("services").select("*").order("sort_order");
      if (error) throw error;
      return data;
    },
  });
  if (q.isPending) return <div className="h-40 skeleton-silk" />;
  if (q.isError) return <PanelError onRetry={() => q.refetch()} />;
  const refresh = () => {
    void qc.invalidateQueries({ queryKey: ["admin", "services-full"] });
    void qc.invalidateQueries({ queryKey: ["admin", "services"] });
    void qc.invalidateQueries({ queryKey: ["services"] });
  };
  return (
    <section>
      <h3 className="font-display text-2xl">Services & birthday packages</h3>
      <div className="mt-4 space-y-3">
        {q.data.map((s) => (
          <ServiceRowEditor key={s.id} row={s} onSaved={refresh} />
        ))}
      </div>
    </section>
  );
}

function ServiceRowEditor({ row, onSaved }: { row: ServiceRow; onSaved: () => void }) {
  const [r, setR] = useState(row);
  const [open, setOpen] = useState(false);
  const save = useMutation({
    mutationFn: async () => {
      const { id, created_at, ...rest } = r;
      const { error } = await supabase.from("services").update(rest).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Saved");
      onSaved();
      setOpen(false);
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Save failed"),
  });
  return (
    <div className="border border-border bg-card p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-[0.65rem] uppercase tracking-[0.14em] text-gold-deep">{row.kind === "birthday_package" ? "Birthday package" : "Service"}</p>
          <p className="font-display text-xl">{row.name_en}</p>
        </div>
        <div className="flex items-center gap-3">
          <label className="flex items-center gap-1.5 text-xs">
            <Switch
              checked={r.is_active}
              onCheckedChange={async (v) => {
                setR({ ...r, is_active: v });
                const { error } = await supabase.from("services").update({ is_active: v }).eq("id", row.id);
                if (error) toast.error(error.message);
                else onSaved();
              }}
            />
            Bookable
          </label>
          <Button size="sm" variant="outline" onClick={() => setOpen(!open)}>
            {open ? "Close" : "Edit"}
          </Button>
        </div>
      </div>
      {open && (
        <div className="mt-4 space-y-4 border-t border-border pt-4">
          <BilingualField label="Name" max={100} en={r.name_en} am={r.name_am} onEn={(v) => setR({ ...r, name_en: v })} onAm={(v) => setR({ ...r, name_am: v })} />
          <BilingualField multiline label="Description" max={1200} en={r.description_en} am={r.description_am} onEn={(v) => setR({ ...r, description_en: v })} onAm={(v) => setR({ ...r, description_am: v })} />
          <div className="grid gap-3 sm:grid-cols-3">
            <Field label="Price from (ETB)">
              <Input type="number" min={0} value={r.price_from ?? ""} onChange={(e) => setR({ ...r, price_from: e.target.value === "" ? null : Number(e.target.value) })} />
            </Field>
            <Field label="Consultation (minutes)">
              <Input type="number" min={15} max={480} value={r.duration_minutes} onChange={(e) => setR({ ...r, duration_minutes: Number(e.target.value) || 60 })} />
            </Field>
            <Field label="Order">
              <Input type="number" value={r.sort_order} onChange={(e) => setR({ ...r, sort_order: Number(e.target.value) || 0 })} />
            </Field>
          </div>
          <div className="flex justify-end">
            <Button variant="luxe" size="sm" onClick={() => save.mutate()} disabled={save.isPending}>
              {save.isPending && <Loader2 className="size-4 animate-spin" />} Save
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

function TestimonialsEditor() {
  const qc = useQueryClient();
  const [adding, setAdding] = useState(false);
  const q = useQuery({
    queryKey: ["admin", "testimonials"],
    queryFn: async () => {
      const { data, error } = await supabase.from("testimonials").select("*").order("sort_order");
      if (error) throw error;
      return data;
    },
  });
  const refresh = () => {
    void qc.invalidateQueries({ queryKey: ["admin", "testimonials"] });
    void qc.invalidateQueries({ queryKey: ["testimonials"] });
  };
  if (q.isPending) return <div className="h-40 skeleton-silk" />;
  if (q.isError) return <PanelError onRetry={() => q.refetch()} />;
  return (
    <section>
      <div className="flex items-center justify-between">
        <h3 className="font-display text-2xl">Testimonials</h3>
        <Button size="sm" variant="outline" onClick={() => setAdding(true)}>
          <Plus className="size-4" /> Add
        </Button>
      </div>
      <div className="mt-4 space-y-3">
        {adding && (
          <TestimonialEditor
            row={{ client_name: "", context_en: "", context_am: "", quote_en: "", quote_am: "", rating: 5, is_published: true, sort_order: q.data.length + 1 }}
            onDone={() => {
              setAdding(false);
              refresh();
            }}
          />
        )}
        {q.data.map((tst) => (
          <TestimonialEditor key={tst.id} row={tst} onDone={refresh} />
        ))}
      </div>
    </section>
  );
}

type TDraft = Omit<TestimonialRow, "id" | "created_at"> & { id?: string; created_at?: string };

function TestimonialEditor({ row, onDone }: { row: TDraft; onDone: () => void }) {
  const [r, setR] = useState<TDraft>(row);
  const [open, setOpen] = useState(!row.id);
  async function save() {
    if (!r.client_name.trim() || !r.quote_en.trim()) { toast.error("Add the client's name and an English quote."); return; }
    const { id, created_at, ...rest } = r;
    const { error } = id ? await supabase.from("testimonials").update(rest).eq("id", id) : await supabase.from("testimonials").insert(rest);
    if (error) { toast.error(error.message); return; }
    toast.success("Saved");
    setOpen(false);
    onDone();
  }
  async function remove() {
    if (!r.id) { onDone(); return; }
    const { error } = await supabase.from("testimonials").delete().eq("id", r.id);
    if (error) { toast.error(error.message); return; }
    onDone();
  }
  return (
    <div className="border border-border bg-card p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="min-w-0 flex-1 truncate">
          <span className="font-display text-lg">{r.client_name || "New testimonial"}</span>
          <span className="ml-2 text-sm text-muted-foreground">{r.quote_en.slice(0, 60)}</span>
        </p>
        <div className="flex items-center gap-3">
          {r.id && (
            <label className="flex items-center gap-1.5 text-xs">
              <Switch
                checked={r.is_published}
                onCheckedChange={async (v) => {
                  setR({ ...r, is_published: v });
                  const { error } = await supabase.from("testimonials").update({ is_published: v }).eq("id", r.id!);
                  if (error) toast.error(error.message);
                  else onDone();
                }}
              />
              Live
            </label>
          )}
          <Button size="sm" variant="outline" onClick={() => setOpen(!open)}>
            {open ? "Close" : "Edit"}
          </Button>
        </div>
      </div>
      {open && (
        <div className="mt-4 space-y-4 border-t border-border pt-4">
          <div className="grid gap-3 sm:grid-cols-[1fr_8rem]">
            <Field label="Client name">
              <Input value={r.client_name} maxLength={100} onChange={(e) => setR({ ...r, client_name: e.target.value })} />
            </Field>
            <Field label="Rating (1–5)">
              <Input type="number" min={1} max={5} value={r.rating} onChange={(e) => setR({ ...r, rating: Math.min(5, Math.max(1, Number(e.target.value) || 5)) })} />
            </Field>
          </div>
          <BilingualField label="Occasion" max={120} en={r.context_en} am={r.context_am} onEn={(v) => setR({ ...r, context_en: v })} onAm={(v) => setR({ ...r, context_am: v })} />
          <BilingualField multiline label="Quote" max={800} en={r.quote_en} am={r.quote_am} onEn={(v) => setR({ ...r, quote_en: v })} onAm={(v) => setR({ ...r, quote_am: v })} />
          <div className="flex justify-between">
            <Button variant="ghost" size="sm" onClick={remove}>
              {r.id ? "Delete" : "Discard"}
            </Button>
            <Button variant="luxe" size="sm" onClick={save}>
              Save
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
