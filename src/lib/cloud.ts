import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Report } from "./engine";
import type { Routine } from "./types";

// Cloud is optional: only specialist templates and consented, aggregated summaries go here.
// All access goes through SECURITY DEFINER RPCs; tables have RLS on and no direct policies.
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
let client: SupabaseClient | null = null;

export const cloudEnabled = Boolean(url && key);

function sb(): SupabaseClient {
  if (!cloudEnabled) throw new Error("cloud-off");
  client ??= createClient(url!, key!, { auth: { persistSession: false } });
  return client;
}

async function rpc<T>(fn: string, args: Record<string, unknown>): Promise<T> {
  const { data, error } = await sb().rpc(fn, args);
  if (error) throw new Error(error.message);
  return data as T;
}

export async function createTemplate(title: string, routine: Routine) {
  const rows = await rpc<{ code: string; owner_key: string }[]>("create_template", { p_title: title, p_routine: routine });
  return rows[0];
}

export async function getTemplate(code: string) {
  const rows = await rpc<{ title: string; routine: Routine }[]>("get_template", { p_code: code.trim().toUpperCase() });
  return rows[0] ?? null;
}

export type Summary = {
  alonePercent: number;
  steps: { text: string; icon: string; aloneDays: number; observedDays: number; stuck: boolean }[];
};

export function toSummary(r: Report): Summary {
  return {
    alonePercent: r.alonePercent,
    steps: r.steps.map(({ text, icon, aloneDays, observedDays, stuck }) => ({ text, icon, aloneDays, observedDays, stuck })),
  };
}

export async function sendSummary(code: string, deviceId: string, nick: string, summary: Summary) {
  await rpc("upsert_summary", { p_code: code, p_device: deviceId, p_nick: nick, p_payload: summary });
}

export async function getSummaries(code: string, ownerKey: string) {
  return rpc<{ nick: string; payload: Summary; updated_at: string }[]>("get_summaries", { p_code: code, p_owner_key: ownerKey });
}
