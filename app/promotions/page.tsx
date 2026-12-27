"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { supabase } from "../../lib/supabase";
import { canSendMessage, deductOneCredit, blockedMessage } from "../../lib/credits";
import {
  ArrowLeft,
  Gift,
  CheckCircle2,
  AlertTriangle,
  Send,
  PenLine,
} from "lucide-react";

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

type OfferType =
  | "free_drink"
  | "free_dessert"
  | "discount_20"
  | "discount_30"
  | "bogo"
  | "custom";

const OFFER_OPTIONS: { id: OfferType; label: string; phrase: string }[] = [
  { id: "free_drink", label: "Free drink", phrase: "a free drink on your next visit" },
  { id: "free_dessert", label: "Free dessert", phrase: "a free dessert on your next visit" },
  { id: "discount_20", label: "20% off", phrase: "20% off your next meal" },
  { id: "discount_30", label: "30% off", phrase: "30% off your next meal" },
  { id: "bogo", label: "Buy 1 Get 1", phrase: "Buy 1 Get 1 on your next visit" },
  { id: "custom", label: "Custom offer", phrase: "" },
];

type CampaignIdea = {
  id: string;
  title: string;
  intro: string; // uses {restaurant} placeholder
};

const GENERAL_IDEAS: CampaignIdea[] = [
  {
    id: "christmas",
    title: "🎄 Christmas Special",
    intro: "Merry Christmas from {restaurant}! Celebrate with us this festive season —",
  },
  {
    id: "weekend",
    title: "🔥 Weekend Special",
    intro: "Weekend Special at {restaurant}! This Saturday & Sunday only —",
  },
  {
    id: "monthend",
    title: "🗓️ Month End Special",
    intro: "Month End Special at {restaurant}! Treat yourself before month end —",
  },
  {
    id: "chips",
    title: "🍟 Fresh Chips Special",
    intro: "Fresh Chips Special at {restaurant}! Hot, crispy chips this week only —",
  },
  {
    id: "bogo",
    title: "🍔 Buy 1 Get 1",
    intro: "Buy 1 Get 1 at {restaurant}! Available today and tomorrow —",
  },
  {
    id: "students",
    title: "🎓 Students Special",
    intro: "Students Special at {restaurant}! Show your student card to enjoy —",
  },
  {
    id: "custom",
    title: "✏️ Custom Campaign",
    intro: "",
  },
];

function makeCode(prefix: string) {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let out = "";
  for (let i = 0; i < 4; i++) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return `${prefix}-${out}`;
}

