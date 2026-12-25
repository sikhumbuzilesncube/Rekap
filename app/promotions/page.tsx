"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { supabase } from "../../lib/supabase";
import { canSendMessage, deductOneCredit, blockedMessage } from "../../lib/credits";
import { ArrowLeft, Gift, CheckCircle2, Megaphone, Send, AlertTriangle } from "lucide-react";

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
  expires_at: string | null;
  offer_text: string | null;
};

type Tab = "birthday" | "winback" | "welcome" | "general";
type Audience = "all" | "returning" | "new" | "lapsed";

function makeCode(prefix: string) {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let out = "";
  for (let i = 0; i < 4; i++) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return `${prefix}-${out}`;
}

const CAMPAIGN_IDEAS = [
  { title: "🎄 Christmas Special", text: "🎄 Merry Christmas from {restaurant}! Celebrate with us this festive season — enjoy {offer}. Valid until 26 Dec. Show code: {code}" },
  { title: "🔥 Weekend Special", text: "🔥 Weekend Special at {restaurant}! This Saturday & Sunday only — enjoy {offer}. Show code: {code}" },
  { title: "🗓️ Month End Special", text: "🗓️ Month End Special at {restaurant}! Treat yourself before month end — enjoy {offer}. Valid this week only. Show code: {code}" },
  { title: "🍟 Fresh Chips Special", text: "🍟 Fresh Chips Special at {restaurant}! Hot, crispy chips this week only — enjoy {offer}. Show code: {code}" },
  { title: "🍔 Buy 1 Get 1", text: "🍔 Buy 1 Get 1 at {restaurant}! Available today and tomorrow — enjoy {offer}. Show code: {code}" },
  { title: "🎓 Students Special", text: "🎓 Students Special at {restaurant}! Show your student card to enjoy {offer}. Valid until Friday. Show code: {code}" },
];

