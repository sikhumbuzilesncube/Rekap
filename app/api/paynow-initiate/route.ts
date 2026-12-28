import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { initiatePaynow } from "../../../lib/paynow";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { merchantId, kind, plan, credits_added, amount_usd, email } = body;

    if (!merchantId || !kind || !amount_usd) {
      return NextResponse.json({ error: "Missing fields" }, { status: 400 });
    }

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (!supabaseUrl || !serviceKey) {
      return NextResponse.json(
        { error: "Server env vars missing (SUPABASE_SERVICE_ROLE_KEY)." },
        { status: 500 }
      );
    }

    const supabaseAdmin = createClient(supabaseUrl, serviceKey);

    const reference = `REK-${Date.now()}-${Math.floor(
      Math.random() * 9000 + 1000
    )}`;
    const info =
      kind === "topup"
        ? `Rekap top-up ${credits_added} credits`
        : `Rekap ${plan} plan`;

    const { data: payment, error: insertError } = await supabaseAdmin
      .from("payments")
      .insert({
        merchant_id: merchantId,
        reference,
        kind,
        plan: plan || null,
        credits_added: credits_added || 0,
        amount_usd,
        status: "pending",
      })
      .select("id")
      .single();

    if (insertError || !payment) {
      return NextResponse.json(
        { error: insertError?.message || "Could not create payment record." },
        { status: 500 }
      );
    }

    const init = await initiatePaynow({
      reference,
      amount: amount_usd,
      info,
      email,
    });

    if (init.ok === false && "error" in init) {
      await supabaseAdmin
        .from("payments")
        .update({ status: "failed" })
        .eq("id", payment.id);
      return NextResponse.json(
        { error: init.error || "PayNow failed." },
        { status: 500 }
      );
    }

    if (init.ok === true && "payurl" in init) {
      await supabaseAdmin
        .from("payments")
        .update({
          paynow_pay_url: init.payurl,
          paynow_poll_url: init.pollurl,
        })
        .eq("id", payment.id);

      return NextResponse.json({
        ok: true,
        reference,
        payurl: init.payurl,
        pollurl: init.pollurl,
      });
    }

    return NextResponse.json(
      { error: "Unexpected PayNow response." },
      { status: 500 }
    );
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || "Server error" },
      { status: 500 }
    );
  }
}
