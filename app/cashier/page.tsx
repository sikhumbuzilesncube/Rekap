"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { supabase } from "../../lib/supabase";
import { COUNTRIES, buildPhone } from "../../lib/phone";
import { canSendMessage, deductOneCredit, blockedMessage } from "../../lib/credits";
import {
  Phone,
  CheckCircle2,
  UserPlus,
  LogOut,
  User,
  Ticket,
  AlertTriangle,
  Image as ImageIcon,
} from "lucide-react";

type RecentClient = {
  id: string;
  phone: string;
  visit_count: number;
  created_at: string;
};

type CashierSession = {
  id: string;
  name: string;
  merchant_id: string;
};

type MerchantBrand = {
  name: string;
  logo_url: string | null;
};

export default function CashierPage() {
  const router = useRouter();
  const [cashier, setCashier] = useState<CashierSession | null>(null);
  const [brand, setBrand] = useState<MerchantBrand>({ name: "Rekap", logo_url: null });
  const [checking, setChecking] = useState(true);

  const [dial, setDial] = useState("+263");
  const [localPhone, setLocalPhone] = useState("");
  const [consent, setConsent] = useState(true);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [recent, setRecent] = useState<RecentClient[]>([]);
  const [blocked, setBlocked] = useState<string | null>(null);

  async function loadRecent(mid: string) {
    const { data } = await supabase
      .from("clients")
      .select("id, phone, visit_count, created_at")
      .eq("merchant_id", mid)
      .order("created_at", { ascending: false })
      .limit(5);
    if (data) setRecent(data);
  }

  async function loadBrand(mid: string) {
    const { data } = await supabase
      .from("merchants")
      .select("name, logo_url")
      .eq("id", mid)
      .maybeSingle();
    if (data) {
      setBrand({ name: data.name || "Rekap", logo_url: data.logo_url || null });
    }
  }

  async function checkCredits(mid: string) {
    const result = await canSendMessage(mid);
    if (result.allowed === false && "reason" in result) {
      setBlocked(blockedMessage(result.reason));
    } else {
      setBlocked(null);
    }
  }

  useEffect(() => {
    function init() {
      const raw = localStorage.getItem("rekap_cashier");
      if (!raw) {
        router.push("/cashier-login");
        return;
      }
      try {
        const parsed = JSON.parse(raw) as CashierSession;
        if (!parsed.id || !parsed.merchant_id) {
          router.push("/cashier-login");
          return;
        }
        setCashier(parsed);
        Promise.all([
          loadRecent(parsed.merchant_id),
          loadBrand(parsed.merchant_id),
          checkCredits(parsed.merchant_id),
        ]).then(() => setChecking(false));
      } catch {
        router.push("/cashier-login");
      }
    }
    init();
  }, [router]);

  function handleLogout() {
    localStorage.removeItem("rekap_cashier");
    router.push("/cashier-login");
  }

  async function handleCapture(e: React.FormEvent) {
    e.preventDefault();
    setMessage(null);
    if (!cashier) return;

    const check = await canSendMessage(cashier.merchant_id);
    if (check.allowed === false && "reason" in check) {
      const msg = blockedMessage(check.reason);
      setBlocked(msg);
      setMessage({ type: "error", text: msg });
      return;
    }

    const cleanPhone = buildPhone(dial, localPhone);
    if (!cleanPhone) {
      setMessage({
        type: "error",
        text: "Enter a valid phone number (e.g. 0771234567 or 771234567).",
      });
      return;
    }
    if (!consent) {
      setMessage({ type: "error", text: "Customer consent is required to save." });
      return;
    }

    setLoading(true);
    try {
      const { data: existing } = await supabase
        .from("clients")
        .select("id, visit_count")
        .eq("merchant_id", cashier.merchant_id)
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
            merchant_id: cashier.merchant_id,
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

      const { data: visitRow } = await supabase
        .from("visits")
        .insert({
          merchant_id: cashier.merchant_id,
          client_id: clientId,
          cashier_id: cashier.id,
        })
        .select("id")
        .single();

      if (visitRow) {
        await supabase.from("surveys").insert({
          merchant_id: cashier.merchant_id,
          client_id: clientId,
          visit_id: visitRow.id,
          status: "pending",
        });

        await deductOneCredit(cashier.merchant_id);
      }

      setMessage({
        type: "success",
        text: existing ? "Welcome back! Visit logged." : "New client captured. Survey queued.",
      });
      setLocalPhone("");
      await Promise.all([loadRecent(cashier.merchant_id), checkCredits(cashier.merchant_id)]);
    } catch (err: any) {
      setMessage({ type: "error", text: err?.message || "Something went wrong." });
    } finally {
      setLoading(false);
    }
  }

  if (checking) {
    return (
      <div className="cashier-shell">
        <p style={{ color: "var(--muted)" }}>Loading...</p>
      </div>
    );
  }

  return (
    <div className="cashier-shell">
      {/* BRAND HEADER */}
<div className="cashier-header">
  <div className="cashier-brand">
    <div className="cashier-logo" style={{ width: 36, height: 36 }}>
      {brand.logo_url ? (
        <img src={brand.logo_url} alt={brand.name} />
      ) : (
        <ImageIcon size={16} color="var(--muted)" />
      )}
    </div>
    <div className="cashier-brand-text">
      <div className="cashier-brand-name" style={{ fontSize: 15 }}>
        {brand.name}
      </div>
      <div className="cashier-brand-sub">Rekap Cashier</div>
    </div>
  </div>

  <div className="cashier-top-actions">
    <Link
      href="/redeem"
      className="cashier-icon-btn"
      style={{ padding: "6px 8px", fontSize: 12 }}
      title="Redeem a customer code"
    >
      <Ticket size={14} /> Redeem
    </Link>
    <button
      type="button"
      onClick={handleLogout}
      className="cashier-icon-btn"
      style={{ padding: "6px 8px", fontSize: 12 }}
      title="Logout"
    >
      <LogOut size={14} />
    </button>
  </div>
</div>
      

      {/* SESSION BAR */}
      {cashier && (
        <div className="cashier-session-bar">
          <span style={{ display: "flex", alignItems: "center", gap: 6 }}>
            <User size={15} color="var(--accent)" />
            Signed in as <strong>{cashier.name}</strong>
          </span>
          <button
            type="button"
            onClick={handleLogout}
            className="btn btn-outline"
            style={{ padding: "4px 10px", fontSize: 12 }}
          >
            Switch
          </button>
        </div>
      )}

      {blocked && (
        <div
          className="alert alert-error"
          style={{ display: "flex", gap: 8, alignItems: "flex-start" }}
        >
          <AlertTriangle size={18} style={{ flexShrink: 0, marginTop: 2 }} />
          <div>
            <strong>Messages paused</strong>
            <div style={{ marginTop: 4 }}>{blocked}</div>
            <div style={{ marginTop: 8 }}>
              Ask the manager to open the dashboard and top up or renew.
            </div>
          </div>
        </div>
      )}

      {message && (
        <div className={`alert ${message.type === "success" ? "alert-success" : "alert-error"}`}>
          {message.text}
        </div>
      )}

      {/* CAPTURE CARD */}
      <form onSubmit={handleCapture} className="cashier-card">
        <label className="field-label" htmlFor="phone">
          Customer phone number
        </label>

        <div style={{ display: "flex", gap: 8 }}>
          <select
            aria-label="Country code"
            value={dial}
            onChange={(e) => setDial(e.target.value)}
            disabled={loading || !!blocked}
            className="text-input"
            style={{ width: 118, paddingLeft: 10, paddingRight: 6, flexShrink: 0 }}
          >
            {COUNTRIES.map((c) => (
              <option key={c.code} value={c.dial}>
                {c.flag} {c.dial}
              </option>
            ))}
          </select>

          <div style={{ position: "relative", flex: 1 }}>
            <Phone
              size={18}
              style={{ position: "absolute", left: 12, top: 13, color: "var(--muted)" }}
            />
            <input
              id="phone"
              type="tel"
              inputMode="tel"
              placeholder={dial === "+263" ? "0771234567" : "771234567"}
              className="text-input"
              style={{ paddingLeft: 40 }}
              value={localPhone}
              onChange={(e) => setLocalPhone(e.target.value)}
              disabled={loading || !!blocked}
            />
          </div>
        </div>

        <label className="consent-row">
          <input
            type="checkbox"
            checked={consent}
            onChange={(e) => setConsent(e.target.checked)}
            disabled={loading || !!blocked}
          />
          <span>
            Customer agrees to receive a quick WhatsApp/SMS rating message and occasional offers.
            Reply STOP anytime to opt out.
          </span>
        </label>

        <button
          type="submit"
          className="btn btn-primary btn-block"
          disabled={loading || !!blocked}
        >
          {loading ? "Saving..." : (
            <>
              <CheckCircle2 size={18} /> Save & Queue Survey
            </>
          )}
        </button>
      </form>

      {/* RECENT CAPTURES */}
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
                <span className="recent-meta">
                  {c.visit_count} visit{c.visit_count > 1 ? "s" : ""}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
