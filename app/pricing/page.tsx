"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { supabase } from "../../lib/supabase";
import { ArrowLeft, Coins } from "lucide-react";

type Plan = {
  name: string;
  plan: "starter" | "growth" | "pro";
  price: number;
  credits: number;
  desc: string;
  featured?: boolean;
};

const PLANS: Plan[] = [
  { name: "Starter", plan: "starter", price: 30, credits: 300, desc: "Small independent restaurant" },
  { name: "Growth", plan: "growth", price: 50, credits: 800, desc: "Busy restaurant", featured: true },
  { name: "Pro", plan: "pro", price: 80, credits: 1800, desc: "Large restaurant or small chain" },
];

const TOPUPS = [
  { credits: 200, price: 6 },
  { credits: 500, price: 14 },
  { credits: 1000, price: 25 },
];

function PricingInner() {
  const router = useRouter();
  const params = useSearchParams();

  const [merchantId, setMerchantId] = useState<string | null>(null);
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [paidRef, setPaidRef] = useState<string | null>(null);
  const [paidStatus, setPaidStatus] = useState<string>("");

  useEffect(() => {
    async function init() {
      const { data: session } = await supabase.auth.getSession();
      if (!session.session) {
        router.push("/login");
        return;
      }
      setEmail(session.session.user.email || "");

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
      setLoading(false);
    }
    init();

    const ref = params.get("reference") || params.get("ref");
    if (ref) {
      setPaidRef(ref);
      setPaidStatus("checking");
      pollPaid(ref);
    }
  }, [router, params]);

  async function pollPaid(reference: string) {
    for (let i = 0; i < 10; i++) {
      const res = await fetch("/api/paynow-verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reference }),
      });
      const data = await res.json();
      if (data.paid) {
        setPaidStatus("paid");
        return;
      }
      await new Promise((r) => setTimeout(r, 3000));
    }
    setPaidStatus("pending");
  }

  async function buyPlan(plan: Plan) {
    if (!merchantId) return;
    setError(null);
    setProcessing(plan.plan);
    try {
      const res = await fetch("/api/paynow-initiate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          merchantId,
          kind: "plan",
          plan: plan.plan,
          credits_added: plan.credits,
          amount_usd: plan.price,
          email,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.payurl) {
        setError(data.error || "Could not start PayNow.");
        setProcessing(null);
        return;
      }
      window.location.href = data.payurl;
    } catch (err: any) {
      setError(err?.message || "Network error");
      setProcessing(null);
    }
  }

  async function buyTopup(credits: number, price: number) {
    if (!merchantId) return;
    setError(null);
    setProcessing(`topup_${credits}`);
    try {
      const res = await fetch("/api/paynow-initiate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          merchantId,
          kind: "topup",
          credits_added: credits,
          amount_usd: price,
          email,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.payurl) {
        setError(data.error || "Could not start PayNow.");
        setProcessing(null);
        return;
      }
      window.location.href = data.payurl;
    } catch (err: any) {
      setError(err?.message || "Network error");
      setProcessing(null);
    }
  }

  if (loading) {
    return (
      <div className="dash-shell">
        <p style={{ color: "var(--muted)" }}>Loading...</p>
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
          <span className="dash-title">Rekap · Plans & top-ups</span>
        </div>
      </div>

      {paidRef && (
        <div className={`alert ${paidStatus === "paid" ? "alert-success" : "alert-error"}`}>
          {paidStatus === "checking" && "Checking PayNow payment..."}
          {paidStatus === "paid" && "Payment confirmed! Credits loaded. Go back to Dashboard."}
          {paidStatus === "pending" && "Payment not confirmed yet — refresh in a moment."}
        </div>
      )}

      {error && <div className="alert alert-error">{error}</div>}

      <div className="section-header" style={{ marginBottom: 20 }}>
        <h2>Choose your plan</h2>
        <p>Simple monthly pricing. Pay via PayNow — EcoCash, card, or zipit.</p>
      </div>

      <div className="grid-3">
        {PLANS.map((p) => (
          <div key={p.plan} className={`pricing-card ${p.featured ? "featured" : ""}`}>
            {p.featured && <span className="badge">Most popular</span>}
            <h3>{p.name}</h3>
            <p style={{ fontSize: 14, color: "var(--muted)", marginTop: 4 }}>{p.desc}</p>
            <div className="price">
              ${p.price}
              <span> / month</span>
            </div>
            <div className="credits">{p.credits} messages / month</div>
            <button
              type="button"
              className={`btn ${p.featured ? "btn-primary" : "btn-outline"}`}
              style={{ width: "100%", marginTop: 20 }}
              disabled={processing === p.plan}
              onClick={() => buyPlan(p)}
            >
              {processing === p.plan ? "Redirecting to PayNow..." : `Pay $${p.price} via PayNow`}
            </button>
          </div>
        ))}
      </div>

      <p style={{ textAlign: "center", fontSize: 12, color: "var(--muted)", marginTop: 24 }}>
        1 credit = 1 outbound message. Annual plans save 2 months.
      </p>

      <div className="dash-card" style={{ marginTop: 32 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8, fontWeight: 600, marginBottom: 14 }}>
          <Coins size={18} color="var(--accent)" /> Top up credits
        </div>
        <div className="grid-3">
          {TOPUPS.map((t) => (
            <div key={t.credits} className="card">
              <div style={{ fontSize: 13, color: "var(--muted)" }}>{t.credits} messages</div>
              <div className="price" style={{ fontSize: 26, marginTop: 6 }}>
                ${t.price}
              </div>
              <button
                type="button"
                className="btn btn-outline"
                style={{ width: "100%", marginTop: 14 }}
                disabled={processing === `topup_${t.credits}`}
                onClick={() => buyTopup(t.credits, t.price)}
              >
                {processing === `topup_${t.credits}` ? "Redirecting..." : "Top up"}
              </button>
            </div>
          ))}
        </div>
        <p style={{ fontSize: 12, color: "var(--muted)", marginTop: 12 }}>
          Top-ups add credits immediately and do not change your renewal date.
        </p>
      </div>
    </div>
  );
}

export default function PricingPage() {
  return (
    <Suspense fallback={<div className="dash-shell"><p style={{ color: "var(--muted)" }}>Loading...</p></div>}>
      <PricingInner />
    </Suspense>
  );
}
