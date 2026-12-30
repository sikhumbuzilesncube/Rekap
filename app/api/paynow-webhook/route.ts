import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { pollPaynow } from "../../../lib/paynow";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const raw = await req.text();
    const params = new URLSearchParams(raw);
    const data: Record<string, string> = {};
    params.forEach((v, k) => {
      data[k] = v;
    });

    const reference = data["reference"];
    const pollurl = data["pollurl"];

    if (!reference) {
      return NextResponse.json({ error: "Missing reference" }, { status: 400 });
    }

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (!supabaseUrl || !serviceKey) {
      return NextResponse.json(
        { error: "Server env vars missing." },
        { status: 500 }
      );
    }

    const supabaseAdmin = createClient(supabaseUrl, serviceKey);

    const { data: payment } = await supabaseAdmin
      .from("payments")
      .select("*")
      .eq("reference", reference)
      .maybeSingle();

    if (!payment) {
      return NextResponse.json({ error: "Payment not found" }, { status: 404 });
    }

    if (payment.status === "paid") {
      return NextResponse.json({ ok: true, already: true });
    }

    // Use SDK polling to confirm — trust the poll, not the raw webhook body
    const pollUrl = pollurl || payment.paynow_poll_url;
    if (!pollUrl) {
      return NextResponse.json({ ok: true, activated: false, reason: "no_poll_url" });
    }

    const poll = await pollPaynow(pollUrl);
    if (!poll.paid) {
      return NextResponse.json({ ok: true, activated: false, status: poll.status });
    }

    // Mark paid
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

    return NextResponse.json({ ok: true, activated: true });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || "Server error" },
      { status: 500 }
    );
  }
}

// Some providers ping with GET to verify the endpoint
export async function GET() {
  return NextResponse.json({ ok: true, message: "PayNow webhook endpoint live." });
}
