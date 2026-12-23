"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { supabase } from "../../lib/supabase";
import { ArrowLeft, Delete } from "lucide-react";

export default function CashierLoginPage() {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [pin, setPin] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  // Remember restaurant code from previous login on this till device
  useEffect(() => {
    const savedCode = localStorage.getItem("rekap_cashier_code");
    if (savedCode) setCode(savedCode);
  }, []);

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
      verifyPin(code.trim().toUpperCase(), next);
    }
  }

  async function verifyPin(restaurantCode: string, enteredPin: string) {
    setLoading(true);
    setError(null);

    if (!restaurantCode) {
      setError("Enter your Restaurant Code first.");
      setPin("");
      setLoading(false);
      return;
    }

    // 1. Find the restaurant by code
    const { data: merchant } = await supabase
      .from("merchants")
      .select("id, name")
      .eq("code", restaurantCode)
      .maybeSingle();

    if (!merchant) {
      setError("Restaurant code not found. Check with your manager.");
      setPin("");
      setLoading(false);
      return;
    }

    // 2. Find an active cashier with this PIN inside THAT restaurant only
    const { data: cashier } = await supabase
      .from("cashiers")
      .select("id, name, merchant_id")
      .eq("merchant_id", merchant.id)
      .eq("pin", enteredPin)
      .eq("active", true)
      .limit(1)
      .maybeSingle();

    if (!cashier) {
      setError("Incorrect PIN for this restaurant. Try again.");
      setPin("");
      setLoading(false);
      return;
    }

    localStorage.setItem("rekap_cashier_code", restaurantCode);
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

  function handleSubmitManual(e: React.FormEvent) {
    e.preventDefault();
    if (pin.length === 4) {
      verifyPin(code.trim().toUpperCase(), pin);
    } else {
      setError("Enter your 4-digit PIN.");
    }
  }

  return (
    <div className="auth-shell">
      <div style={{ textAlign: "center", marginBottom: 20 }}>
        <Link href="/" style={{ fontSize: 20, fontWeight: 600 }}>
          Rekap · Cashier
        </Link>
      </div>

      <div className="auth-card">
        <h1 className="auth-title" style={{ fontSize: 20 }}>
          Cashier sign-in
        </h1>
        <p className="auth-sub" style={{ marginBottom: 14 }}>
          Enter your restaurant code and 4-digit PIN.
        </p>

        {error && <div className="alert alert-error">{error}</div>}

        <form onSubmit={handleSubmitManual}>
          <div className="auth-field">
            <label className="field-label">Restaurant Code</label>
            <input
              className="text-input"
              placeholder="e.g. SKRE-4821"
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              required
              disabled={loading}
            />
          </div>

          <div className="auth-field">
            <label className="field-label">4-digit PIN</label>
            <div className="pin-dots">
              {[0, 1, 2, 3].map((i) => (
                <div key={i} className={`pin-dot ${pin.length > i ? "filled" : ""}`} />
              ))}
            </div>
          </div>

          <div className="pin-pad">
            {["1", "2", "3", "4", "5", "6", "7", "8", "9"].map((k) => (
              <button
                key={k}
                type="button"
                className="pin-key"
                onClick={() => pressKey(k)}
                disabled={loading}
              >
                {k}
              </button>
            ))}
            <button
              type="button"
              className="pin-key pin-key-clear"
              onClick={() => pressKey("clear")}
              disabled={loading}
            >
              Clear
            </button>
            <button
              type="button"
              className="pin-key"
              onClick={() => pressKey("0")}
              disabled={loading}
            >
              0
            </button>
            <button
              type="button"
              className="pin-key pin-key-clear"
              onClick={() => pressKey("back")}
              disabled={loading}
            >
              <Delete size={18} />
            </button>
          </div>

          <button type="submit" className="btn btn-primary btn-block" style={{ marginTop: 16 }} disabled={loading}>
            {loading ? "Checking..." : "Sign in"}
          </button>
        </form>
      </div>
    </div>
  );
}
