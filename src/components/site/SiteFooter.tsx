import { Link, useLoaderData, useLocation } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Download } from "lucide-react";
import { settingsQuery } from "@/lib/queries";
import { useT } from "@/lib/i18n";
import { pick } from "@/lib/lang";
import { useInstall } from "@/hooks/use-install";
import { Logo } from "./Logo";
import { NAV_LINKS } from "./nav";
import { SocialLinks } from "./SocialLinks";
import { InstallHelpDialog } from "./InstallHelpDialog";

export function SiteFooter() {
  const { t, lang } = useT();
  const pathname = useLocation({ select: (l) => l.pathname });
  const initial = useLoaderData({ from: "__root__" });
  const { data: settings } = useQuery(initial ? { ...settingsQuery, initialData: initial } : settingsQuery);
  const { canPrompt, isStandalone, promptInstall } = useInstall();
  const [help, setHelp] = useState(false);

  if (pathname.startsWith("/admin")) return null;

  return (
    <footer className="bg-charcoal text-on-charcoal">
      <div className="tibeb-border opacity-80" />
      <div className="mx-auto grid max-w-7xl gap-12 px-6 py-16 md:grid-cols-[1.4fr_1fr_1fr] md:px-8">
        <div>
          <Logo tone="light" />
          <p className="mt-6 max-w-sm font-display text-2xl leading-snug text-on-charcoal/90">{t("about.quote")}</p>
          {!isStandalone && (
            <button
              type="button"
              onClick={async () => {
                if (canPrompt) await promptInstall();
                else setHelp(true);
              }}
              className="mt-8 inline-flex items-center gap-2 border border-gold/50 px-4 py-2.5 text-xs uppercase tracking-[0.12em] text-gold hover:bg-gold/10"
            >
              <Download className="size-3.5" /> {t("install.menu")}
            </button>
          )}
        </div>
        <div>
          <p className="eyebrow text-gold">{t("footer.explore")}</p>
          <ul className="mt-5 space-y-3 text-sm text-on-charcoal-muted">
            {NAV_LINKS.map((l) => (
              <li key={l.to}>
                <Link to={l.to} className="hover:text-on-charcoal">
                  {t(l.key)}
                </Link>
              </li>
            ))}
            <li>
              <Link to="/booking" search={{}} className="hover:text-on-charcoal">
                {t("nav.bookAppointment")}
              </Link>
            </li>
          </ul>
        </div>
        <div>
          <p className="eyebrow text-gold">{t("footer.visit")}</p>
          {settings ? (
            <div className="mt-5 space-y-3 text-sm text-on-charcoal-muted">
              <p>{pick(settings.contact, "address", lang)}</p>
              <p>{pick(settings.contact, "hours", lang)}</p>
              <p>
                <a href={`tel:${settings.contact.phone.replace(/\s/g, "")}`} className="hover:text-on-charcoal">
                  {settings.contact.phone}
                </a>
              </p>
              <p>
                <a href={`mailto:${settings.contact.email}`} className="hover:text-on-charcoal">
                  {settings.contact.email}
                </a>
              </p>
              <SocialLinks social={settings.social} tone="light" className="pt-3" />
            </div>
          ) : (
            <div className="mt-5 space-y-3">
              <div className="h-3 w-48 bg-on-charcoal/10" />
              <div className="h-3 w-40 bg-on-charcoal/10" />
            </div>
          )}
        </div>
      </div>
      <div className="border-t border-on-charcoal/10">
        <div className="mx-auto flex max-w-7xl flex-col gap-2 px-6 py-6 text-xs text-on-charcoal-muted md:flex-row md:items-center md:justify-between md:px-8">
          <p>
            © {new Date().getFullYear()} {t("brand.name")}. {t("footer.rights")}
          </p>
          <div className="flex items-center gap-5">
            <span>{t("footer.made")}</span>
            <Link to="/admin" className="hover:text-on-charcoal">
              {t("nav.admin")}
            </Link>
          </div>
        </div>
      </div>
      <InstallHelpDialog open={help} onOpenChange={setHelp} />
    </footer>
  );
}
