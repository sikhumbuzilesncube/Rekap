"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { supabase } from "../../lib/supabase";
import { ArrowLeft, UserPlus, Trash2, ShieldCheck, Phone } from "lucide-react";

type Cashier = {
  id: string;
  name: string;
  pin: string;
  active: boolean;
  created_at: string;
};

type VisitRow = {
  id: string;
  cashier_id: string | null;
  created_at: string;
};

export default function CashiersPage() {
  const router = useRouter();
  const [merchantId, setMerchantId] = useState<string | null>(null);
  const [cashiers, setCashiers] = useState<Cashier[]>([]);
  const [visits, setVisits] = useState<VisitRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [name, setName] = useState("");
  const [pin, setPin] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  async function loadAll(mid: string) {
    const { data: cashierData } = await supabase
      .from("cashiers")
      .select("id, name, pin, active, created_at")
      .eq("merchant_id", mid)
      .order("created_at", { ascending: true });
    if (cashierData) setCashiers(cashierData as Cashier[]);

    const { data: visitData } = await supabase
      .from("visits")
      .select("id, cashier_id, created_at")
      .eq("merchant_id", mid);
    if (visitData) setVisits(visitData as VisitRow[]);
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
      await loadAll(merchant.id);
      setLoading(false);
    }
    init();
  }, [router]);

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setMessage(null);
    if (!merchantId) return;

    const cleanName = name.trim();
    const cleanPin = pin.trim();

    if (!cleanName) {
      setError("Enter cashier name.");
      return;
    }
    if (!/^\d{4}$/.test(cleanPin)) {
      setError("PIN must be exactly 4 digits (e.g. 1234).");
      return;
    }

    setSaving(true);
    const { error: insertError } = await supabase.from("cashiers").insert({
      merchant_id: merchantId,
      name: cleanName,
      pin: cleanPin,
      active: true,
    });

    if (insertError) {
      setError(insertError.message);
      setSaving(false);
      return;
    }

    setName("");
    setPin("");
    setMessage(`Cashier "${cleanName}" added.`);
    await loadAll(merchantId);
    setSaving(false);
  }

  async function handleRemove(c: Cashier) {
    if (!merchantId) return;
    const confirmed = window.confirm(`Remove cashier "${c.name}"?`);
    if (!confirmed) return;

    await supabase.from("cashiers").delete().eq("id", c.id);
    await loadAll(merchantId);
  }

  async function toggleActive(c: Cashier) {
    if (!merchantId) return;
    await supabase
      .from("cashiers")
      .update({ active: !c.active })
      .eq("id", c.id);
    await loadAll(merchantId);
  }

  function timeAgo(dateStr: string | null) {
    if (!dateStr) return "—";
    const diff = Date.now() - new Date(dateStr).getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return "just now";
    if (mins < 60) return `${mins}m ago`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs}h ago`;
    const days = Math.floor(hrs / 24);
    return `${days}d ago`;
  }

  function performanceFor(c: Cashier) {
    const mine = visits.filter((v) => v.cashier_id === c.id);
    const total = mine.length;
    const thirtyDaysAgo = Date.now() - 30 * 24 * 60 * 60 * 1000;
    const last30 = mine.filter((v) => new Date(v.created_at).getTime() > thirtyDaysAgo).length;
    const lastVisit = mine
      .map((v) => v.created_at)
      .sort((a, b) => new Date(b).getTime() - new Date(a).getTime())[0];
    const share = visits.length > 0 ? Math.round((total / visits.length) * 100) : 0;
    return { total, last30, lastVisit: lastVisit || null, share };
  }

  if (loading) {
    return (
      <div className="dash-shell">
        <p style={{ color: "var(--muted)" }}>Loading cashiers...</p>
      </div>
    );
  }

  const totalVisits = visits.length;

  return (
    <div className="dash-shell">
      <div className="dash-top">
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <Link href="/dashboard" className="btn btn-outline" style={{ padding: "8px 12px" }}>
            <ArrowLeft size={16} /> Dashboard
          </Link>
          <span className="dash-title">Rekap · Cashiers</span>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {message && <div className="alert alert-success">{message}</div>}

      <div className="dash-card">
        <div style={{ display: "flex", alignItems: "center", gap: 8, fontWeight: 600, marginBottom: 14 }}>
          <UserPlus size={18} color="var(--accent)" /> Add a cashier
        </div>
        <form onSubmit={handleAdd} className="cashier-form-grid">
          <div>
            <label className="field-label">Cashier name</label>
            <input
              className="text-input"
              placeholder="e.g. Tendai"
              value={name}
              onChange={(e) => setName(e.target.value)}
              disabled={saving}
            />
          </div>
          <div>
            <label className="field-label">4-digit PIN</label>
            <input
              className="text-input"
              placeholder="1234"
              inputMode="numeric"
              maxLength={4}
              value={pin}
              onChange={(e) => setPin(e.target.value.replace(/\D/g, ""))}
              disabled={saving}
            />
          </div>
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? "Adding..." : "Add cashier"}
          </button>
        </form>
      </div>

      <div className="dash-card">
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            marginBottom: 8,
          }}
        >
          <span className="dash-card-title">Cashiers ({cashiers.length})</span>
          <span style={{ fontSize: 12, color: "var(--muted)" }}>
            {totalVisits} total visits captured
          </span>
        </div>

        {cashiers.length === 0 ? (
          <p style={{ fontSize: 14, color: "var(--muted)" }}>
            No cashiers added yet. Add one above so they can log in on the till device.
          </p>
        ) : (
          cashiers.map((c) => {
            const perf = performanceFor(c);
            return (
              <div key={c.id} style={{ borderBottom: "1px solid var(--line)", padding: "14px 0" }}>
                <div className="cashier-manage-row" style={{ borderBottom: "none", paddingBottom: 6 }}>
                  <div>
                    <div className="cashier-name">{c.name}</div>
                    <div style={{ fontSize: 12, color: "var(--muted)", marginTop: 4 }}>
                      PIN: <span className="cashier-pin-badge">{c.pin}</span> ·{" "}
                      {c.active ? (
                        <span style={{ color: "var(--success)" }}>Active</span>
                      ) : (
                        <span style={{ color: "var(--danger)" }}>Inactive</span>
                      )}
                    </div>
                  </div>
                  <div style={{ display: "flex", gap: 8 }}>
                    <button
                      type="button"
                      className="btn btn-outline"
                      style={{ padding: "6px 10px", fontSize: 12 }}
                      onClick={() => toggleActive(c)}
                    >
                      <ShieldCheck size={14} /> {c.active ? "Disable" : "Enable"}
                    </button>
                    <button
                      type="button"
                      className="btn btn-danger-outline"
                      style={{ padding: "6px 10px", fontSize: 12 }}
                      onClick={() => handleRemove(c)}
                    >
                      <Trash2 size={14} /> Remove
                    </button>
                  </div>
                </div>

                {/* Performance bar */}
                <div style={{ marginTop: 6 }}>
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      fontSize: 12,
                      color: "var(--muted)",
                      marginBottom: 4,
                    }}
                  >
                    <span>
                      <Phone size={12} style={{ verticalAlign: "middle", marginRight: 4 }} />
                      {perf.total} visits · {perf.last30} in last 30d
                    </span>
                    <span>{perf.share}% of captures</span>
                  </div>
                  <div className="credit-progress">
                    <div
                      className="credit-progress-fill"
                      style={{ width: `${perf.share}%` }}
                    />
                  </div>
                  <div style={{ fontSize: 11, color: "var(--muted)", marginTop: 4 }}>
                    Last capture: {timeAgo(perf.lastVisit)}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
