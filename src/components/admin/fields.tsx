import type { ReactNode } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

export function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) {
  return (
    <div>
      <Label className="text-xs uppercase tracking-[0.1em] text-muted-foreground">{label}</Label>
      <div className="mt-1.5">{children}</div>
      {hint && <p className="mt-1 text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}

/** English + Amharic pair, side by side on wide screens. */
export function BilingualField({
  label,
  en,
  am,
  onEn,
  onAm,
  multiline = false,
  max,
}: {
  label: string;
  en: string;
  am: string;
  onEn: (v: string) => void;
  onAm: (v: string) => void;
  multiline?: boolean;
  max: number;
}) {
  const C = multiline ? Textarea : Input;
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <Field label={`${label} · English`}>
        <C value={en} maxLength={max} onChange={(e) => onEn(e.target.value)} {...(multiline ? { rows: 3 } : {})} />
      </Field>
      <Field label={`${label} · አማርኛ`}>
        <C lang="am" value={am} maxLength={max} onChange={(e) => onAm(e.target.value)} {...(multiline ? { rows: 3 } : {})} />
      </Field>
    </div>
  );
}
