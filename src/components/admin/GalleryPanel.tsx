import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { ImagePlus, Loader2, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Field } from "./fields";
import { uploadImage } from "./upload";
import { PanelError } from "./AppointmentsPanel";

const CATS = ["bridal", "cultural", "evening", "menswear", "celebration", "atelier", "runway"] as const;

export function GalleryPanel() {
  const qc = useQueryClient();
  const [cat, setCat] = useState<(typeof CATS)[number]>("bridal");
  const [capEn, setCapEn] = useState("");
  const [capAm, setCapAm] = useState("");
  const [uploading, setUploading] = useState(false);
  const q = useQuery({
    queryKey: ["admin", "gallery"],
    queryFn: async () => {
      const { data, error } = await supabase.from("gallery_images").select("*").order("sort_order");
      if (error) throw error;
      return data;
    },
  });
  const refresh = () => {
    void qc.invalidateQueries({ queryKey: ["admin", "gallery"] });
    void qc.invalidateQueries({ queryKey: ["gallery"] });
  };
  const patch = useMutation({
    mutationFn: async (v: { id: string } & Partial<Tables<"gallery_images">>) => {
      const { id, ...rest } = v;
      const { error } = await supabase.from("gallery_images").update(rest).eq("id", id);
      if (error) throw error;
    },
    onSuccess: refresh,
    onError: (e) => toast.error(e instanceof Error ? e.message : "Update failed"),
  });
  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("gallery_images").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Photo removed");
      refresh();
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Delete failed"),
  });

  async function add(file: File | undefined) {
    if (!file) return;
    setUploading(true);
    try {
      const url = await uploadImage(file, "gallery");
      const { error } = await supabase.from("gallery_images").insert({ image_url: url, category: cat, caption_en: capEn, caption_am: capAm, sort_order: (q.data?.length ?? 0) + 1 });
      if (error) throw new Error(error.message);
      toast.success("Photo added to the portfolio");
      setCapEn("");
      setCapAm("");
      refresh();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Upload failed");
    }
    setUploading(false);
  }

  if (q.isPending) return <div className="h-48 skeleton-silk" />;
  if (q.isError) return <PanelError onRetry={() => q.refetch()} />;

  return (
    <div>
      <div className="grid gap-3 border border-border bg-card p-5 md:grid-cols-[10rem_1fr_1fr_auto] md:items-end">
        <Field label="Category">
          <Select value={cat} onValueChange={(v) => setCat(v as (typeof CATS)[number])}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {CATS.map((c) => (
                <SelectItem key={c} value={c} className="capitalize">
                  {c}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        <Field label="Caption · English">
          <Input value={capEn} maxLength={200} onChange={(e) => setCapEn(e.target.value)} />
        </Field>
        <Field label="Caption · አማርኛ">
          <Input lang="am" value={capAm} maxLength={200} onChange={(e) => setCapAm(e.target.value)} />
        </Field>
        <label className="inline-flex h-10 cursor-pointer items-center justify-center gap-2 bg-charcoal px-4 text-xs uppercase tracking-[0.12em] text-on-charcoal hover:bg-charcoal-soft">
          {uploading ? <Loader2 className="size-4 animate-spin" /> : <ImagePlus className="size-4" />} Add photo
          <input type="file" accept="image/*" className="sr-only" disabled={uploading} onChange={(e) => add(e.target.files?.[0])} />
        </label>
      </div>
      <ul className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {q.data.map((g) => (
          <li key={g.id} className="border border-border bg-card">
            <img src={g.image_url} alt={g.caption_en} className="aspect-square w-full object-cover" />
            <div className="space-y-2 p-2.5">
              <p className="truncate text-xs capitalize text-muted-foreground">
                {g.category} · {g.caption_en || "No caption"}
              </p>
              <div className="flex items-center justify-between">
                <label className="flex items-center gap-1.5 text-xs">
                  <Switch checked={g.is_published} onCheckedChange={(v) => patch.mutate({ id: g.id, is_published: v })} /> Live
                </label>
                <Button size="icon" variant="ghost" className="size-8" aria-label="Delete photo" onClick={() => remove.mutate(g.id)}>
                  <Trash2 className="size-4" />
                </Button>
              </div>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
