"use client";

import { useEffect, useState } from "react";
import { supabase } from "../../lib/supabase";
import { ArrowLeft, Phone, CheckCircle2, UserPlus } from "lucide-react";
import Link from "next/link";

type RecentClient = {
  id: string;
  phone: string;
  visit_count: number;
  created_at: string;
};

export default function CashierPage() {
  const [phone, setPhone] = useState("");
  const [consent, setConsent] = useState(true);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [recent, setRecent] = useState<RecentClient[]>([]);

  async function getMerchantId() {
    const { data } = await supabase.from("merchants").select("id").limit(1).single();
    return data?.id;
  }

  async function loadRecent() {
    const merchantId = await getMerchantId();
    if (!merchantId) return;
    const { data } = await supabase
      .from("clients")
      .select("id, phone, visit_count, created_at")
      .eq("merchant_id", merchantId)
      .order("created_at", { ascending: false })
      .limit(5);
    if (data) setRecent(data);
  }

  useEffect(() => {
    loadRecent();
  }, []);

  async function handleCapture(e: React.FormEvent) {
    e.preventDefault();
    setMessage(null);

    const cleanPhone = phone.replace(/\s+/g, "");
    if (!/^07\d{8}$/.test(cleanPhone)) {
      setMessage({ type: "error", text: "Enter a valid Zimbabwe number (e.g. 0771234567)." });
      return;
    }
    if (!consent) {
      setMessage({ type: "error", text: "Customer consent is required to save." });
      return;
    }

    setLoading(true);
    try {
      const merchantId = await getMerchantId();
      if (!merchantId) {
        setMessage({ type: "error", text: "No restaurant found. Please create a merchant first." });
        setLoading(false);
        return;
      }

      const { data: existing } = await supabase
        .from("clients")
        .select("id, visit_count")
        .eq("merchant_id", merchantId)
        .eq("phone", cleanPhone)
        .maybeSingle();

      let clientId = existing?.id;

      if (existing) {
        await supabase
          .from("clients")
          .update({
            visit_count: (existing.visit_count || 0) + 1,
            last_visit_at: new Date().toISOString(),
          })
          .eq("id", existing.id);
      } else {
        const { data: inserted, error: insertError } = await supabase
          .from("clients")
          .insert({
            merchant_id: merchantId,
            phone: cleanPhone,
            consent: true,
            visit_count: 1,
            last_visit_at: new Date().toISOString(),
          })
          .select("id")
          .single();

        if (insertError) throw insertError;
        clientId = inserted.id;
      }

      // Log the visit and get its ID
      const { data: visitRow } = await supabase
        .from("visits")
        .insert({
          merchant_id: merchantId,
          client_id: clientId,
        })
        .select("id")
        .single();

      // Queue the survey row automatically
      if (visitRow) {
        await supabase.from("surveys").insert({
          merchant_id: merchantId,
          client_id: clientId,
          visit_id: visitRow.id,
          status: "pending",
        });
      }

      setMessage({
        type: "success",
        text: existing ? "Welcome back! Visit logged." : "New client captured. Survey queued.",
      });
      setPhone("");
      loadRecent();
    } catch (err: any) {
      setMessage({ type: "error", text: err?.message || "Something went wrong." });
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="cashier-shell">
      <div className="cashier-top">
        <Link href="/" className="btn btn-outline" style={{ padding: "8px 12px" }}>
          <ArrowLeft size={16} /> Home
        </Link>
        <span className="cashier-title">Rekap · Cashier</span>
        <span style={{ width: 40 }} />
      </div>

      {message && (
        <div className={`alert ${message.type === "success" ? "alert-success" : "alert-error"}`}>
          {message.text}
        </div>
      )}

      <form onSubmit={handleCapture} className="cashier-card">
        <label className="field-label" htmlFor="phone">
          Customer phone number
        </label>
        <div style={{ position: "relative" }}>
          <Phone
            size={18}
            style={{ position: "absolute", left: 12, top: 13, color: "var(--muted)" }}
          />
          <input
            id="phone"
            type="tel"
            inputMode="numeric"
            placeholder="0771234567"
            className="text-input"
            style={{ paddingLeft: 40 }}
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            disabled={loading}
          />
        </div>

        <label className="consent-row">
          <input
            type="checkbox"
            checked={consent}
            onChange={(e) => setConsent(e.target.checked)}
            disabled={loading}
          />
          <span>
            Customer agrees to receive a quick WhatsApp/SMS rating message and occasional offers.
            Reply STOP anytime to opt out.
          </span>
        </label>

        <button type="submit" className="btn btn-primary btn-block" disabled={loading}>
          {loading ? "Saving..." : (
            <>
              <CheckCircle2 size={18} /> Save & Queue Survey
            </>
          )}
        </button>
      </form>

      <div className="cashier-card">
        <div style={{ display: "flex", alignItems: "center", gap: 8, fontWeight: 600 }}>
          <UserPlus size={18} color="var(--accent)" /> Recent captures
        </div>
        {recent.length === 0 ? (
          <p style={{ fontSize: 14, color: "var(--muted)", marginTop: 10 }}>
            No customers captured yet. Add the first one above.
          </p>
        ) : (
          <ul className="recent-list">
            {recent.map((c) => (
              <li key={c.id} className="recent-item">
                <span className="recent-phone">{c.phone}</span>
                <span className="recent-meta">{c.visit_count} visit{c.visit_count > 1 ? "s" : ""}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
