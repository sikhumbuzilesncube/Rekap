"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "../../lib/supabase";

function makeRestaurantCode(name: string) {
  const prefix = (name.replace(/[^a-zA-Z]/g, "").slice(0, 4) || "RST").toUpperCase();
  const num = Math.floor(1000 + Math.random() * 9000);
  return `${prefix}-${num}`;
}

export default function OnboardingPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [loading, setLoading] = useState(false);
  const [checking, setChecking] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [createdCode, setCreatedCode] = useState<string | null>(null);

  useEffect(() => {
    async function check() {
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
      if (merchant) {
        router.push("/dashboard");
        return;
      }
      setChecking(false);
    }
    check();
  }, [router]);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    const { data: session } = await supabase.auth.getSession();
    if (!session.session) {
      router.push("/login");
      return;
    }

    const code = makeRestaurantCode(name);
    const now = new Date();
    const trialExpires = new Date(now.getTime() + 24 * 60 * 60 * 1000);

    const { error: insertError } = await supabase.from("merchants").insert({
      user_id: session.session.user.id,
      name: name.trim(),
      phone: phone.trim(),
      address: address.trim(),
      plan: "trial",
      credits_remaining: 30,
      credits_reset_at: null,
      code,
      trial_started_at: now.toISOString(),
      trial_expires_at: trialExpires.toISOString(),
      trial_used: true,
      account_status: "trial",
    });

    if (insertError) {
      setError(insertError.message);
      setLoading(false);
      return;
    }

    setCreatedCode(code);
    setLoading(false);
  }

  if (checking) {
    return (
      <div className="auth-shell">
        <p style={{ color: "var(--muted)", textAlign: "center" }}>Checking account...</p>
      </div>
    );
  }

  if (createdCode) {
    return (
      <div className="auth-shell">
        <div className="auth-card">
          <h1 className="auth-title">Restaurant created 🎉</h1>
          <p className="auth-sub">
            You have <strong>30 free credits for 24 hours</strong>. Share this Restaurant Code with
            your cashiers so they can sign in at the till.
          </p>
          <div
            style={{
              textAlign: "center",
              fontSize: 28,
              fontWeight: 700,
              letterSpacing: 2,
              background: "var(--bg-subtle)",
              border: "1px dashed var(--line)",
              borderRadius: 12,
              padding: "16px 12px",
              margin: "12px 0 20px",
            }}
          >
            {createdCode}
          </div>
          <button
            className="btn btn-primary btn-block"
            onClick={() => router.push("/dashboard")}
          >
            Go to Dashboard
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="auth-shell">
      <div className="auth-card">
        <h1 className="auth-title">Set up your restaurant</h1>
        <p className="auth-sub">
          You'll get 30 free credits for 24 hours to try Rekap. No card needed.
        </p>

        {error && <div className="alert alert-error">{error}</div>}

        <form onSubmit={handleCreate}>
          <div className="auth-field">
            <label className="field-label">Restaurant name</label>
            <input
              className="text-input"
              placeholder="e.g. SK Restaurant"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              disabled={loading}
            />
          </div>
          <div className="auth-field">
            <label className="field-label">Restaurant phone (optional)</label>
            <input
              className="text-input"
              placeholder="0770000000"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              disabled={loading}
            />
          </div>
          <div className="auth-field">
            <label className="field-label">Address (optional)</label>
            <input
              className="text-input"
              placeholder="Harare"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              disabled={loading}
            />
          </div>
          <button type="submit" className="btn btn-primary btn-block" disabled={loading}>
            {loading ? "Creating..." : "Create restaurant & start 24h trial"}
          </button>
        </form>
      </div>
    </div>
  );
}
