"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { supabase } from "../../lib/supabase";

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    if (mode === "signup") {
      const { error: signUpError } = await supabase.auth.signUp({
        email,
        password,
      });
      if (signUpError) {
        setError(signUpError.message);
        setLoading(false);
        return;
      }
      // If email confirmation is disabled in Supabase, signUp logs in immediately
      const { data: sessionData } = await supabase.auth.getSession();
      if (!sessionData.session) {
        // Try signing in directly in case confirmation is required off
        const { error: signInError } = await supabase.auth.signInWithPassword({
          email,
          password,
        });
        if (signInError) {
          setError("Account created. Please check your email to confirm, then log in.");
          setLoading(false);
          return;
        }
      }
      router.push("/onboarding");
      return;
    } else {
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email,
        password,
      });
      if (signInError) {
        setError(signInError.message);
        setLoading(false);
        return;
      }
      router.push("/dashboard");
    }
  }

  return (
    <div className="auth-shell">
      <div style={{ textAlign: "center", marginBottom: 24 }}>
        <Link href="/" style={{ fontSize: 22, fontWeight: 600 }}>
          Rekap
        </Link>
        <div style={{ fontSize: 12, color: "var(--muted)" }}>by GatekeeperAI</div>
      </div>

      <div className="auth-card">
        <div className="auth-tabs">
          <button
            type="button"
            className={`auth-tab ${mode === "login" ? "active" : ""}`}
            onClick={() => setMode("login")}
          >
            Log in
          </button>
          <button
            type="button"
            className={`auth-tab ${mode === "signup" ? "active" : ""}`}
            onClick={() => setMode("signup")}
          >
            Create account
          </button>
        </div>

        <h1 className="auth-title">
          {mode === "login" ? "Welcome back" : "Start your Rekap account"}
        </h1>
        <p className="auth-sub">
          {mode === "login"
            ? "Log in to manage your restaurant."
            : "Create an account for your restaurant in under a minute."}
        </p>

        {error && <div className="alert alert-error">{error}</div>}

        <form onSubmit={handleSubmit}>
          <div className="auth-field">
            <label className="field-label">Email</label>
            <input
              type="email"
              className="text-input"
              placeholder="owner@restaurant.co.zw"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              disabled={loading}
            />
          </div>
          <div className="auth-field">
            <label className="field-label">Password</label>
            <input
              type="password"
              className="text-input"
              placeholder="At least 6 characters"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={6}
              disabled={loading}
            />
          </div>
          <button type="submit" className="btn btn-primary btn-block" disabled={loading}>
            {loading
              ? "Please wait..."
              : mode === "login"
              ? "Log in"
              : "Create account"}
          </button>
        </form>

        <p className="auth-footer">
          <Link href="/">← Back to home</Link>
        </p>
      </div>
    </div>
  );
}
