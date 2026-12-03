import { useRouter } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { persistLang, type Lang } from "@/lib/lang";
import { setActiveLang, translate, useLang } from "@/lib/i18n";
import { LANG_STORAGE_KEY, langFromCookieString, parseLang } from "@/lib/lang";
import { cn } from "@/lib/utils";

export function LanguageToggle({ className, tone = "dark" }: { className?: string; tone?: "dark" | "light" }) {
  const lang = useLang();
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  // If the cookie was cleared but the browser still remembers Amharic, restore it.
  useEffect(() => {
    let saved: string | null = null;
    try { saved = localStorage.getItem(LANG_STORAGE_KEY); } catch { /* ignore */ }
    if (saved && parseLang(saved) !== langFromCookieString(document.cookie)) {
      const l = parseLang(saved);
      persistLang(l);
      setActiveLang(l);
      void router.invalidate();
    }
  }, [router]);

  async function choose(next: Lang) {
    if (next === lang || busy) return;
    setBusy(true);
    persistLang(next);
    setActiveLang(next);
    try {
      await router.invalidate();
    } finally {
      setBusy(false);
    }
    toast(translate(next, "lang.switched"));
  }

  const base = "min-w-10 px-2.5 py-1.5 text-xs transition-colors";
  return (
    <div
      role="group"
      aria-label={translate(lang, "lang.label")}
      className={cn("inline-flex items-center border", tone === "light" ? "border-on-charcoal/30" : "border-border", className)}
    >
      <button
        type="button"
        onClick={() => choose("en")}
        aria-pressed={lang === "en"}
        className={cn(base, "tracking-[0.14em]", lang === "en" ? "bg-charcoal text-on-charcoal" : tone === "light" ? "text-on-charcoal" : "text-foreground hover:bg-muted")}
      >
        EN
      </button>
      <button
        type="button"
        onClick={() => choose("am")}
        aria-pressed={lang === "am"}
        lang="am"
        className={cn(base, lang === "am" ? "bg-charcoal text-on-charcoal" : tone === "light" ? "text-on-charcoal" : "text-foreground hover:bg-muted")}
      >
        አማ
      </button>
    </div>
  );
}
