"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { supabase } from "../../lib/supabase";
import { ArrowLeft, MessageSquare, Send, Inbox, Filter } from "lucide-react";

type MessageRow = {
  id: string;
  client_id: string | null;
  direction: string;
  body: string;
  message_type: string;
  created_at: string;
  clients?: { phone: string } | null;
};

type FilterType = "all" | "outbound" | "inbound" | "survey" | "marketing";

export default function MessagesPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [messages, setMessages] = useState<MessageRow[]>([]);
  const [filter, setFilter] = useState<FilterType>("all");
  const [restaurantName, setRestaurantName] = useState("");

  async function loadMessages(mid: string) {
    const { data } = await supabase
      .from("messages")
      .select("id, client_id, direction, body, message_type, created_at, clients(phone)")
      .eq("merchant_id", mid)
      .order("created_at", { ascending: false })
      .limit(100);

    if (data) setMessages(data as unknown as MessageRow[]);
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
      setRestaurantName(merchant.name);
      await loadMessages(merchant.id);
      setLoading(false);
    }
    init();
  }, [router]);

  const filtered = messages.filter((m) => {
    if (filter === "all") return true;
    if (filter === "outbound") return m.direction === "outbound";
    if (filter === "inbound") return m.direction === "inbound";
    if (filter === "survey") return m.message_type === "survey";
    if (filter === "marketing") return m.message_type === "marketing";
    return true;
  });

  if (loading) {
    return (
      <div className="dash-shell">
        <p style={{ color: "var(--muted)" }}>Loading messages...</p>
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
          <div>
            <div className="dash-title">Rekap · Messages</div>
            <div style={{ fontSize: 12, color: "var(--muted)" }}>{restaurantName}</div>
          </div>
        </div>
      </div>

      <div className="promo-tabs">
        {(
          [
            { id: "all", label: `All (${messages.length})` },
            { id: "outbound", label: "Sent" },
            { id: "inbound", label: "Replies" },
            { id: "survey", label: "Surveys" },
            { id: "marketing", label: "Promotions" },
          ] as { id: FilterType; label: string }[]
        ).map((f) => (
          <button
            key={f.id}
            className={`promo-tab ${filter === f.id ? "active" : ""}`}
            onClick={() => setFilter(f.id)}
          >
            {f.label}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="dash-card">
          <p style={{ fontSize: 14, color: "var(--muted)" }}>
            No messages in this view yet. Capture a customer or send a promotion to see messages here.
          </p>
        </div>
      ) : (
        filtered.map((m) => {
          const isInbound = m.direction === "inbound";
          const isMarketing = m.message_type === "marketing";
          return (
            <div key={m.id} className={`msg-row ${isInbound ? "inbound" : ""}`}>
              <div className="msg-meta">
                <span style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                  {isInbound ? (
                    <Inbox size={14} color="var(--accent)" />
                  ) : (
                    <Send size={14} color="var(--muted)" />
                  )}
                  <span className="msg-phone">{m.clients?.phone || "Unknown client"}</span>
                  <span className={`msg-badge ${isInbound ? "msg-badge-in" : "msg-badge-out"}`}>
                    {isInbound ? "Reply" : "Sent"}
                  </span>
                  {isMarketing && <span className="msg-badge msg-badge-marketing">Promotion</span>}
                  {m.message_type === "survey" && (
                    <span className="msg-badge" style={{ background: "var(--bg-subtle)", color: "var(--muted)", border: "1px solid var(--line)" }}>
                      Survey
                    </span>
                  )}
                </span>
                <span>{new Date(m.created_at).toLocaleString()}</span>
              </div>
              <div className="msg-body">{m.body}</div>
            </div>
          );
        })
      )}
    </div>
  );
}
