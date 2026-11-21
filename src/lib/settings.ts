import { z } from "zod";

export const contactSettingsSchema = z.object({
  address_en: z.string().max(300).default(""),
  address_am: z.string().max(300).default(""),
  phone: z.string().max(40).default(""),
  email: z.string().max(255).default(""),
  hours_en: z.string().max(200).default(""),
  hours_am: z.string().max(200).default(""),
  map_query: z.string().max(200).default(""),
});

export const socialSettingsSchema = z.object({
  instagram: z.string().max(300).default(""),
  tiktok: z.string().max(300).default(""),
  telegram: z.string().max(300).default(""),
  facebook: z.string().max(300).default(""),
});

export const bookingSettingsSchema = z.object({
  slots: z.array(z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/)).default([]),
  closed_weekdays: z.array(z.number().int().min(0).max(6)).default([0]),
  max_days_ahead: z.number().int().min(1).max(365).default(90),
});

export type ContactSettings = z.infer<typeof contactSettingsSchema>;
export type SocialSettings = z.infer<typeof socialSettingsSchema>;
export type BookingSettings = z.infer<typeof bookingSettingsSchema>;

export interface SiteSettings {
  contact: ContactSettings;
  social: SocialSettings;
  booking: BookingSettings;
}

export function parseSettings(rows: { key: string; value: unknown }[]): SiteSettings {
  const get = (k: string) => rows.find((r) => r.key === k)?.value ?? {};
  return {
    contact: contactSettingsSchema.catch(contactSettingsSchema.parse({})).parse(get("contact")),
    social: socialSettingsSchema.catch(socialSettingsSchema.parse({})).parse(get("social")),
    booking: bookingSettingsSchema.catch(bookingSettingsSchema.parse({})).parse(get("booking")),
  };
}
