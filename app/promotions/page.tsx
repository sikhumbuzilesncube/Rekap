"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "../../lib/supabase";
import { ArrowLeft, Gift, Cake, Clock, CheckCircle2 } from "lucide-react";

type ClientRow = {
  id: string;
  phone: string;
  visit_count: number;
  last_visit_at: string | null;
  dob_day: number | null;
  dob_month: number | null;
};

type Redemption = {
  id: string;
  client_id: string;
  promotion_type: string;
  code: string;
  sent_at: string;
  redeemed_at: string | null;
  offer_text: string | null;
};

type Tab = "birthday" | "winback" | "welcome";

function makeCode(prefix: string) {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let out = "";
  for (let i = 0; i < 4; i++) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return `${prefix}-${out}`;
}

export default function PromotionsPage() {
  const [tab, setTab] = useState<Tab>("birthday");
  const [clients, setClients] = useState<ClientRow[]>([]);
  const [redemptions, setRedemptions] = useState<Redemption[]>([]);
  const [loading, setLoading] = useState(true);
  const [offer, setOffer] = useState("Free drink on your next visit");
  const [workingId, setWorkingId] = useState<string | null>(null);

  async function getMerchantId() {
    const { data } = await supabase.from("merchants").select("id").limit(1).single();
    return data?.id;
  }

  async function loadData() {
    setLoading(true);
    const merchantId = await getMerchantId();
    if (!merchantId) {
      setLoading(false);
      return;
    }

    const { data: clientData } = await supabase
      .from("clients")
      .select("id, phone, visit_count, last_visit_at, dob_day, dob_month")
      .eq("merchant_id", merchantId);
    setClients((clientData || []) as ClientRow[]);

    const { data: redemptionData } = await supabase
      .from("redemptions")
      .select("*")
      .eq("merchant_id", merchantId)
      .order("sent_at", { ascending: false });
    setRedemptions((redemptionData || []) as Redemption[]);

    setLoading(false);
  }

  useEffect(() => {
    loadData();
  }, []);

  // ---- Filters ----
  const thisMonth = new Date().getMonth() + 1;

  const birthdayClients = clients.filter(
    (c) => c.dob_month === thisMonth && c.dob_day
  );

  const ninetyDaysAgo = Date.now() - 90 * 24 * 60 * 60 * 1000;
  const winbackClients = clients.filter(
    (c) =>
      c.visit_count >= 1 &&
      c.last_visit_at &&
      new Date(c.last_visit_at).getTime() < ninetyDaysAgo
  );

  const welcomeClients = clients.filter((c) => c.visit_count === 1);

  const list =
    tab === "birthday"
      ? birthdayClients
      : tab === "winback"
      ? winbackClients
      : welcomeClients;

  const prefix =
    tab === "birthday" ? "BDAY" : tab === "winback" ? "BACK" : "WELC";
  const label =
    tab === "birthday"
      ? "Birthday"
      : tab === "winback"
      ? "Win-back"
      : "Welcome";

  function latestRedemption(clientId: string, type: string) {
    return redemptions.find(
      (r) => r.client_id === clientId && r.promotion_type === type
    );
  }

  async function sendPromo(client: ClientRow) {
    setWorkingId(client.id);
    const merchantId = await getMerchantId();
    if (!merchantId) {
      setWorkingId(null);
      return;
    }

    const code = makeCode(prefix);
    const offerText = offer.trim() || "Special offer";

    await supabase.from("redemptions").insert({
      merchant_id: merchantId,
      client_id: client.id,
      promotion_type: tab,
      code,
      offer_text: offerText,
    });

    await supabase.from("messages").insert({
      merchant_id: merchantId,
      client_id: client.id,
      direction: "outbound",
      body: `${label} offer: ${offerText} — show code ${code}`,
      message_type: "marketing",
    });

    await loadData();
    setWorkingId(null);
  }

  async function markRedeemed(redemption: Redemption) {
    await supabase
      .from("redemptions")
      .update({ redeemed_at: new Date().toISOString() })
      .eq("id", redemption.id);
    await loadData();
  }

  return (
    <div className="dash-shell">
      <div className="dash-top">
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <Link href="/dashboard" className="btn btn-outline" style={{ padding: "8px 12px" }}>
            <ArrowLeft size={16} /> Dashboard
          </Link>
          <span className="dash-title">Rekap · Promotions</span>
        </div>
      </div>

      <div className="dash-card">
        <div className="field-label">Offer text to send</div>
        <input
          className="offer-input"
          value={offer}
          onChange={(e) => setOffer(e.target.value)}
          placeholder="e.g. Free drink on your next visit"
        />
        <p style={{ fontSize: 12, color: "var(--muted)" }}>
          Each customer gets a unique code you can verify at the till.
        </p>
      </div>

      <div className="promo-tabs">
        <button
          className={`promo-tab ${tab === "birthday" ? "active" : ""}`}
          onClick={() => setTab("birthday")}
        >
          🎂 Birthday ({birthdayClients.length})
        </button>
        <button
          className={`promo-tab ${tab === "winback" ? "active" : ""}`}
          onClick={() => setTab("winback")}
        >
          💌 Win-back ({winbackClients.length})
        </button>
        <button
          className={`promo-tab ${tab === "welcome" ? "active" : ""}`}
          onClick={() => setTab("welcome")}
        >
          🆕 Welcome ({welcomeClients.length})
        </button>
      </div>

      {loading ? (
        <p style={{ color: "var(--muted)" }}>Loading...</p>
      ) : list.length === 0 ? (
        <div className="dash-card">
          <p style={{ fontSize: 14, color: "var(--muted)" }}>
            No customers in this group right now.
          </p>
        </div>
      ) : (
        list.map((c) => {
          const red = latestRedemption(c.id, tab);
          return (
            <div key={c.id} className="promo-card">
              <div className="promo-header">
                <span className="promo-phone">{c.phone}</span>
                {tab === "birthday" && c.dob_day && (
                  <span style={{ fontSize: 12, color: "var(--muted)" }}>
                    🎂 {c.dob_day}/{c.dob_month}
                  </span>
                )}
                {tab === "winback" && c.last_visit_at && (
                  <span style={{ fontSize: 12, color: "var(--muted)" }}>
                    Last visit {new Date(c.last_visit_at).toLocaleDateString()}
                  </span>
                )}
                {tab === "welcome" && (
                  <span style={{ fontSize: 12, color: "var(--muted)" }}>
                    New client
                  </span>
                )}
              </div>

              {red ? (
                <>
                  <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <span className="code-pill">{red.code}</span>
                    <span style={{ fontSize: 12, color: "var(--muted)" }}>
                      {red.offer_text}
                    </span>
                  </div>
                  <div className="promo-actions">
                    {red.redeemed_at ? (
                      <span
                        className="rating-badge rating-good"
                        style={{ display: "inline-flex", alignItems: "center", gap: 4 }}
                      >
                        <CheckCircle2 size={13} /> Redeemed
                      </span>
                    ) : (
                      <button
                        className="btn btn-primary"
                        onClick={() => markRedeemed(red)}
                      >
                        Mark redeemed
                      </button>
                    )}
                  </div>
                </>
              ) : (
                <div className="promo-actions">
                  <button
                    className="btn btn-primary"
                    disabled={workingId === c.id}
                    onClick={() => sendPromo(c)}
                  >
                    <Gift size={15} />{" "}
                    {workingId === c.id ? "Generating..." : `Generate ${label} code`}
                  </button>
                </div>
              )}
            </div>
          );
        })
      )}
    </div>
  );
}
