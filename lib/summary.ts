import { supabase } from "./supabase";

function toCsv(rows: Record<string, any>[]): string {
  if (rows.length === 0) return "";
  const headers = Object.keys(rows[0]);
  const escape = (v: any) => {
    if (v === null || v === undefined) return "";
    const s = String(v);
    if (s.includes(",") || s.includes('"') || s.includes("\n")) {
      return `"${s.replace(/"/g, '""')}"`;
    }
    return s;
  };
  const lines = [
    headers.join(","),
    ...rows.map((r) => headers.map((h) => escape(r[h])).join(",")),
  ];
  return lines.join("\n");
}

function downloadCsv(filename: string, csv: string) {
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export async function downloadSummary(
  merchantId: string,
  restaurantName: string,
  period: "weekly" | "monthly"
) {
  const days = period === "weekly" ? 7 : 30;
  const from = new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString();

  // Visits in window
  const { data: visits } = await supabase
    .from("visits")
    .select("id, client_id, cashier_id, created_at")
    .eq("merchant_id", merchantId)
    .gte("created_at", from);

  // Clients in window
  const { data: clients } = await supabase
    .from("clients")
    .select("id, phone, visit_count, created_at, last_visit_at, dob_day, dob_month")
    .eq("merchant_id", merchantId);

  // Surveys answered in window
  const { data: surveys } = await supabase
    .from("surveys")
    .select("id, client_id, rating, replied_at, created_at")
    .eq("merchant_id", merchantId)
    .gte("created_at", from);

  // Redemptions in window
  const { data: redemptions } = await supabase
    .from("redemptions")
    .select("id, client_id, promotion_type, code, sent_at, redeemed_at")
    .eq("merchant_id", merchantId)
    .gte("sent_at", from);

  // Cashiers
  const { data: cashiers } = await supabase
    .from("cashiers")
    .select("id, name")
    .eq("merchant_id", merchantId);

  const cashierMap = new Map((cashiers || []).map((c) => [c.id, c.name]));
  const clientMap = new Map((clients || []).map((c) => [c.id, c.phone]));

  const visitRows = (visits || []).map((v) => ({
    date: v.created_at,
    client_phone: clientMap.get(v.client_id) || "",
    cashier: cashierMap.get(v.cashier_id) || "",
  }));

  const surveyRows = (surveys || []).map((s) => ({
    date: s.created_at,
    client_phone: clientMap.get(s.client_id) || "",
    rating: s.rating ?? "",
    replied_at: s.replied_at || "",
  }));

  const redemptionRows = (redemptions || []).map((r) => ({
    sent_at: r.sent_at,
    client_phone: clientMap.get(r.client_id) || "",
    promotion_type: r.promotion_type,
    code: r.code,
    redeemed: r.redeemed_at ? "yes" : "no",
    redeemed_at: r.redeemed_at || "",
  }));

  const stamp = new Date().toISOString().slice(0, 10);
  const safeName = restaurantName.replace(/[^a-zA-Z0-9]/g, "_");

  downloadCsv(`${safeName}_${period}_visits_${stamp}.csv`, toCsv(visitRows));
  downloadCsv(`${safeName}_${period}_surveys_${stamp}.csv`, toCsv(surveyRows));
  downloadCsv(`${safeName}_${period}_promotions_${stamp}.csv`, toCsv(redemptionRows));
}
