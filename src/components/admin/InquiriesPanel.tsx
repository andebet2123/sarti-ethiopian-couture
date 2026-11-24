import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Archive, Mail, MailOpen, Phone } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { PanelError } from "./AppointmentsPanel";

export function InquiriesPanel() {
  const qc = useQueryClient();
  const q = useQuery({
    queryKey: ["admin", "inquiries"],
    queryFn: async () => {
      const { data, error } = await supabase.from("inquiries").select("*").neq("status", "archived").order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });
  const setStatus = useMutation({
    mutationFn: async (v: { id: string; status: "new" | "read" | "archived" }) => {
      const { error } = await supabase.from("inquiries").update({ status: v.status }).eq("id", v.id);
      if (error) throw error;
    },
    onSuccess: () => void qc.invalidateQueries({ queryKey: ["admin", "inquiries"] }),
    onError: (e) => toast.error(e instanceof Error ? e.message : "Update failed"),
  });

  if (q.isPending) return <div className="h-48 skeleton-silk" />;
  if (q.isError) return <PanelError onRetry={() => q.refetch()} />;
  if (q.data.length === 0) return <p className="border border-dashed border-border p-10 text-center text-muted-foreground">No messages yet.</p>;

  return (
    <ul className="space-y-3">
      {q.data.map((m) => (
        <li key={m.id} className={cn("border bg-card p-5", m.status === "new" ? "border-gold" : "border-border")}>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-xs text-muted-foreground">{new Date(m.created_at).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" })}</p>
              <p className="mt-1 font-display text-xl">
                {m.full_name} {m.status === "new" && <span className="ml-2 align-middle text-[0.65rem] uppercase tracking-[0.14em] text-gold-deep">New</span>}
              </p>
              {m.subject && <p className="text-sm font-medium">{m.subject}</p>}
            </div>
            <div className="flex gap-2">
              <Button size="sm" variant="outline" onClick={() => setStatus.mutate({ id: m.id, status: m.status === "new" ? "read" : "new" })}>
                {m.status === "new" ? <MailOpen className="size-4" /> : <Mail className="size-4" />}
                {m.status === "new" ? "Mark read" : "Mark unread"}
              </Button>
              <Button size="sm" variant="ghost" onClick={() => setStatus.mutate({ id: m.id, status: "archived" })}>
                <Archive className="size-4" /> Archive
              </Button>
            </div>
          </div>
          <p className="mt-3 whitespace-pre-line text-sm leading-relaxed">{m.message}</p>
          <p className="mt-3 flex flex-wrap gap-x-4 text-sm text-muted-foreground">
            <a href={`mailto:${m.email}`} className="inline-flex items-center gap-1 hover:text-foreground">
              <Mail className="size-3.5" /> {m.email}
            </a>
            {m.phone && (
              <a href={`tel:${m.phone.replace(/\s/g, "")}`} className="inline-flex items-center gap-1 hover:text-foreground">
                <Phone className="size-3.5" /> {m.phone}
              </a>
            )}
          </p>
        </li>
      ))}
    </ul>
  );
}