export default function PromotionsPage() {
  const router = useRouter();
  const [merchantId, setMerchantId] = useState<string | null>(null);
  const [restaurantName, setRestaurantName] = useState("Our Restaurant");
  const [tab, setTab] = useState<Tab>("welcome");
  const [clients, setClients] = useState<ClientRow[]>([]);
  const [redemptions, setRedemptions] = useState<Redemption[]>([]);
  const [loading, setLoading] = useState(true);
  const [workingId, setWorkingId] = useState<string | null>(null);
  const [bulkWorking, setBulkWorking] = useState(false);
  const [blocked, setBlocked] = useState<string | null>(null);

  // Questionnaire state (lifecycle tabs)
  const [offerType, setOfferType] = useState<OfferType>("free_drink");
  const [customOffer, setCustomOffer] = useState("");
  const [validityDays, setValidityDays] = useState(7);

  // General campaign state
  const [generalIdea, setGeneralIdea] = useState<CampaignIdea>(GENERAL_IDEAS[0]);
  const [customGeneralIntro, setCustomGeneralIntro] = useState("");
  const [generalOfferType, setGeneralOfferType] = useState<OfferType>("free_drink");
  const [generalCustomOffer, setGeneralCustomOffer] = useState("");
  const [generalValidity, setGeneralValidity] = useState(7);
  const [generalAudience, setGeneralAudience] = useState<Audience>("all");
  const [generalSending, setGeneralSending] = useState(false);
  const [generalDone, setGeneralDone] = useState<string | null>(null);

  async function checkCredits(mid: string) {
    const res = await canSendMessage(mid);
    if (res.allowed === false && "reason" in res) {
      setBlocked(blockedMessage(res.reason));
    } else {
      setBlocked(null);
    }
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
      await loadData(merchant.id, merchant.name);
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

  function phraseFor(type: OfferType, custom: string): string {
    if (type === "custom") return custom.trim() || "a special offer";
    return OFFER_OPTIONS.find((o) => o.id === type)?.phrase || "a special offer";
  }

  function resolvedGeneralIntro(): string {
    if (generalIdea.id === "custom") {
      const raw = customGeneralIntro.trim();
      if (!raw) return `Special offer at ${restaurantName}!`;
      // add trailing separator if missing
      const cleaned = raw.replaceAll("{restaurant}", restaurantName);
      return /[—\-:!?]$/.test(cleaned) ? cleaned : `${cleaned} —`;
    }
    return generalIdea.intro.replaceAll("{restaurant}", restaurantName);
  }

  function buildMessage(opts: {
    tab: Tab;
    offerPhrase: string;
    validityDays: number;
    code: string;
    generalIntro?: string;
  }): string {
    const { offerPhrase, validityDays, code, generalIntro } = opts;
    const r = restaurantName;

    if (opts.tab === "birthday") {
      return `🎂 Happy Birthday from ${r}! Come in for ${offerPhrase}. Valid for ${validityDays} days. Show this code: ${code}`;
    }
    if (opts.tab === "winback") {
      return `💌 We miss you at ${r}! Come back and enjoy ${offerPhrase}. Valid for ${validityDays} days. Show this code: ${code}`;
    }
    if (opts.tab === "welcome") {
      return `🆕 Welcome to ${r}! Thanks for visiting us. Enjoy ${offerPhrase} — valid for ${validityDays} days. Show this code: ${code}`;
    }
    // general
    const intro = generalIntro || `Special offer at ${r}!`;
    return `${intro} enjoy ${offerPhrase}. Valid for ${validityDays} days. Show this code: ${code}`;
  }

  async function sendPromo(client: ClientRow) {
    if (!merchantId || tab === "general") return;

    const check = await canSendMessage(merchantId);
    if (check.allowed === false && "reason" in check) {
      setBlocked(blockedMessage(check.reason));
      return;
    }

    setWorkingId(client.id);

    const code = makeCode(prefix);
    const fullMessage = buildMessage({
      tab,
      offerPhrase: phraseFor(offerType, customOffer),
      validityDays,
      code,
    });
    const expiresAt = new Date(
      Date.now() + validityDays * 24 * 60 * 60 * 1000
    ).toISOString();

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
    const expiresAt = new Date(
      Date.now() + validityDays * 24 * 60 * 60 * 1000
    ).toISOString();

    for (const client of pending) {
      const check = await canSendMessage(merchantId);
      if (check.allowed === false && "reason" in check) {
        setBlocked(blockedMessage(check.reason));
        break;
      }

      const code = makeCode(prefix);
      const fullMessage = buildMessage({
        tab,
        offerPhrase: phraseFor(offerType, customOffer),
        validityDays,
        code,
      });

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
    if (generalAudience === "all") return clients;
    if (generalAudience === "returning")
      return clients.filter((c) => c.visit_count > 1);
    if (generalAudience === "new")
      return clients.filter((c) => c.visit_count === 1);
    if (generalAudience === "lapsed") return winbackClients;
    return clients;
  }

  async function sendGeneralCampaign() {
    if (!merchantId) return;
    const audience = getAudienceClients();
    if (audience.length === 0) return;

    if (generalIdea.id === "custom" && !customGeneralIntro.trim()) {
      setGeneralDone(null);
      return;
    }

    setGeneralSending(true);
    setGeneralDone(null);

    const promoType = `general_${Date.now()}`;
    const expiresAt = new Date(
      Date.now() + generalValidity * 24 * 60 * 60 * 1000
    ).toISOString();
    const intro = resolvedGeneralIntro();

    let sent = 0;
    let stopped = false;

    for (const client of audience) {
      const check = await canSendMessage(merchantId);
      if (check.allowed === false && "reason" in check) {
        setBlocked(blockedMessage(check.reason));
        stopped = true;
        break;
      }

      const code = makeCode("PROMO");
      const fullMessage = buildMessage({
        tab: "general",
        offerPhrase: phraseFor(generalOfferType, generalCustomOffer),
        validityDays: generalValidity,
        code,
        generalIntro: intro,
      });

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

    setGeneralDone(
      stopped
        ? `Sent to ${sent} customer${sent === 1 ? "" : "s"}, then paused — out of credits.`
        : `Sent to ${sent} customer${sent === 1 ? "" : "s"}.`
    );
    setGeneralSending(false);
    await loadData(merchantId, restaurantName);
    await checkCredits(merchantId);
  }

  if (loading) {
    return (
      <div className="promo-container">
        <p style={{ color: "var(--muted)" }}>Loading promotions...</p>
      </div>
    );
  }

  const pendingCount = list.filter((c) => !latestRedemption(c.id, tab)).length;
  const audienceCount = getAudienceClients().length;

  const activeOfferType = tab === "general" ? generalOfferType : offerType;
  const setActiveOfferType = tab === "general" ? setGeneralOfferType : setOfferType;
  const activeCustom = tab === "general" ? generalCustomOffer : customOffer;
  const setActiveCustom = tab === "general" ? setGeneralCustomOffer : setCustomOffer;
  const activeValidity = tab === "general" ? generalValidity : validityDays;
  const setActiveValidity = tab === "general" ? setGeneralValidity : setValidityDays;

  const previewMessage = buildMessage({
    tab: tab,
    offerPhrase: phraseFor(activeOfferType, activeCustom),
    validityDays: activeValidity,
    code: `${prefix}-7K2P`,
    generalIntro: tab === "general" ? resolvedGeneralIntro() : undefined,
  });

  const customIntroMissing =
    tab === "general" && generalIdea.id === "custom" && !customGeneralIntro.trim();

  return (
    <div className="promo-container">
      <div className="dash-top">
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <Link href="/dashboard" className="btn btn-outline" style={{ padding: "8px 12px" }}>
            <ArrowLeft size={16} /> Dashboard
          </Link>
          <span className="dash-title">Promotions</span>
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

      {/* Tabs */}
      <div className="promo-tab-row">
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
          📢 General
        </button>
      </div>

      {/* GENERAL — pick idea */}
      {tab === "general" && (
        <div className="q-card">
          <div className="q-label">Campaign type</div>
          <div className="q-hint">Pick a ready-made campaign idea or write your own.</div>
          <div className="promo-tab-row" style={{ marginBottom: 8 }}>
            {GENERAL_IDEAS.map((idea) => (
              <button
                key={idea.id}
                type="button"
                className={`promo-tab ${generalIdea.id === idea.id ? "active" : ""}`}
                onClick={() => setGeneralIdea(idea)}
              >
                {idea.title}
              </button>
            ))}
          </div>

          {generalIdea.id === "custom" && (
            <>
              <div className="q-label" style={{ marginTop: 10 }}>
                <PenLine size={14} style={{ verticalAlign: "middle", marginRight: 6 }} />
                Custom campaign intro
              </div>
              <div className="q-hint">
                Write the first sentence. Use {"{restaurant}"} to insert your restaurant name.
                We'll append the offer, validity, and code automatically.
              </div>
              <input
                className="text-input"
                placeholder="e.g. Rugby Match Special at {restaurant}! Watch the game with us —"
                value={customGeneralIntro}
                onChange={(e) => setCustomGeneralIntro(e.target.value)}
              />
            </>
          )}
        </div>
      )}

      {/* QUESTION: WHAT DO YOU OFFER */}
      <div className="q-card">
        <div className="q-label">What do you offer?</div>
        <div className="q-hint">
          We'll write the full message for you — no typing needed.
        </div>
        <div className="offer-grid">
          {OFFER_OPTIONS.map((o) => (
            <button
              key={o.id}
              type="button"
              className={`offer-option ${activeOfferType === o.id ? "selected" : ""}`}
              onClick={() => setActiveOfferType(o.id)}
            >
              {o.label}
            </button>
          ))}
        </div>
        {activeOfferType === "custom" && (
          <input
            className="text-input"
            style={{ marginTop: 10 }}
            placeholder="e.g. a free coffee with breakfast"
            value={activeCustom}
            onChange={(e) => setActiveCustom(e.target.value)}
          />
        )}
      </div>

      {/* QUESTION: HOW LONG IS IT VALID */}
      <div className="q-card">
        <div className="q-label">How long is it valid?</div>
        <div className="validity-row">
          {[7, 14, 30].map((d) => (
            <button
              key={d}
              type="button"
              className={`validity-pill ${activeValidity === d ? "selected" : ""}`}
              onClick={() => setActiveValidity(d)}
            >
              {d} days
            </button>
          ))}
        </div>
      </div>

      {/* AUTO-GENERATED MESSAGE PREVIEW */}
      <div className="q-card">
        <div className="q-label">Generated message</div>
        <div className="q-hint">
          {customIntroMissing
            ? "Fill the custom campaign intro above to see the preview."
            : "This is exactly what your customer will receive. Rekap adds a unique code per person."}
        </div>
        <div className="generated-preview" style={{ opacity: customIntroMissing ? 0.4 : 1 }}>
          {previewMessage}
        </div>
      </div>

      {/* SEND TO WHOM (general only) */}
      {tab === "general" && (
        <div className="q-card">
          <div className="q-label">Send to which customers?</div>
          <div className="promo-tab-row" style={{ marginTop: 6, marginBottom: 0 }}>
            {(
              [
                { id: "all", label: `All (${clients.length})` },
                { id: "returning", label: `Returning (${clients.filter((c) => c.visit_count > 1).length})` },
                { id: "new", label: `New (${welcomeClients.length})` },
                { id: "lapsed", label: `Lapsed (${winbackClients.length})` },
              ] as { id: Audience; label: string }[]
            ).map((a) => (
              <button
                key={a.id}
                type="button"
                className={`promo-tab ${generalAudience === a.id ? "active" : ""}`}
                onClick={() => setGeneralAudience(a.id)}
              >
                {a.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* SEND ACTION */}
      {tab === "general" ? (
        <div className="q-card">
          <button
            className="btn btn-primary btn-block"
            disabled={generalSending || audienceCount === 0 || !!blocked || customIntroMissing}
            onClick={sendGeneralCampaign}
          >
            <Send size={16} />{" "}
            {generalSending
              ? "Sending..."
              : `Send to ${audienceCount} customer${audienceCount === 1 ? "" : "s"}`}
          </button>
          {generalDone && (
            <div className="alert alert-success" style={{ marginTop: 12 }}>
              {generalDone}
            </div>
          )}
        </div>
      ) : (
        <>
          {list.length > 0 && (
            <div className="q-card">
              <div style={{ fontSize: 14, marginBottom: 10 }}>
                <strong>{pendingCount}</strong> of {list.length} {label} customer
                {list.length === 1 ? "" : "s"} waiting for a code
              </div>
              <button
                className="btn btn-primary btn-block"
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
            <div className="q-card">
              <p style={{ fontSize: 14, color: "var(--muted)" }}>
                No customers in this group right now.
              </p>
            </div>
          ) : (
            list.map((c) => {
              const red = latestRedemption(c.id, tab);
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
                          <span className="code-pill">{red.code}</span>
                          {red.expires_at && (
                            <span style={{ fontSize: 11, color: "var(--muted)" }}>
                              {isExpired ? "Expired " : "Expires "}
                              {new Date(red.expires_at).toLocaleDateString()}
                            </span>
                          )}
                        </div>
                        <p>{red.offer_text}</p>
                      </div>
                      <div className="promo-actions">
                        {red.redeemed_at ? (
                          <span
                            className="rating-badge rating-good"
                            style={{ display: "inline-flex", alignItems: "center", gap: 4 }}
                          >
                            <CheckCircle2 size={13} /> Redeemed
                          </span>
                        ) : isExpired ? (
                          <span className="rating-badge rating-bad">Expired</span>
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
                        disabled={workingId === c.id || !!blocked}
                        onClick={() => sendPromo(c)}
                      >
                        <Gift size={15} />{" "}
                        {workingId === c.id ? "Generating..." : `Send ${label} offer`}
                      </button>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </>
      )}

      {/* RECENT GENERAL CODES */}
      {tab === "general" &&
        redemptions.filter((r) => r.promotion_type.startsWith("general_")).length > 0 && (
          <div className="q-card">
            <div className="q-label">Recent general promo codes</div>
            {redemptions
              .filter((r) => r.promotion_type.startsWith("general_"))
              .slice(0, 20)
              .map((r) => {
                const client = clients.find((c) => c.id === r.client_id);
                const isExpired =
                  r.expires_at && new Date(r.expires_at).getTime() < Date.now();
                return (
                  <div key={r.id} className="promo-card">
                    <div className="promo-header">
                      <span className="promo-phone">{client?.phone || "Client"}</span>
                      <span style={{ fontSize: 11, color: "var(--muted)" }}>
                        {r.expires_at &&
                          `${isExpired ? "Expired" : "Expires"} ${new Date(
                            r.expires_at
                          ).toLocaleDateString()}`}
                      </span>
                    </div>
                    <div style={{ marginTop: 6 }}>
                      <span className="code-pill">{r.code}</span>
                    </div>
                    <p style={{ fontSize: 12, color: "var(--muted)", marginTop: 6 }}>
                      {r.offer_text}
                    </p>
                    <div className="promo-actions">
                      {r.redeemed_at ? (
                        <span
                          className="rating-badge rating-good"
                          style={{ display: "inline-flex", alignItems: "center", gap: 4 }}
                        >
                          <CheckCircle2 size={13} /> Redeemed
                        </span>
                      ) : isExpired ? (
                        <span className="rating-badge rating-bad">Expired</span>
                      ) : (
                        <button
                          className="btn btn-primary"
                          onClick={() => markRedeemed(r)}
                        >
                          Mark redeemed
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
          </div>
        )}
    </div>
  );
}
