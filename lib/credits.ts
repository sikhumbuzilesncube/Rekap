import { supabase } from "./supabase";

export type BlockReason = "no_credits" | "suspended" | "not_found";

export type CreditCheck =
  | { allowed: true; credits: number; merchantId: string }
  | { allowed: false; reason: BlockReason };

export async function canSendMessage(merchantId: string): Promise<CreditCheck> {
  const { data: m } = await supabase
    .from("merchants")
    .select("id, account_status, credits_remaining")
    .eq("id", merchantId)
    .maybeSingle();

  if (!m) return { allowed: false, reason: "not_found" };
  if (m.account_status === "suspended") return { allowed: false, reason: "suspended" };

  const credits = m.credits_remaining ?? 0;
  if (credits <= 0) return { allowed: false, reason: "no_credits" };

  return { allowed: true, credits, merchantId };
}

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

export function blockedMessage(reason: BlockReason): string {
  if (reason === "no_credits")
    return "You are out of message credits. Choose a plan or top up to continue.";
  if (reason === "suspended")
    return "Your account is suspended. Contact support or renew to reactivate.";
  return "Unable to send messages right now.";
}
