import { queryOptions } from "@tanstack/react-query";
import {
  fetchCategories,
  fetchDesign,
  fetchDesigns,
  fetchGallery,
  fetchServices,
  fetchSettings,
  fetchTestimonials,
} from "./catalog.functions";

export const categoriesQuery = queryOptions({ queryKey: ["categories"], queryFn: () => fetchCategories() });
export const designsQuery = queryOptions({ queryKey: ["designs"], queryFn: () => fetchDesigns() });
export const designQuery = (slug: string) =>
  queryOptions({ queryKey: ["design", slug], queryFn: () => fetchDesign({ data: { slug } }) });
export const servicesQuery = queryOptions({ queryKey: ["services"], queryFn: () => fetchServices() });
export const testimonialsQuery = queryOptions({ queryKey: ["testimonials"], queryFn: () => fetchTestimonials() });
export const galleryQuery = queryOptions({ queryKey: ["gallery"], queryFn: () => fetchGallery() });
export const settingsQuery = queryOptions({ queryKey: ["settings"], queryFn: () => fetchSettings() });

export type Design = Awaited<ReturnType<typeof fetchDesigns>>[number];
export type Category = Awaited<ReturnType<typeof fetchCategories>>[number];
export type Service = Awaited<ReturnType<typeof fetchServices>>[number];
export type Testimonial = Awaited<ReturnType<typeof fetchTestimonials>>[number];
export type GalleryImage = Awaited<ReturnType<typeof fetchGallery>>[number];
