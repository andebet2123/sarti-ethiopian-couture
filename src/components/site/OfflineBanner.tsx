import { useEffect, useRef } from "react";
import { WifiOff } from "lucide-react";
import { toast } from "sonner";
import { useOnline } from "@/hooks/use-online";
import { useT } from "@/lib/i18n";

export function OfflineBanner() {
  const online = useOnline();
  const { t } = useT();
  const wasOffline = useRef(false);

  useEffect(() => {
    if (!online) wasOffline.current = true;
    else if (wasOffline.current) {
      wasOffline.current = false;
      toast.success(t("state.backOnline"));
    }
  }, [online, t]);

  if (online) return null;
  return (
    <div role="status" className="flex items-center justify-center gap-2 bg-charcoal px-4 py-2 text-xs tracking-[0.04em] text-on-charcoal">
      <WifiOff className="size-3.5 text-gold" aria-hidden />
      {t("state.offline")}
    </div>
  );
}
