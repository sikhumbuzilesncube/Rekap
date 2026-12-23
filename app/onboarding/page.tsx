"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "../../lib/supabase";

export default function OnboardingPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [loading, setLoading] = useState(false);
  const [checking, setChecking] = useState(true);
  const [error, setError] = useState<string | null>(null);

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

    const { error: insertError } = await supabase.from("merchants").insert({
      user_id: session.session.user.id,
      name: name.trim(),
      phone: phone.trim(),
      address: address.trim(),
      plan: "starter",
      credits_remaining: 300,
    });

    if (insertError) {
      setError(insertError.message);
      setLoading(false);
      return;
    }

    router.push("/dashboard");
  }

  if (checking) {
    return (
      <div className="auth-shell">
        <p style={{ color: "var(--muted)", textAlign: "center" }}>Checking account...</p>
      </div>
    );
  }

  return (
    <div className="auth-shell">
      <div className="auth-card">
        <h1 className="auth-title">Set up your restaurant</h1>
        <p className="auth-sub">
          This is how your customers will see you in messages.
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
            {loading ? "Creating..." : "Create restaurant & go to dashboard"}
          </button>
        </form>
      </div>
    </div>
  );
}
