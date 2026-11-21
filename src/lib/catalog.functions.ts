import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { createPublicClient } from "./supabase-public.server";
import { parseSettings } from "./settings";

const DESIGN_COLUMNS =
  "id, slug, category_id, title_en, title_am, summary_en, summary_am, description_en, description_am, fabric_en, fabric_am, craftsmanship_en, craftsmanship_am, image_url, price_from, lead_time_weeks, is_featured, sort_order";

function fail(error: { message: string } | null): never {
  throw new Error(error?.message ?? "Request failed");
}

export const fetchCategories = createServerFn({ method: "GET" }).handler(async () => {
  const sb = createPublicClient();
  const { data, error } = await sb
    .from("categories")
    .select("id, slug, name_en, name_am, description_en, description_am, sort_order")
    .order("sort_order");
  if (error) fail(error);
  return data;
});

export const fetchDesigns = createServerFn({ method: "GET" }).handler(async () => {
  const sb = createPublicClient();
  const { data, error } = await sb
    .from("designs")
    .select(DESIGN_COLUMNS)
    .eq("is_published", true)
    .order("sort_order")
    .order("created_at", { ascending: false });
  if (error) fail(error);
  return data;
});

export const fetchDesign = createServerFn({ method: "GET" })
  .inputValidator((input: unknown) => z.object({ slug: z.string().min(1).max(80) }).parse(input))
  .handler(async ({ data }) => {
    const sb = createPublicClient();
    const { data: row, error } = await sb
      .from("designs")
      .select(DESIGN_COLUMNS)
      .eq("slug", data.slug)
      .eq("is_published", true)
      .maybeSingle();
    if (error) fail(error);
    return row;
  });

export const fetchServices = createServerFn({ method: "GET" }).handler(async () => {
  const sb = createPublicClient();
  const { data, error } = await sb
    .from("services")
    .select("id, slug, kind, name_en, name_am, description_en, description_am, duration_minutes, price_from, sort_order")
    .eq("is_active", true)
    .order("sort_order");
  if (error) fail(error);
  return data;
});

export const fetchTestimonials = createServerFn({ method: "GET" }).handler(async () => {
  const sb = createPublicClient();
  const { data, error } = await sb
    .from("testimonials")
    .select("id, client_name, context_en, context_am, quote_en, quote_am, rating, sort_order")
    .eq("is_published", true)
    .order("sort_order");
  if (error) fail(error);
  return data;
});

export const fetchGallery = createServerFn({ method: "GET" }).handler(async () => {
  const sb = createPublicClient();
  const { data, error } = await sb
    .from("gallery_images")
    .select("id, image_url, caption_en, caption_am, category, sort_order")
    .eq("is_published", true)
    .order("sort_order");
  if (error) fail(error);
  return data;
});

export const fetchSettings = createServerFn({ method: "GET" }).handler(async () => {
  const sb = createPublicClient();
  const { data, error } = await sb.from("website_settings").select("key, value");
  if (error) fail(error);
  return parseSettings(data);
});
