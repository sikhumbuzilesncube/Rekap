"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "../../lib/supabase";
import { ArrowLeft, MessageSquare, AlertTriangle, Send } from "lucide-react";

type Survey = {
  id: string;
  client_id: string;
  status: string;
  rating: number | null;
  sent_at: string | null;
  created_at: string;
  clients?: { phone: string; dob_day: number | null; dob_month: number | null };
};

const EMOJIS = [
  { value: 1, emoji: "😡", label: "Terrible" },
  { value: 2, emoji: "😕", label: "Bad" },
  { value: 3, emoji: "😐", label: "Okay" },
  { value: 4, emoji: "😊", label: "Good" },
  { value: 5, emoji: "🤩", label: "Great" },
];

export default function SurveysPage() {
  const [surveys, setSurveys] = useState<Survey[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeId, setActiveId] = useState<string | null>(null);

  async function loadSurveys() {
    setLoading(true);
    const { data, error } = await supabase
      .from("surveys")
      .select("id, client_id, status, rating, sent_at, created_at, clients(phone, dob_day, dob_month)")
      .order("created_at", { ascending: false })
      .limit(30);
    if (!error && data) {
      setSurveys(data as unknown as Survey[]);
    }
    setLoading(false);
  }

  useEffect(() => {
    loadSurveys();
  }, []);

  async function handleReply(survey: Survey, rating: number) {
    setActiveId(survey.id);

    // 1. Update survey with emoji rating
    await supabase
      .from("surveys")
      .update({
        status: "answered",
        rating,
        replied_at: new Date().toISOString(),
      })
      .eq("id", survey.id);

    // 2. Log inbound message
    await supabase.from("messages").insert({
      merchant_id: (await getMerchantId())!,
      client_id: survey.client_id,
      direction: "inbound",
      body: `Emoji reply: ${rating}/5`,
      message_type: "survey",
    });

    // 3. If positive (4 or 5) and no DOB -> send simulated DOB question
    if (rating >= 4) {
      const client = survey.clients;
      if (!client?.dob_day) {
        await supabase.from("messages").insert({
          merchant_id: (await getMerchantId())!,
          client_id: survey.client_id,
          direction: "outbound",
          body: "Thanks! 🎉 Want a free birthday treat? Reply with your birthday as DD/MM (e.g. 14/03). Reply SKIP to skip.",
          message_type: "survey",
        });
      }
    }

    // 4. If negative (1 or 2) -> send apology + alert style log
    if (rating <= 2) {
      await supabase.from("messages").insert({
        merchant_id: (await getMerchantId())!,
        client_id: survey.client_id,
        direction: "outbound",
        body: "Sorry to hear that. We want to make it right. Someone from the restaurant will reach out shortly.",
        message_type: "survey",
      });
    }

    await loadSurveys();
    setActiveId(null);
  }

  async function getMerchantId() {
    const { data } = await supabase.from("merchants").select("id").limit(1).single();
    return data?.id;
  }

  return (
    <div className="dash-shell">
      <div className="dash-top">
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <Link href="/dashboard" className="btn btn-outline" style={{ padding: "8px 12px" }}>
            <ArrowLeft size={16} /> Dashboard
          </Link>
          <span className="dash-title">Rekap · Surveys</span>
        </div>
        <span style={{ fontSize: 12, color: "var(--muted)" }}>
          Simulated WhatsApp inbox
        </span>
      </div>

      {loading ? (
        <p style={{ color: "var(--muted)" }}>Loading surveys...</p>
      ) : surveys.length === 0 ? (
        <div className="dash-card">
          <p style={{ fontSize: 14, color: "var(--muted)" }}>
            No surveys yet. Go to <Link href="/cashier" style={{ color: "var(--accent)", fontWeight: 600 }}>Cashier Capture</Link> and add a customer — a survey row will be created automatically.
          </p>
        </div>
      ) : (
        surveys.map((s) => (
          <div key={s.id} className="survey-row">
            <div className="survey-meta">
              <span style={{ display: "flex", alignItems: "center", gap: 6 }}>
                <MessageSquare size={14} /> WhatsApp Survey
              </span>
              <span>{new Date(s.created_at).toLocaleString()}</span>
            </div>

            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span className="survey-phone">{s.clients?.phone || "Unknown phone"}</span>
              {s.status === "answered" ? (
                <span
                  className={`rating-badge ${
                    (s.rating || 0) >= 4
                      ? "rating-good"
                      : (s.rating || 0) === 3
                      ? "rating-mid"
                      : "rating-bad"
                  }`}
                >
                  {s.rating}/5 {EMOJIS.find((e) => e.value === s.rating)?.emoji}
                </span>
              ) : (
                <span className="rating-badge rating-pending">Awaiting reply</span>
              )}
            </div>

            {s.status !== "answered" && (
              <div style={{ marginTop: 10 }}>
                <p style={{ fontSize: 13, color: "var(--muted)" }}>
                  Simulate customer tapping an emoji reply:
                </p>
                <div className="emoji-row">
                  {EMOJIS.map((e) => (
                    <button
                      key={e.value}
                      type="button"
                      className="emoji-btn"
                      disabled={activeId === s.id}
                      onClick={() => handleReply(s, e.value)}
                      title={e.label}
                    >
                      {e.emoji}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {s.status === "answered" && (s.rating || 0) <= 2 && (
              <div
                className="alert alert-error"
                style={{ marginTop: 10, marginBottom: 0, display: "flex", gap: 8, alignItems: "center" }}
              >
                <AlertTriangle size={16} /> Negative alert — manager should call this client.
              </div>
            )}

            {s.status === "answered" && (s.rating || 0) >= 4 && !s.clients?.dob_day && (
              <p style={{ fontSize: 12, color: "var(--muted)", marginTop: 8 }}>
                DOB request queued to customer (reply DD/MM or SKIP).
              </p>
            )}
          </div>
        ))
      )}
    </div>
  );
}
