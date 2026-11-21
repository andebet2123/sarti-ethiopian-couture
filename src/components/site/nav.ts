import type { TKey } from "@/lib/i18n";

export const NAV_LINKS: { to: "/" | "/about" | "/collections" | "/services" | "/portfolio" | "/birthday" | "/contact"; key: TKey }[] = [
  { to: "/about", key: "nav.about" },
  { to: "/collections", key: "nav.collections" },
  { to: "/services", key: "nav.services" },
  { to: "/portfolio", key: "nav.portfolio" },
  { to: "/birthday", key: "nav.birthday" },
  { to: "/contact", key: "nav.contact" },
];
