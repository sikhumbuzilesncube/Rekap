import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const supabaseAdmin = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!
    );

    const nowIso = new Date().toISOString();

    // Find surveys that are scheduled and due
    const { data: due, error: selectError } = await supabaseAdmin
      .from("surveys")
      .select("id, merchant_id, client_id, scheduled_for, clients(phone)")
      .eq("status", "scheduled")
      .lte("scheduled_for", nowIso)
      .order("scheduled_for", { ascending: true })
      .limit(50);

    if (selectError) {
      return NextResponse.json({ error: selectError.message }, { status: 500 });
    }

    let sent = 0;
    for (const s of due || []) {
      const phone = (s.clients as any)?.phone || "";

      // Placeholder: when real SMS/WhatsApp is wired, call the provider here.
      // For now we just mark it sent and log the outbound message.
      const surveyText =
        "Hi! Thanks for visiting. How was your experience? Reply with one emoji: 😡 😕 😐 😊 🤩";

      await supabaseAdmin
        .from("surveys")
        .update({
          status: "sent",
          sent_at: new Date().toISOString(),
        })
        .eq("id", s.id);

      await supabaseAdmin.from("messages").insert({
        merchant_id: s.merchant_id,
        client_id: s.client_id,
        direction: "outbound",
        body: surveyText,
        message_type: "survey",
      });

      sent++;
    }

    return NextResponse.json({ ok: true, sent, due: due?.length || 0 });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || "Server error" },
      { status: 500 }
    );
  }
}
