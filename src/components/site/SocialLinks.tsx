import { Facebook, Instagram, Send } from "lucide-react";
import type { SocialSettings } from "@/lib/settings";
import { cn } from "@/lib/utils";

function TikTok({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden>
      <path d="M16.6 5.82A4.28 4.28 0 0 1 15.54 3h-3.09v12.4a2.59 2.59 0 0 1-2.59 2.5 2.6 2.6 0 0 1-2.6-2.6 2.6 2.6 0 0 1 3.37-2.48V9.66a5.73 5.73 0 0 0-.77-.05A5.68 5.68 0 0 0 4.18 15.3 5.68 5.68 0 0 0 9.86 21a5.68 5.68 0 0 0 5.68-5.68V9.01a7.35 7.35 0 0 0 4.28 1.37V7.3a4.28 4.28 0 0 1-3.22-1.48Z" />
    </svg>
  );
}

export function SocialLinks({ social, tone = "dark", className }: { social: SocialSettings; tone?: "dark" | "light"; className?: string }) {
  const items = [
    { href: social.instagram, label: "Instagram", Icon: Instagram },
    { href: social.tiktok, label: "TikTok", Icon: TikTok },
    { href: social.telegram, label: "Telegram", Icon: Send },
    { href: social.facebook, label: "Facebook", Icon: Facebook },
  ].filter((i) => i.href);
  return (
    <div className={cn("flex gap-2", className)}>
      {items.map(({ href, label, Icon }) => (
        <a
          key={label}
          href={href}
          target="_blank"
          rel="noreferrer"
          aria-label={label}
          className={cn(
            "flex size-10 items-center justify-center border transition-colors",
            tone === "light" ? "border-on-charcoal/20 text-on-charcoal hover:border-gold hover:text-gold" : "border-border text-foreground hover:border-gold hover:text-gold-deep",
          )}
        >
          <Icon className="size-4" />
        </a>
      ))}
    </div>
  );
}
