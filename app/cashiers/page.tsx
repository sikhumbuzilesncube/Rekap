"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { supabase } from "../../lib/supabase";
import { ArrowLeft, UserPlus, Trash2, ShieldCheck } from "lucide-react";

type Cashier = {
  id: string;
  name: string;
  pin: string;
  active: boolean;
  created_at: string;
};

export default function CashiersPage() {
  const router = useRouter();
  const [merchantId, setMerchantId] = useState<string | null>(null);
  const [cashiers, setCashiers] = useState<Cashier[]>([]);
  const [loading, setLoading] = useState(true);
  const [name, setName] = useState("");
  const [pin, setPin] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  async function loadCashiers(mid: string) {
    const { data } = await supabase
      .from("cashiers")
      .select("id, name, pin, active, created_at")
      .eq("merchant_id", mid)
      .order("created_at", { ascending: true });
    if (data) setCashiers(data as Cashier[]);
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
      await loadCashiers(merchant.id);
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
    await loadCashiers(merchantId);
    setSaving(false);
  }

  async function handleRemove(c: Cashier) {
    if (!merchantId) return;
    const confirmed = window.confirm(`Remove cashier "${c.name}"?`);
    if (!confirmed) return;

    await supabase.from("cashiers").delete().eq("id", c.id);
    await loadCashiers(merchantId);
  }

  async function toggleActive(c: Cashier) {
    if (!merchantId) return;
    await supabase
      .from("cashiers")
      .update({ active: !c.active })
      .eq("id", c.id);
    await loadCashiers(merchantId);
  }

  if (loading) {
    return (
      <div className="dash-shell">
        <p style={{ color: "var(--muted)" }}>Loading cashiers...</p>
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
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 8 }}>
          <span className="dash-card-title">Cashiers ({cashiers.length})</span>
        </div>

        {cashiers.length === 0 ? (
          <p style={{ fontSize: 14, color: "var(--muted)" }}>
            No cashiers added yet. Add one above so they can log in on the till device.
          </p>
        ) : (
          cashiers.map((c) => (
            <div key={c.id} className="cashier-manage-row">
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
          ))
        )}
      </div>
    </div>
  );
}
