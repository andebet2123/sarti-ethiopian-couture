import { createIsomorphicFn, createServerFn } from "@tanstack/react-start";
import { getCookie } from "@tanstack/react-start/server";
import { LANG_COOKIE, langFromCookieString, parseLang, type Lang } from "./lang";

const readLangCookie = createServerFn({ method: "GET" }).handler(async (): Promise<Lang> => {
  return parseLang(getCookie(LANG_COOKIE));
});

/** Server: reads the request cookie so SSR renders in the visitor's language. Client: reads document.cookie. */
export const getLang = createIsomorphicFn()
  .server(() => readLangCookie())
  .client(async (): Promise<Lang> => langFromCookieString(document.cookie));
