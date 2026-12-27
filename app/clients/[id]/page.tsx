"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { supabase } from "../../../lib/supabase";
import {
  ArrowLeft,
  Phone,
  Calendar,
  Star,
  Gift,
  CheckCircle2,
  Clock,
  XCircle,
} from "lucide-react";

type ClientDetail = {
  id: string;
  phone: string;
  visit_count: number;
  last_visit_at: string | null;
  created_at: string;
  dob_day: number | null;
  dob_month: number | null;
  dob_declined_until: string | null;
  consent: boolean;
  opt_out: boolean;
};

type Survey = {
  id: string;
  rating: number | null;
  status: string;
  created_at: string;
  replied_at: string | null;
};

type Redemption = {
  id: string;
  promotion_type: string;
  code: string;
  offer_text: string | null;
  sent_at: string;
  redeemed_at: string | null;
  expires_at: string | null;
};

const EMOJIS: Record<number, string> = {
  1: "😡",
  2: "😕",
  3: "😐",
  4: "😊",
  5: "🤩",
};

export default function ClientDetailPage() {
  const params = useParams();
  const router = useRouter();
  const clientId = params.id as string;

  const [loading, setLoading] = useState(true);
  const [client, setClient] = useState<ClientDetail | null>(null);
  const [surveys, setSurveys] = useState<Survey[]>([]);
  const [redemptions, setRedemptions] = useState<Redemption[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function init() {
      const { data: session } = await supabase.auth.getSession();
      if (!session.session) {
        router.push("/login");
        return;
      }
      const { data: merchant } = await supabase
        .from("merchants")
        .select("id")
        .eq("user_id", session.session.user.id)
        .maybeSingle();
      if (!merchant) {
        router.push("/onboarding");
        return;
      }

      const { data: clientData, error: clientErr } = await supabase
        .from("clients")
        .select(
          "id, phone, visit_count, last_visit_at, created_at, dob_day, dob_month, dob_declined_until, consent, opt_out"
        )
        .eq("id", clientId)
        .eq("merchant_id", merchant.id)
        .maybeSingle();

      if (clientErr || !clientData) {
        setError("Customer not found.");
        setLoading(false);
        return;
      }

      setClient(clientData as ClientDetail);

      const { data: surveyData } = await supabase
        .from("surveys")
        .select("id, rating, status, created_at, replied_at")
        .eq("client_id", clientId)
        .eq("merchant_id", merchant.id)
        .order("created_at", { ascending: false });
      setSurveys((surveyData || []) as Survey[]);

      const { data: redemptionData } = await supabase
        .from("redemptions")
        .select("id, promotion_type, code, offer_text, sent_at, redeemed_at, expires_at")
        .eq("client_id", clientId)
        .eq("merchant_id", merchant.id)
        .order("sent_at", { ascending: false });
      setRedemptions((redemptionData || []) as Redemption[]);

      setLoading(false);
    }
    init();
  }, [clientId, router]);

  if (loading) {
    return (
      <div className="dash-shell">
        <p style={{ color: "var(--muted)" }}>Loading customer...</p>
      </div>
    );
  }

  if (error || !client) {
    return (
      <div className="dash-shell">
        <div className="dash-top">
          <Link href="/dashboard" className="btn btn-outline" style={{ padding: "8px 12px" }}>
            <ArrowLeft size={16} /> Dashboard
          </Link>
        </div>
        <div className="dash-card">
          <p style={{ color: "var(--muted)" }}>{error || "Customer not found."}</p>
        </div>
      </div>
    );
  }

  const ninetyDaysAgo = Date.now() - 90 * 24 * 60 * 60 * 1000;
  const isLapsed =
    client.last_visit_at && new Date(client.last_visit_at).getTime() < ninetyDaysAgo;

  const rated = surveys.filter((s) => s.rating !== null);
  const avgRating =
    rated.length > 0
      ? rated.reduce((a, b) => a + (b.rating || 0), 0) / rated.length
      : 0;

  return (
    <div className="dash-shell">
      <div className="dash-top">
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <Link href="/dashboard" className="btn btn-outline" style={{ padding: "8px 12px" }}>
            <ArrowLeft size={16} /> Dashboard
          </Link>
          <span className="dash-title">Customer profile</span>
        </div>
      </div>

      <div className="dash-card">
        <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 12 }}>
          <Phone size={20} color="var(--accent)" />
          <div style={{ fontSize: 22, fontWeight: 600 }}>{client.phone}</div>
          {isLapsed ? (
            <span className="tag tag-lapsed">Lapsed</span>
          ) : client.visit_count > 1 ? (
            <span className="tag tag-returning">Returning</span>
          ) : (
            <span className="tag tag-new">New</span>
          )}
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
          <div className="stat-card">
            <div className="stat-label">Visits</div>
            <div className="stat-value">{client.visit_count}</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Avg rating</div>
            <div className="stat-value">
              {avgRating > 0 ? avgRating.toFixed(1) : "—"}
            </div>
          </div>
        </div>

        <div style={{ marginTop: 16, fontSize: 13, color: "var(--muted)" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 6 }}>
            <Calendar size={14} /> First seen:{" "}
            {new Date(client.created_at).toLocaleDateString()}
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 6 }}>
            <Clock size={14} /> Last visit:{" "}
            {client.last_visit_at
              ? new Date(client.last_visit_at).toLocaleString()
              : "—"}
          </div>
          {client.dob_day && client.dob_month && (
            <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 6 }}>
              🎂 Birthday: {client.dob_day}/{client.dob_month}
            </div>
          )}
          <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
            {client.opt_out ? (
              <span style={{ color: "var(--danger)" }}>
                <XCircle size={14} style={{ verticalAlign: "middle", marginRight: 4 }} />
                Opted out — will not receive messages
              </span>
            ) : client.consent ? (
              <span style={{ color: "var(--success)" }}>
                <CheckCircle2 size={14} style={{ verticalAlign: "middle", marginRight: 4 }} />
                Consent on record
              </span>
            ) : (
              <span style={{ color: "var(--warning)" }}>No consent recorded</span>
            )}
          </div>
        </div>
      </div>

      <div className="dash-card">
        <div className="dash-card-header">
          <span className="dash-card-title">
            <Star size={16} style={{ verticalAlign: "middle", marginRight: 6, color: "var(--accent)" }} />
            Survey history ({surveys.length})
          </span>
        </div>
        {surveys.length === 0 ? (
          <p style={{ fontSize: 14, color: "var(--muted)" }}>No surveys yet.</p>
        ) : (
          surveys.map((s) => (
            <div key={s.id} className="survey-row" style={{ marginTop: 8 }}>
              <div className="survey-meta">
                <span>{new Date(s.created_at).toLocaleString()}</span>
                {s.rating !== null ? (
                  <span
                    className={`rating-badge ${
                      s.rating >= 4
                        ? "rating-good"
                        : s.rating === 3
                        ? "rating-mid"
                        : "rating-bad"
                    }`}
                  >
                    {s.rating}/5 {EMOJIS[s.rating] || ""}
                  </span>
                ) : (
                  <span className="rating-badge rating-pending">Pending</span>
                )}
              </div>
            </div>
          ))
        )}
      </div>

      <div className="dash-card">
        <div className="dash-card-header">
          <span className="dash-card-title">
            <Gift size={16} style={{ verticalAlign: "middle", marginRight: 6, color: "var(--accent)" }} />
            Promotions ({redemptions.length})
          </span>
        </div>
        {redemptions.length === 0 ? (
          <p style={{ fontSize: 14, color: "var(--muted)" }}>No promotions sent yet.</p>
        ) : (
          redemptions.map((r) => {
            const isExpired =
              r.expires_at && new Date(r.expires_at).getTime() < Date.now();
            return (
              <div key={r.id} className="promo-card">
                <div className="promo-header">
                  <span className="code-pill">{r.code}</span>
                  <span style={{ fontSize: 11, color: "var(--muted)" }}>
                    {r.promotion_type.replace("_", " ")}
                  </span>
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
                    <span className="rating-badge rating-pending">Active</span>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
