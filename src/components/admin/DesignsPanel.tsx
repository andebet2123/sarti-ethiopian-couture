import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { ImagePlus, Loader2, Pencil, Plus, Star, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { BilingualField, Field } from "./fields";
import { slugify, uploadImage } from "./upload";
import { PanelError } from "./AppointmentsPanel";

type DesignRow = Tables<"designs">;
type Draft = Omit<DesignRow, "id" | "created_at" | "updated_at"> & { id?: string };

const blank: Draft = {
  slug: "",
  category_id: null,
  title_en: "",
  title_am: "",
  summary_en: "",
  summary_am: "",
  description_en: "",
  description_am: "",
  fabric_en: "",
  fabric_am: "",
  craftsmanship_en: "",
  craftsmanship_am: "",
  image_url: "",
  price_from: null,
  lead_time_weeks: null,
  is_featured: false,
  is_published: true,
  sort_order: 0,
};

export function DesignsPanel() {
  const qc = useQueryClient();
  const [draft, setDraft] = useState<Draft | null>(null);
  const [toDelete, setToDelete] = useState<DesignRow | null>(null);
  const designs = useQuery({
    queryKey: ["admin", "designs"],
    queryFn: async () => {
      const { data, error } = await supabase.from("designs").select("*").order("sort_order").order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });
  const categories = useQuery({
    queryKey: ["admin", "categories"],
    queryFn: async () => {
      const { data, error } = await supabase.from("categories").select("id, name_en").order("sort_order");
      if (error) throw error;
      return data;
    },
  });

  const refresh = () => {
    void qc.invalidateQueries({ queryKey: ["admin", "designs"] });
    void qc.invalidateQueries({ queryKey: ["designs"] });
    void qc.invalidateQueries({ queryKey: ["design"] });
  };
  const patch = useMutation({
    mutationFn: async (v: { id: string } & Partial<DesignRow>) => {
      const { id, ...rest } = v;
      const { error } = await supabase.from("designs").update(rest).eq("id", id);
      if (error) throw error;
    },
    onSuccess: refresh,
    onError: (e) => toast.error(e instanceof Error ? e.message : "Update failed"),
  });
  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("designs").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Design deleted");
      refresh();
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Delete failed"),
  });

  if (designs.isPending) return <div className="h-48 skeleton-silk" />;
  if (designs.isError) return <PanelError onRetry={() => designs.refetch()} />;

  return (
    <div>
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">{designs.data.length} designs</p>
        <Button variant="luxe" onClick={() => setDraft({ ...blank, sort_order: designs.data.length + 1 })}>
          <Plus className="size-4" /> New design
        </Button>
      </div>
      <ul className="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {designs.data.map((d) => (
          <li key={d.id} className="flex gap-4 border border-border bg-card p-3">
            <div className="h-28 w-21 shrink-0 bg-muted">{d.image_url && <img src={d.image_url} alt="" className="size-full object-cover" />}</div>
            <div className="flex min-w-0 flex-1 flex-col">
              <p className="truncate font-display text-lg">{d.title_en}</p>
              <p className="truncate text-xs text-muted-foreground">{categories.data?.find((c) => c.id === d.category_id)?.name_en ?? "No category"}</p>
              <div className="mt-auto flex flex-wrap items-center gap-3 pt-2">
                <label className="flex items-center gap-1.5 text-xs">
                  <Switch checked={d.is_published} onCheckedChange={(v) => patch.mutate({ id: d.id, is_published: v })} aria-label="Published" /> Live
                </label>
                <button type="button" onClick={() => patch.mutate({ id: d.id, is_featured: !d.is_featured })} className={d.is_featured ? "text-gold-deep" : "text-muted-foreground"} aria-label={d.is_featured ? "Remove from featured" : "Feature on home page"} aria-pressed={d.is_featured}>
                  <Star className={d.is_featured ? "size-4 fill-current" : "size-4"} />
                </button>
                <button type="button" onClick={() => setDraft(d)} className="text-muted-foreground hover:text-foreground" aria-label={`Edit ${d.title_en}`}>
                  <Pencil className="size-4" />
                </button>
                <button type="button" onClick={() => setToDelete(d)} className="text-muted-foreground hover:text-destructive" aria-label={`Delete ${d.title_en}`}>
                  <Trash2 className="size-4" />
                </button>
              </div>
            </div>
          </li>
        ))}
      </ul>

      {draft && <DesignEditor draft={draft} categories={categories.data ?? []} onClose={() => setDraft(null)} onSaved={refresh} />}

      <AlertDialog open={!!toDelete} onOpenChange={(o) => !o && setToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete “{toDelete?.title_en}”?</AlertDialogTitle>
            <AlertDialogDescription>It will disappear from the collections straight away. To hide it for now instead, switch off “Live”.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep it</AlertDialogCancel>
            <AlertDialogAction onClick={() => toDelete && remove.mutate(toDelete.id)}>Delete</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function DesignEditor({ draft, categories, onClose, onSaved }: { draft: Draft; categories: { id: string; name_en: string }[]; onClose: () => void; onSaved: () => void }) {
  const [d, setD] = useState<Draft>(draft);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setD((p) => ({ ...p, [k]: v }));

  async function onFile(file: File | undefined) {
    if (!file) return;
    setUploading(true);
    try {
      set("image_url", await uploadImage(file, "designs"));
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Upload failed");
    }
    setUploading(false);
  }

  async function save() {
    const slug = d.slug || slugify(d.title_en);
    if (!d.title_en.trim()) { toast.error("Add an English title."); return; }
    if (!/^[a-z0-9-]{2,80}$/.test(slug)) { toast.error("The web address may only use lowercase letters, numbers and dashes."); return; }
    setSaving(true);
    const { id, ...row } = { ...d, slug };
    const { error } = id ? await supabase.from("designs").update(row).eq("id", id) : await supabase.from("designs").insert(row);
    setSaving(false);
    if (error) { toast.error(error.code === "23505" ? "Another design already uses that web address." : error.message); return; }
    toast.success(id ? "Design saved" : "Design added");
    onSaved();
    onClose();
  }

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle className="font-display text-2xl font-normal">{d.id ? "Edit design" : "New design"}</DialogTitle>
        </DialogHeader>
        <div className="space-y-5">
          <div className="flex gap-4">
            <div className="h-36 w-27 shrink-0 bg-muted">{d.image_url && <img src={d.image_url} alt="" className="size-full object-cover" />}</div>
            <div className="flex flex-col justify-center gap-2">
              <label className="inline-flex cursor-pointer items-center gap-2 border border-border px-4 py-2 text-sm hover:border-gold">
                {uploading ? <Loader2 className="size-4 animate-spin" /> : <ImagePlus className="size-4" />}
                {d.image_url ? "Replace photo" : "Upload photo"}
                <input type="file" accept="image/*" className="sr-only" onChange={(e) => onFile(e.target.files?.[0])} />
              </label>
              <p className="text-xs text-muted-foreground">Portrait photos (3:4) look best. Max 8 MB.</p>
            </div>
          </div>
          <BilingualField label="Title" max={120} en={d.title_en} am={d.title_am} onEn={(v) => set("title_en", v)} onAm={(v) => set("title_am", v)} />
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Web address" hint={`/collections/${d.slug || slugify(d.title_en) || "…"}`}>
              <Input value={d.slug} maxLength={80} placeholder={slugify(d.title_en)} onChange={(e) => set("slug", slugify(e.target.value))} />
            </Field>
            <Field label="Category">
              <Select value={d.category_id ?? "none"} onValueChange={(v) => set("category_id", v === "none" ? null : v)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">No category</SelectItem>
                  {categories.map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.name_en}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
          </div>
          <BilingualField label="Short summary" max={300} en={d.summary_en} am={d.summary_am} onEn={(v) => set("summary_en", v)} onAm={(v) => set("summary_am", v)} />
          <BilingualField multiline label="Description" max={3000} en={d.description_en} am={d.description_am} onEn={(v) => set("description_en", v)} onAm={(v) => set("description_am", v)} />
          <BilingualField multiline label="Fabric & materials" max={600} en={d.fabric_en} am={d.fabric_am} onEn={(v) => set("fabric_en", v)} onAm={(v) => set("fabric_am", v)} />
          <BilingualField multiline label="Craftsmanship" max={1200} en={d.craftsmanship_en} am={d.craftsmanship_am} onEn={(v) => set("craftsmanship_en", v)} onAm={(v) => set("craftsmanship_am", v)} />
          <div className="grid gap-3 sm:grid-cols-3">
            <Field label="Price from (ETB)">
              <Input type="number" min={0} inputMode="numeric" value={d.price_from ?? ""} onChange={(e) => set("price_from", e.target.value === "" ? null : Number(e.target.value))} />
            </Field>
            <Field label="Lead time (weeks)">
              <Input type="number" min={0} max={104} inputMode="numeric" value={d.lead_time_weeks ?? ""} onChange={(e) => set("lead_time_weeks", e.target.value === "" ? null : Number(e.target.value))} />
            </Field>
            <Field label="Order">
              <Input type="number" inputMode="numeric" value={d.sort_order} onChange={(e) => set("sort_order", Number(e.target.value) || 0)} />
            </Field>
          </div>
          <div className="flex flex-wrap gap-6">
            <label className="flex items-center gap-2 text-sm">
              <Switch checked={d.is_published} onCheckedChange={(v) => set("is_published", v)} /> Live on the site
            </label>
            <label className="flex items-center gap-2 text-sm">
              <Switch checked={d.is_featured} onCheckedChange={(v) => set("is_featured", v)} /> Featured on home page
            </label>
          </div>
          <div className="flex justify-end gap-2 border-t border-border pt-4">
            <Button variant="ghost" onClick={onClose}>
              Cancel
            </Button>
            <Button variant="luxe" onClick={save} disabled={saving || uploading}>
              {saving && <Loader2 className="size-4 animate-spin" />} Save design
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
