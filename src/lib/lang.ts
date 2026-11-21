export type Lang = "en" | "am";
export const LANG_COOKIE = "sf_lang";
export const LANG_STORAGE_KEY = "sf_lang";

export function parseLang(value: string | null | undefined): Lang {
  return value === "am" ? "am" : "en";
}

/** Reads the language from a raw Cookie header / document.cookie string. */
export function langFromCookieString(cookie: string | null | undefined): Lang {
  if (!cookie) return "en";
  for (const part of cookie.split(";")) {
    const [k, ...rest] = part.trim().split("=");
    if (k === LANG_COOKIE) return parseLang(decodeURIComponent(rest.join("=")));
  }
  return "en";
}

export function persistLang(lang: Lang) {
  document.cookie = `${LANG_COOKIE}=${lang}; path=/; max-age=31536000; samesite=lax`;
  try {
    localStorage.setItem(LANG_STORAGE_KEY, lang);
  } catch {
    /* storage unavailable (private mode) — cookie still persists */
  }
  document.documentElement.lang = lang;
}

/** Picks the `${field}_${lang}` value from a bilingual row, falling back to English. */
export function pick<T extends object>(row: T, field: string, lang: Lang): string {
  const r = row as Record<string, unknown>;
  const v = r[`${field}_${lang}`];
  if (typeof v === "string" && v.trim()) return v;
  const en = r[`${field}_en`];
  return typeof en === "string" ? en : "";
}
