"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { supabase } from "../../lib/supabase";
import { ArrowLeft, MessageSquare, AlertTriangle } from "lucide-react";

type Survey = {
  id: string;
  client_id: string;
  status: string;
  rating: number | null;
  sent_at: string | null;
  created_at: string;
  clients?: {
    phone: string;
    dob_day: number | null;
    dob_month: number | null;
    dob_declined_until: string | null;
  };
};

const EMOJIS = [
  { value: 1, emoji: "😡", label: "Terrible" },
  { value: 2, emoji: "😕", label: "Bad" },
  { value: 3, emoji: "😐", label: "Okay" },
  { value: 4, emoji: "😊", label: "Good" },
  { value: 5, emoji: "🤩", label: "Great" },
];

export default function SurveysPage() {
  const router = useRouter();
  const [merchantId, setMerchantId] = useState<string | null>(null);
  const [surveys, setSurveys] = useState<Survey[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [dobInput, setDobInput] = useState<Record<string, string>>({});
  const [dobMessage, setDobMessage] = useState<Record<string, string>>({});

  async function loadSurveys(mid: string) {
    const { data, error } = await supabase
      .from("surveys")
      .select(
        "id, client_id, status, rating, sent_at, created_at, clients(phone, dob_day, dob_month, dob_declined_until)"
      )
      .eq("merchant_id", mid)
      .order("created_at", { ascending: false })
      .limit(30);
    if (!error && data) {
      setSurveys(data as unknown as Survey[]);
    }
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
        .select("id")
        .eq("user_id", session.session.user.id)
        .maybeSingle();
      if (!merchant) {
        router.push("/onboarding");
        return;
      }
      setMerchantId(merchant.id);
      await loadSurveys(merchant.id);
      setLoading(false);
    }
    init();
  }, [router]);

  async function handleReply(survey: Survey, rating: number) {
    if (!merchantId) return;
    setActiveId(survey.id);

    await supabase
      .from("surveys")
      .update({
        status: "answered",
        rating,
        replied_at: new Date().toISOString(),
      })
      .eq("id", survey.id);

    await supabase.from("messages").insert({
      merchant_id: merchantId,
      client_id: survey.client_id,
      direction: "inbound",
      body: `Emoji reply: ${rating}/5`,
      message_type: "survey",
    });

    if (rating >= 4 && !survey.clients?.dob_day) {
      await supabase.from("messages").insert({
        merchant_id: merchantId,
        client_id: survey.client_id,
        direction: "outbound",
        body: "Thanks! 🎉 Want a free birthday treat? Reply with your birthday as DD/MM (e.g. 14/03). Reply SKIP to skip.",
        message_type: "survey",
      });
    }

    if (rating <= 2) {
      await supabase.from("messages").insert({
        merchant_id: merchantId,
        client_id: survey.client_id,
        direction: "outbound",
        body: "Sorry to hear that. We want to make it right. Someone from the restaurant will reach out shortly.",
        message_type: "survey",
      });
    }

    await loadSurveys(merchantId);
    setActiveId(null);
  }

  async function handleDobSubmit(survey: Survey) {
    if (!merchantId) return;
    const raw = (dobInput[survey.id] || "").trim().toUpperCase();
    if (!raw) return;

    if (raw === "SKIP" || raw === "NO" || raw === "LATER") {
      const until = new Date();
      until.setDate(until.getDate() + 180);
      await supabase
        .from("clients")
        .update({ dob_declined_until: until.toISOString() })
        .eq("id", survey.client_id);

      await supabase.from("messages").insert({
        merchant_id: merchantId,
        client_id: survey.client_id,
        direction: "inbound",
        body: "SKIP",
        message_type: "survey",
      });

      setDobMessage((m) => ({ ...m, [survey.id]: "DOB skipped for 180 days." }));
      setDobInput((d) => ({ ...d, [survey.id]: "" }));
      await loadSurveys(merchantId);
      return;
    }

    const match = raw.match(/^(\d{1,2})[\/\-](\d{1,2})$/);
    if (!match) {
      setDobMessage((m) => ({ ...m, [survey.id]: "Invalid format. Use DD/MM e.g. 14/03" }));
      return;
    }

    const day = parseInt(match[1], 10);
    const month = parseInt(match[2], 10);
    if (day < 1 || day > 31 || month < 1 || month > 12) {
      setDobMessage((m) => ({ ...m, [survey.id]: "Invalid date. Use DD/MM e.g. 14/03" }));
      return;
    }

    await supabase
      .from("clients")
      .update({ dob_day: day, dob_month: month, dob_declined_until: null })
      .eq("id", survey.client_id);

    await supabase.from("messages").insert({
      merchant_id: merchantId,
      client_id: survey.client_id,
      direction: "inbound",
      body: `${day}/${month}`,
      message_type: "survey",
    });

    setDobMessage((m) => ({ ...m, [survey.id]: `Birthday saved: ${day}/${month} 🎂` }));
    setDobInput((d) => ({ ...d, [survey.id]: "" }));
    await loadSurveys(merchantId);
  }

  if (loading) {
    return (
      <div className="dash-shell">
        <p style={{ color: "var(--muted)" }}>Loading surveys...</p>
      </div>
    );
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

      {surveys.length === 0 ? (
        <div className="dash-card">
          <p style={{ fontSize: 14, color: "var(--muted)" }}>
            No surveys yet. Go to{" "}
            <Link href="/cashier" style={{ color: "var(--accent)", fontWeight: 600 }}>
              Cashier Capture
            </Link>{" "}
            and add a customer — a survey row will be created automatically.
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

            {s.status === "answered" && (s.rating || 0) >= 4 && (
              <div style={{ marginTop: 10 }}>
                {s.clients?.dob_day && s.clients?.dob_month ? (
                  <div className="dob-saved">
                    🎂 Birthday saved: {s.clients.dob_day}/{s.clients.dob_month}
                  </div>
                ) : (
                  <>
                    <p style={{ fontSize: 12, color: "var(--muted)" }}>
                      DOB request queued. Simulate customer reply:
                    </p>
                    <div className="dob-reply-row">
                      <input
                        className="text-input"
                        placeholder="DD/MM or SKIP"
                        value={dobInput[s.id] || ""}
                        onChange={(e) =>
                          setDobInput((d) => ({ ...d, [s.id]: e.target.value }))
                        }
                      />
                      <button
                        type="button"
                        className="btn btn-primary"
                        onClick={() => handleDobSubmit(s)}
                      >
                        Reply
                      </button>
                    </div>
                    {dobMessage[s.id] && (
                      <p style={{ fontSize: 12, color: "var(--muted)", marginTop: 6 }}>
                        {dobMessage[s.id]}
                      </p>
                    )}
                  </>
                )}
              </div>
            )}
          </div>
        ))
      )}
    </div>
  );
}
