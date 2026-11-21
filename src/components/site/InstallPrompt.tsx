import { useLocation } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Share, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useInstall } from "@/hooks/use-install";
import { useT } from "@/lib/i18n";

const DISMISS_KEY = "sf_install_dismissed_at";
const DISMISS_DAYS = 14;

/** Soft install card shown once the visitor has spent a little time on the site. */
export function InstallPrompt() {
  const { t } = useT();
  const { canPrompt, isIOS, isStandalone, promptInstall } = useInstall();
  const pathname = useLocation({ select: (l) => l.pathname });
  const [ready, setReady] = useState(false);
  const [hidden, setHidden] = useState(true);

  useEffect(() => {
    let dismissedRecently = false;
    try {
      const at = Number(localStorage.getItem(DISMISS_KEY) ?? 0);
      dismissedRecently = Date.now() - at < DISMISS_DAYS * 86_400_000;
    } catch {
      /* ignore */
    }
    if (dismissedRecently) return;
    const id = window.setTimeout(() => {
      setReady(true);
      setHidden(false);
    }, 9000);
    return () => window.clearTimeout(id);
  }, []);

  const eligible = ready && !hidden && !isStandalone && (canPrompt || isIOS);
  if (!eligible || pathname.startsWith("/admin") || pathname.startsWith("/booking") || pathname.startsWith("/birthday")) return null;

  function dismiss() {
    setHidden(true);
    try {
      localStorage.setItem(DISMISS_KEY, String(Date.now()));
    } catch {
      /* ignore */
    }
  }

  return (
    <div className="fixed inset-x-3 bottom-[5.5rem] z-50 animate-fade-up md:inset-x-auto md:bottom-6 md:right-6 md:w-96">
      <div className="relative border border-gold/50 bg-card p-5 shadow-[var(--shadow-soft)]">
        <button onClick={dismiss} aria-label={t("install.later")} className="absolute right-3 top-3 p-1 text-muted-foreground hover:text-foreground">
          <X className="size-4" />
        </button>
        <div className="flex gap-4">
          <img src="/icons/icon-192.png" alt="" className="size-12 shrink-0" />
          <div className="min-w-0 pr-4">
            <p className="font-display text-xl leading-tight">{isIOS && !canPrompt ? t("install.iosTitle") : t("install.title")}</p>
            <p className="mt-1 text-sm text-muted-foreground">
              {isIOS && !canPrompt ? (
                <>
                  <Share className="mr-1 inline size-3.5 align-[-2px]" aria-hidden />
                  {t("install.iosBody")}
                </>
              ) : (
                t("install.body")
              )}
            </p>
          </div>
        </div>
        {canPrompt && (
          <div className="mt-4 flex justify-end gap-2">
            <Button variant="ghost" size="sm" onClick={dismiss}>
              {t("install.later")}
            </Button>
            <Button
              variant="luxe"
              size="sm"
              onClick={async () => {
                const outcome = await promptInstall();
                if (outcome !== "accepted") dismiss();
                else setHidden(true);
              }}
            >
              {t("install.cta")}
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
