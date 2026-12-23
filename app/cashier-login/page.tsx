"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { supabase } from "../../lib/supabase";
import { ArrowLeft, Delete } from "lucide-react";

export default function CashierLoginPage() {
  const router = useRouter();
  const [pin, setPin] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  function pressKey(k: string) {
    setError(null);
    if (k === "clear") {
      setPin("");
      return;
    }
    if (k === "back") {
      setPin((p) => p.slice(0, -1));
      return;
    }
    if (pin.length >= 4) return;
    const next = pin + k;
    setPin(next);
    if (next.length === 4) {
      verifyPin(next);
    }
  }

  async function verifyPin(enteredPin: string) {
    setLoading(true);
    setError(null);

    // Find active cashier matching this PIN
    const { data: cashier, error: lookupError } = await supabase
      .from("cashiers")
      .select("id, name, merchant_id, active")
      .eq("pin", enteredPin)
      .eq("active", true)
      .limit(1)
      .maybeSingle();

    if (lookupError || !cashier) {
      setError("Incorrect PIN. Try again.");
      setPin("");
      setLoading(false);
      return;
    }

    // Save cashier session on this device
    localStorage.setItem(
      "rekap_cashier",
      JSON.stringify({
        id: cashier.id,
        name: cashier.name,
        merchant_id: cashier.merchant_id,
      })
    );

    router.push("/cashier");
  }

  return (
    <div className="auth-shell">
      <div style={{ textAlign: "center", marginBottom: 20 }}>
        <Link href="/" style={{ fontSize: 20, fontWeight: 600 }}>
          Rekap · Cashier
        </Link>
      </div>

      <div className="auth-card">
        <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 6 }}>
          <Link href="/dashboard" className="btn btn-outline" style={{ padding: "6px 10px" }}>
            <ArrowLeft size={15} />
          </Link>
          <h1 className="auth-title" style={{ fontSize: 20 }}>
            Enter your PIN
          </h1>
        </div>
        <p className="auth-sub" style={{ marginBottom: 12 }}>
          Ask your manager for your 4-digit cashier PIN.
        </p>

        {error && <div className="alert alert-error">{error}</div>}

        <div className="pin-dots">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className={`pin-dot ${pin.length > i ? "filled" : ""}`} />
          ))}
        </div>

        <div className="pin-pad">
          {["1", "2", "3", "4", "5", "6", "7", "8", "9"].map((k) => (
            <button key={k} type="button" className="pin-key" onClick={() => pressKey(k)} disabled={loading}>
              {k}
            </button>
          ))}
          <button type="button" className="pin-key pin-key-clear" onClick={() => pressKey("clear")} disabled={loading}>
            Clear
          </button>
          <button type="button" className="pin-key" onClick={() => pressKey("0")} disabled={loading}>
            0
          </button>
          <button type="button" className="pin-key pin-key-clear" onClick={() => pressKey("back")} disabled={loading}>
            <Delete size={18} />
          </button>
        </div>

        {loading && (
          <p style={{ textAlign: "center", fontSize: 13, color: "var(--muted)", marginTop: 12 }}>
            Checking PIN...
          </p>
        )}
      </div>
    </div>
  );
}
