import { supabase } from "@/integrations/supabase/client";
import type { Lang } from "./lang";

export async function fetchBookedSlots(date: string): Promise<string[]> {
  const { data, error } = await supabase.rpc("get_booked_slots", { _date: date });
  if (error) throw new Error(error.message);
  return (data ?? []) as string[];
}

export interface AppointmentRequest {
  booking_type: "consultation" | "birthday";
  service_id: string | null;
  appointment_date: string;
  appointment_time: string;
  full_name: string;
  email: string;
  phone: string;
  measurements: string;
  notes: string;
  language: Lang;
  recipient_name: string;
  celebration_date: string | null;
  budget: string;
  keep_surprise: boolean;
}

export type SubmitResult = { ok: true; id: string } | { ok: false; reason: "taken" | "invalid" | "error" };

/** Inserts without reading back (visitors can't read appointments); the id is generated here for the reference. */
export async function submitAppointment(req: AppointmentRequest): Promise<SubmitResult> {
  const id = crypto.randomUUID();
  const { error } = await supabase.from("appointments").insert({ id, ...req, status: "pending", admin_notes: "" });
  if (!error) return { ok: true, id };
  if (error.code === "23505") return { ok: false, reason: "taken" };
  if (/appointment_in_past|atelier_closed|invalid_slot|too_far_ahead/.test(error.message)) return { ok: false, reason: "invalid" };
  console.error(error);
  return { ok: false, reason: "error" };
}