export default function PromotionsPage() {
  const router = useRouter();
  const [merchantId, setMerchantId] = useState<string | null>(null);
  const [tab, setTab] = useState<Tab>("birthday");
  const [clients, setClients] = useState<ClientRow[]>([]);
  const [redemptions, setRedemptions] = useState<Redemption[]>([]);
  const [restaurantName, setRestaurantName] = useState("Our Restaurant");
  const [loading, setLoading] = useState(true);
  const [workingId, setWorkingId] = useState<string | null>(null);
  const [bulkWorking, setBulkWorking] = useState(false);
  const [blocked, setBlocked] = useState<string | null>(null);

  const [templates, setTemplates] = useState<Record<"birthday" | "winback" | "welcome", string>>({
    birthday:
      "🎂 Happy Birthday from {restaurant}! Come for a free drink on us. Promotion valid for 7 days. Show code: {code}",
    winback:
      "💌 We miss you at {restaurant}! Come back for a free drink on us. Valid for 7 days. Show code: {code}",
    welcome:
      "🆕 Welcome to {restaurant}! Thanks for visiting us. Enjoy a free drink on your next visit — valid for 14 days. Show code: {code}",
  });

  const [campaignTitle, setCampaignTitle] = useState("🎄 Christmas Special");
  const [campaignOffer, setCampaignOffer] = useState("a free drink on your next visit");
  const [campaignTemplate, setCampaignTemplate] = useState(
    "🎄 Merry Christmas from {restaurant}! Celebrate with us this festive season — enjoy {offer}. Valid until 26 Dec. Show code: {code}"
  );
  const [campaignAudience, setCampaignAudience] = useState<Audience>("all");
  const [campaignSending, setCampaignSending] = useState(false);
  const [campaignDone, setCampaignDone] = useState<string | null>(null);

  function applyCampaignTemplate(idea: { title: string; text: string }) {
    setCampaignTitle(idea.title);
    setCampaignTemplate(idea.text.replaceAll("{restaurant}", restaurantName));
  }

  async function checkCredits(mid: string) {
    const res = await canSendMessage(mid);
    setBlocked(res.allowed ? null : blockedMessage(res.reason));
  }

  async function loadData(mid: string, name: string) {
    setRestaurantName(name || "Our Restaurant");

    const { data: clientData } = await supabase
      .from("clients")
      .select("id, phone, visit_count, last_visit_at, dob_day, dob_month")
      .eq("merchant_id", mid);
    setClients((clientData || []) as ClientRow[]);

    const { data: redemptionData } = await supabase
      .from("redemptions")
      .select("*")
      .eq("merchant_id", mid)
      .order("sent_at", { ascending: false });
    setRedemptions((redemptionData || []) as Redemption[]);
  }

  useEffect(() => {
    async function init() {
      const { data: session } = await supabase.auth.getSession();
      if (!session.session) {
        router.push("/login");
        return;
      }
      const { data: merchant } = await supabase
        .from("merchants")
        .select("id, name")
        .eq("user_id", session.session.user.id)
        .maybeSingle();
      if (!merchant) {
        router.push("/onboarding");
        return;
      }
      setMerchantId(merchant.id);
      const finalName = merchant.name || "Our Restaurant";
      await loadData(merchant.id, finalName);
      setCampaignTemplate((prev) => prev.replaceAll("{restaurant}", finalName));
      await checkCredits(merchant.id);
      setLoading(false);
    }
    init();
  }, [router]);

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
      : tab === "welcome"
      ? welcomeClients
      : [];

  const prefix =
    tab === "birthday"
      ? "BDAY"
      : tab === "winback"
      ? "BACK"
      : tab === "welcome"
      ? "WELC"
      : "PROMO";

  const label =
    tab === "birthday"
      ? "Birthday"
      : tab === "winback"
      ? "Win-back"
      : tab === "welcome"
      ? "Welcome"
      : "Promotion";

  function latestRedemption(clientId: string, type: string) {
    return redemptions.find(
      (r) => r.client_id === clientId && r.promotion_type === type
    );
  }

  function renderMessage(raw: string, code: string, offerText?: string) {
    let msg = raw
      .replaceAll("{restaurant}", restaurantName)
      .replaceAll("{code}", code);
    if (offerText !== undefined) {
      msg = msg.replaceAll("{offer}", offerText);
    }
    if (!raw.includes("{code}")) {
      msg = `${msg.trim()} Show code: ${code}`;
    }
    return msg;
  }

  async function sendPromo(client: ClientRow) {
    if (!merchantId || tab === "general") return;

    const check = await canSendMessage(merchantId);
    if (!check.allowed) {
      setBlocked(blockedMessage(check.reason));
      return;
    }

    setWorkingId(client.id);

    const code = makeCode(prefix);
    const fullMessage = renderMessage(templates[tab], code);
    const days = tab === "welcome" ? 14 : 7;
    const expiresAt = new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString();

    await supabase.from("redemptions").insert({
      merchant_id: merchantId,
      client_id: client.id,
      promotion_type: tab,
      code,
      offer_text: fullMessage,
      expires_at: expiresAt,
    });

    await supabase.from("messages").insert({
      merchant_id: merchantId,
      client_id: client.id,
      direction: "outbound",
      body: fullMessage,
      message_type: "marketing",
    });

    await deductOneCredit(merchantId);
    await loadData(merchantId, restaurantName);
    await checkCredits(merchantId);
    setWorkingId(null);
  }

  async function generateAll() {
    if (!merchantId) return;
    const pending = list.filter((c) => !latestRedemption(c.id, tab));
    if (pending.length === 0) return;

    setBulkWorking(true);
    const days = tab === "welcome" ? 14 : 7;
    const expiresAt = new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString();

    for (const client of pending) {
      const check = await canSendMessage(merchantId);
      if (!check.allowed) {
        setBlocked(blockedMessage(check.reason));
        break;
      }

      const code = makeCode(prefix);
      const fullMessage = renderMessage(templates[tab], code);

      await supabase.from("redemptions").insert({
        merchant_id: merchantId,
        client_id: client.id,
        promotion_type: tab,
        code,
        offer_text: fullMessage,
        expires_at: expiresAt,
      });

      await supabase.from("messages").insert({
        merchant_id: merchantId,
        client_id: client.id,
        direction: "outbound",
        body: fullMessage,
        message_type: "marketing",
      });

      await deductOneCredit(merchantId);
    }

    await loadData(merchantId, restaurantName);
    await checkCredits(merchantId);
    setBulkWorking(false);
  }

  async function markRedeemed(redemption: Redemption) {
    await supabase
      .from("redemptions")
      .update({ redeemed_at: new Date().toISOString() })
      .eq("id", redemption.id);
    if (merchantId) await loadData(merchantId, restaurantName);
  }

  function getAudienceClients(): ClientRow[] {
    if (campaignAudience === "all") return clients;
    if (campaignAudience === "returning")
      return clients.filter((c) => c.visit_count > 1);
    if (campaignAudience === "new")
      return clients.filter((c) => c.visit_count === 1);
    if (campaignAudience === "lapsed") return winbackClients;
    return clients;
  }

  async function sendGeneralCampaign() {
    if (!merchantId) return;
    const audience = getAudienceClients();
    if (audience.length === 0) return;

    setCampaignSending(true);
    setCampaignDone(null);

    const promoType = `general_${Date.now()}`;
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();

    let sent = 0;
    let stoppedForCredits = false;

    for (const client of audience) {
      const check = await canSendMessage(merchantId);
      if (!check.allowed) {
        setBlocked(blockedMessage(check.reason));
        stoppedForCredits = true;
        break;
      }

      const code = makeCode("PROMO");
      const fullMessage = renderMessage(campaignTemplate, code, campaignOffer);

      await supabase.from("redemptions").insert({
        merchant_id: merchantId,
        client_id: client.id,
        promotion_type: promoType,
        code,
        offer_text: fullMessage,
        expires_at: expiresAt,
      });

      await supabase.from("messages").insert({
        merchant_id: merchantId,
        client_id: client.id,
        direction: "outbound",
        body: fullMessage,
        message_type: "marketing",
      });

      await deductOneCredit(merchantId);
      sent++;
    }

    if (stoppedForCredits) {
      setCampaignDone(`Sent to ${sent} customer${sent === 1 ? "" : "s"}, then paused — out of credits.`);
    } else {
      setCampaignDone(
        `Sent "${campaignTitle}" to ${sent} customer${sent === 1 ? "" : "s"}.`
      );
    }

    setCampaignSending(false);
    await loadData(merchantId, restaurantName);
    await checkCredits(merchantId);
  }

  if (loading) {
    return (
      <div className="dash-shell">
        <p style={{ color: "var(--muted)" }}>Loading promotions...</p>
      </div>
    );
  }

  const pendingCount = list.filter((c) => !latestRedemption(c.id, tab)).length;
  const audienceCount = getAudienceClients().length;
  const previewGeneral = renderMessage(campaignTemplate, "PROMO-7K2P", campaignOffer);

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

      {blocked && (
        <div className="alert alert-error" style={{ display: "flex", gap: 8, alignItems: "flex-start" }}>
          <AlertTriangle size={18} style={{ flexShrink: 0, marginTop: 2 }} />
          <div>
            <strong>Promotions paused</strong>
            <div style={{ marginTop: 4 }}>{blocked}</div>
            <div style={{ marginTop: 8 }}>
              <Link href="/pricing" style={{ color: "#991b1b", fontWeight: 600, textDecoration: "underline" }}>
                Choose a plan or top up
              </Link>
            </div>
          </div>
        </div>
      )}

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
        <button
          className={`promo-tab ${tab === "general" ? "active" : ""}`}
          onClick={() => setTab("general")}
        >
          📢 General Promo
        </button>
      </div>

      {tab !== "general" ? (
        <>
          <div className="dash-card">
            <div className="field-label">
              {label} message template — you can edit the full text
            </div>
            <textarea
              className="offer-input"
              style={{ minHeight: 96, resize: "vertical" }}
              value={templates[tab].replaceAll("{restaurant}", restaurantName)}
              onChange={(e) =>
                setTemplates((t) => ({ ...t, [tab]: e.target.value }))
              }
            />
            <p style={{ fontSize: 12, color: "var(--muted)" }}>
              Codes are generated automatically per customer. Keep {"{code}"} where you want it to
              appear — or Rekap will add it at the end. Restaurant:{" "}
              <strong>{restaurantName}</strong>
            </p>
          </div>

          {list.length > 0 && (
            <div
              className="dash-card"
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 12,
                flexWrap: "wrap",
              }}
            >
              <div style={{ fontSize: 14 }}>
                <strong>{pendingCount}</strong> of {list.length} {label} customer
                {list.length === 1 ? "" : "s"} waiting for a code
              </div>
              <button
                className="btn btn-primary"
                disabled={bulkWorking || pendingCount === 0 || !!blocked}
                onClick={generateAll}
              >
                <Gift size={16} />{" "}
                {bulkWorking
                  ? "Generating..."
                  : `Generate all ${label} codes (${pendingCount})`}
              </button>
            </div>
          )}

          {list.length === 0 ? (
            <div className="dash-card">
              <p style={{ fontSize: 14, color: "var(--muted)" }}>
                No customers in this group right now.
              </p>
            </div>
          ) : (
            list.map((c) => {
              const red = latestRedemption(c.id, tab);
              const previewCode = red?.code || makeCode(prefix);
              const previewMessage = renderMessage(templates[tab], previewCode);
              const isExpired =
                red?.expires_at && new Date(red.expires_at).getTime() < Date.now();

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
                      <div
                        style={{
                          background: "var(--bg-subtle)",
                          border: "1px solid var(--line)",
                          borderRadius: 10,
                          padding: 12,
                          marginTop: 8,
                          fontSize: 13,
                        }}
                      >
                        <div style={{ marginBottom: 8, display: "flex", justifyContent: "space-between" }}>
                          <span className="code-pill">{
