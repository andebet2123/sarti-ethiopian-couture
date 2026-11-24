import { describe, expect, it } from "vitest";
import { langFromCookieString, persistLang } from "./lang";

describe("language memory", () => {
  it("reads Amharic from the saved cookie", () => {
    expect(langFromCookieString("a=1; sf_lang=am; b=2")).toBe("am");
  });
  it("falls back to English when nothing is saved", () => {
    expect(langFromCookieString("")).toBe("en");
  });
  it("remembers the chosen language for the next visit", () => {
    persistLang("am");
    expect(langFromCookieString(document.cookie)).toBe("am");
    expect(localStorage.getItem("sf_lang")).toBe("am");
  });
});
