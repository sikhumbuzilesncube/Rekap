import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { pollPaynow } from "../../../lib/paynow";

export async function POST(req: NextRequest) {
  try {
    const { reference } = await req.json();
    if (!reference) {
      return NextResponse.json({ error: "Missing reference" }, { status: 400 });
    }

    const supabaseAdmin = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!
    );

    const { data: payment } = await supabaseAdmin
      .from("payments")
      .select("*")
      .eq("reference", reference)
      .maybeSingle();

    if (!payment) {
      return NextResponse.json({ error: "Payment not found" }, { status: 404 });
    }

    if (payment.status === "paid") {
      return NextResponse.json({ ok: true, paid: true, already: true });
    }

    if (!payment.paynow_poll_url) {
      return NextResponse.json({ ok: true, paid: false });
    }

    const poll = await pollPaynow(payment.paynow_poll_url);

    if (poll.paid) {
      await supabaseAdmin
        .from("payments")
        .update({ status: "paid", paid_at: new Date().toISOString() })
        .eq("id", payment.id);

      const { data: merchant } = await supabaseAdmin
        .from("merchants")
        .select("id, credits_remaining")
        .eq("id", payment.merchant_id)
        .maybeSingle();

      if (merchant) {
        if (payment.kind === "plan") {
          const resetAt = new Date(
            Date.now() + 30 * 24 * 60 * 60 * 1000
          ).toISOString();

          await supabaseAdmin
            .from("merchants")
            .update({
              plan: payment.plan,
              credits_remaining: payment.credits_added,
              credits_reset_at: resetAt,
              account_status: "active",
            })
            .eq("id", merchant.id);
        } else if (payment.kind === "topup") {
          await supabaseAdmin
            .from("merchants")
            .update({
              credits_remaining:
                (merchant.credits_remaining ?? 0) + payment.credits_added,
            })
            .eq("id", merchant.id);
        }
      }

      return NextResponse.json({ ok: true, paid: true });
    }

    return NextResponse.json({ ok: true, paid: false, status: poll.status });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || "Server error" },
      { status: 500 }
    );
  }
}
