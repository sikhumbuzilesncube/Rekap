"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "../../lib/supabase";
import { CheckCircle2, XCircle, Clock, Search, ArrowLeft } from "lucide-react";
import Link from "next/link";

type CashierSession = {
  id: string;
  name: string;
  merchant_id: string;
};

type LookupResult =
  | { state: "idle" }
  | { state: "loading" }
  | { state: "notfound" }
  | {
      state: "valid" | "used" | "expired";
      code: string;
      offer: string;
      phone: string;
      clientId: string;
      redemptionId: string;
      redeemedAt?: string;
      expiresAt?: string;
    };

export default function RedeemPage() {
  const router = useRouter();
  const [cashier, setCashier] = useState<CashierSession | null>(null);
  const [checking, setChecking] = useState(true);
  const [code, setCode] = useState("");
  const [result, setResult] = useState<LookupResult>({ state: "idle" });
  const [working, setWorking] = useState(false);
  const [doneMessage, setDoneMessage] = useState<string | null>(null);

  useEffect(() => {
    const raw = localStorage.getItem("rekap_cashier");
    if (!raw) {
      router.push("/cashier-login");
      return;
    }
    try {
      const parsed = JSON.parse(raw) as CashierSession;
      setCashier(parsed);
      setChecking(false);
    } catch {
      router.push("/cashier-login");
    }
  }, [router]);

  async function lookup() {
    if (!cashier) return;
    setDoneMessage(null);
    const clean = code.trim().toUpperCase();
    if (!clean) return;

    setResult({ state: "loading" });

    const { data } = await supabase
      .from("redemptions")
      .select("id, client_id, code, offer_text, sent_at, redeemed_at, expires_at, clients(phone)")
      .eq("merchant_id", cashier.merchant_id)
      .eq("code", clean)
      .maybeSingle();

    if (!data) {
      setResult({ state: "notfound" });
      return;
    }

    const clientPhone = (data.clients as any)?.phone || "";

    if (data.redeemed_at) {
      setResult({
        state: "used",
        code: data.code,
        offer: data.offer_text || "",
        phone: clientPhone,
        clientId: data.client_id,
        redemptionId: data.id,
        redeemedAt: data.redeemed_at,
      });
      return;
    }

    const expired =
      data.expires_at && new Date(data.expires_at).getTime() < Date.now();
    if (expired) {
      setResult({
        state: "expired",
        code: data.code,
        offer: data.offer_text || "",
        phone: clientPhone,
        clientId: data.client_id,
        redemptionId: data.id,
        expiresAt: data.expires_at || undefined,
      });
      return;
    }

    setResult({
      state: "valid",
      code: data.code,
      offer: data.offer_text || "",
      phone: clientPhone,
      clientId: data.client_id,
      redemptionId: data.id,
      expiresAt: data.expires_at || undefined,
    });
  }

  async function confirmRedeem() {
    if (!cashier || result.state !== "valid") return;
    setWorking(true);

    // 1. Log a visit for this client
    const { data: visitRow } = await supabase
      .from("visits")
      .insert({
        merchant_id: cashier.merchant_id,
        client_id: result.clientId,
        cashier_id: cashier.id,
      })
      .select("id")
      .single();

    // 2. Update client visit count
    const { data: clientRow } = await supabase
      .from("clients")
      .select("visit_count")
      .eq("id", result.clientId)
      .maybeSingle();

    if (clientRow) {
      await supabase
        .from("clients")
        .update({
          visit_count: (clientRow.visit_count || 0) + 1,
          last_visit_at: new Date().toISOString(),
        })
        .eq("id", result.clientId);
    }

    // 3. Mark redemption as used
    await supabase
      .from("redemptions")
      .update({
        redeemed_at: new Date().toISOString(),
        redeemed_by: cashier.id,
        redeemed_visit_id: visitRow?.id || null,
      })
      .eq("id", result.redemptionId);

    setWorking(false);
    setDoneMessage(`Code ${result.code} redeemed! Visit logged.`);
    setResult({ state: "idle" });
    setCode("");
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
      <div className="cashier-top">
        <Link href="/cashier" className="btn btn-outline" style={{ padding: "8px 12px" }}>
          <ArrowLeft size={16} /> Cashier
        </Link>
        <span className="cashier-title">Redeem Code</span>
        <span style={{ width: 40 }} />
      </div>

      {doneMessage && (
        <div className="alert alert-success">{doneMessage}</div>
      )}

      <div className="cashier-card">
        <label className="field-label">Enter customer code</label>
        <input
          className="text-input code-input-big"
          placeholder="BDAY-XXXX"
          value={code}
          onChange={(e) => setCode(e.target.value.toUpperCase())}
        />
        <button
          type="button"
          className="btn btn-primary btn-block"
          style={{ marginTop: 12 }}
          onClick={lookup}
          disabled={result.state === "loading"}
        >
          <Search size={16} />{" "}
          {result.state === "loading" ? "Checking..." : "Check code"}
        </button>
      </div>

      {result.state === "notfound" && (
        <div className="redeem-result redeem-notfound">
          <strong>Code not found.</strong>
          <div style={{ marginTop: 4 }}>
            This code does not exist for your restaurant. Check spelling.
          </div>
        </div>
      )}

      {result.state === "used" && (
        <div className="redeem-result redeem-used">
          <strong>
            <XCircle size={15} style={{ verticalAlign: "middle", marginRight: 4 }} />
            Already redeemed
          </strong>
          <div style={{ marginTop: 4 }}>
            {result.code} was used on{" "}
            {new Date(result.redeemedAt || "").toLocaleString()}.
          </div>
        </div>
      )}

      {result.state === "expired" && (
        <div className="redeem-result redeem-expired">
          <strong>
            <Clock size={15} style={{ verticalAlign: "middle", marginRight: 4 }} />
            Expired
          </strong>
          <div style={{ marginTop: 4 }}>
            {result.code} expired on{" "}
            {new Date(result.expiresAt || "").toLocaleDateString()}.
          </div>
        </div>
      )}

      {result.state === "valid" && (
        <div className="redeem-result redeem-valid">
          <strong>
            <CheckCircle2 size={15} style={{ verticalAlign: "middle", marginRight: 4 }} />
            Valid code — {result.code}
          </strong>
          <div style={{ marginTop: 8 }}>
            <div><strong>Offer:</strong> {result.offer}</div>
            <div><strong>Customer:</strong> {result.phone}</div>
            {result.expiresAt && (
              <div style={{ fontSize: 12, marginTop: 4 }}>
                Expires {new Date(result.expiresAt).toLocaleDateString()}
              </div>
            )}
          </div>
          <button
            type="button"
            className="btn btn-primary btn-block"
            style={{ marginTop: 12 }}
            onClick={confirmRedeem}
            disabled={working}
          >
            {working ? "Redeeming..." : "Confirm redeem & log visit"}
          </button>
        </div>
      )}
    </div>
  );
}
