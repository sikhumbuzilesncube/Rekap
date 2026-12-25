import { supabase } from "./supabase";

export type CreditCheck =
  | { allowed: true; credits: number; merchantId: string }
  | { allowed: false; reason: "no_credits" | "trial_expired" | "suspended" | "not_found" };

/**
 * Checks whether the merchant is allowed to send an outbound message right now.
 * Rules:
 * - account_status = 'suspended' -> blocked
 * - plan = 'trial' and trial_expires_at < now -> blocked (trial_expired)
 * - credits_remaining <= 0 -> blocked (no_credits)
 */
export async function canSendMessage(merchantId: string): Promise<CreditCheck> {
  const { data: m } = await supabase
    .from("merchants")
    .select("id, plan, account_status, credits_remaining, trial_expires_at")
    .eq("id", merchantId)
    .maybeSingle();

  if (!m) return { allowed: false, reason: "not_found" };
  if (m.account_status === "suspended") return { allowed: false, reason: "suspended" };

  const isTrial = m.plan === "trial" || m.account_status === "trial";
  if (isTrial && m.trial_expires_at) {
    const expired = new Date(m.trial_expires_at).getTime() < Date.now();
    if (expired) return { allowed: false, reason: "trial_expired" };
  }

  const credits = m.credits_remaining ?? 0;
  if (credits <= 0) return { allowed: false, reason: "no_credits" };

  return { allowed: true, credits, merchantId };
}

/**
 * Deducts 1 credit from a merchant. Never goes below 0.
 */
export async function deductOneCredit(merchantId: string) {
  const { data: m } = await supabase
    .from("merchants")
    .select("credits_remaining")
    .eq("id", merchantId)
    .single();

  if (!m) return;
  const current = m.credits_remaining ?? 0;
  if (current <= 0) return;

  await supabase
    .from("merchants")
    .update({ credits_remaining: current - 1 })
    .eq("id", merchantId);
}

export function blockedMessage(reason: CreditCheck extends { allowed: false } ? CreditCheck["reason"] : string) {
  if (reason === "trial_expired")
    return "Your 24-hour trial has ended. Choose a plan to continue sending messages.";
  if (reason === "no_credits")
    return "You are out of message credits. Top up or renew your plan to continue.";
  if (reason === "suspended")
    return "Your account is suspended. Contact support or renew to reactivate.";
  return "Unable to send messages right now.";
}
