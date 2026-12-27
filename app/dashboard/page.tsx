"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { supabase } from "../../lib/supabase";
import { downloadSummary } from "../../lib/summary";
import {
  Users,
  Phone,
  MessageSquare,
  Gift,
  LogOut,
  UserPlus,
  Inbox,
  Coins,
  Download,
  Camera,
} from "lucide-react";

type ClientRow = {
  id: string;
  phone: string;
  visit_count: number;
  last_visit_at: string | null;
  created_at: string;
};

function planLimit(p: string) {
  if (p === "growth") return 800;
  if (p === "pro") return 1800;
  if (p === "starter") return 300;
  if (p === "trial") return 30;
  return 300;
}

export default function DashboardPage() {
  const router = useRouter();
  const logoInputRef = useRef<HTMLInputElement>(null);

  const [merchantId, setMerchantId] = useState<string | null>(null);
  const [restaurantName, setRestaurantName] = useState("");
  const [restaurantCode, setRestaurantCode] = useState("");
  const [logoUrl, setLogoUrl] = useState<string | null>(null);
  const [uploadingLogo, setUploadingLogo] = useState(false);

  const [plan, setPlan] = useState("trial");
  const [accountStatus, setAccountStatus] = useState("active");
  const [credits, setCredits] = useState(0);
  const [creditsResetAt, setCreditsResetAt] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [clients, setClients] = useState<ClientRow[]>([]);
  const [stats, setStats] = useState({
    totalClients: 0,
    totalVisits: 0,
    returning: 0,
    lapsed: 0,
    responses: 0,
    avgRating: 0,
  });
  const [downloading, setDownloading] = useState<string | null>(null);

  async function loadData(mid: string) {
    const { data: clientData } = await supabase
      .from("clients")
      .select("id, phone, visit_count, last_visit_at, created_at")
      .eq("merchant_id", mid)
      .order("created_at", { ascending: false });

    const list = (clientData || []) as ClientRow[];
    setClients(list);

    const { count: visitsCount } = await supabase
      .from("visits")
      .select("*", { count: "exact", head: true })
      .eq("merchant_id", mid);

    const { data: surveyData } = await supabase
      .from("surveys")
      .select("rating")
      .eq("merchant_id", mid)
      .not("rating", "is", null);

    const rated = (surveyData || []).map((s) => s.rating as number);
    const avgRating =
      rated.length > 0 ? rated.reduce((a, b) => a + b, 0) / rated.length : 0;

    const returning = list.filter((c) => (c.visit_count || 0) > 1).length;
    const ninetyDaysAgo = Date.now() - 90 * 24 * 60 * 60 * 1000;
    const lapsed = list.filter(
      (c) => c.last_visit_at && new Date(c.last_visit_at).getTime() < ninetyDaysAgo
    ).length;

    setStats({
      totalClients: list.length,
      totalVisits: visitsCount || 0,
      returning,
      lapsed,
      responses: rated.length,
      avgRating,
    });
  }

  async function refreshMerchant() {
    const { data: session } = await supabase.auth.getSession();
    if (!session.session) return;
    const { data: merchant } = await supabase
      .from("merchants")
      .select("plan, account_status, credits_remaining, credits_reset_at, logo_url")
      .eq("user_id", session.session.user.id)
      .maybeSingle();

    if (!merchant) return;
    setPlan(merchant.plan || "trial");
    setAccountStatus(merchant.account_status || "active");
    setCredits(merchant.credits_remaining ?? 0);
    setCreditsResetAt(merchant.credits_reset_at || null);
    setLogoUrl(merchant.logo_url || null);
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
        .select(
          "id, name, code, plan, account_status, credits_remaining, credits_reset_at, logo_url"
        )
        .eq("user_id", session.session.user.id)
        .maybeSingle();

      if (!merchant) {
        router.push("/onboarding");
        return;
      }

      setMerchantId(merchant.id);
      setRestaurantName(merchant.name);
      setRestaurantCode(merchant.code || "");
      setLogoUrl(merchant.logo_url || null);
      setPlan(merchant.plan || "trial");
      setAccountStatus(merchant.account_status || "active");
      setCredits(merchant.credits_remaining ?? 0);
      setCreditsResetAt(merchant.credits_reset_at || null);

      await loadData(merchant.id);
      setLoading(false);
    }
    init();
  }, [router]);

  useEffect(() => {
    const refresh = setInterval(() => refreshMerchant(), 60000);
    return () => clearInterval(refresh);
  }, []);

  async function handleLogout() {
    await supabase.auth.signOut();
    router.push("/login");
  }

  async function handleLogoChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file || !merchantId) return;

    if (!file.type.startsWith("image/")) {
      alert("Please choose an image file.");
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      alert("Logo must be smaller than 2MB.");
      return;
    }

    setUploadingLogo(true);
    try {
      const ext = file.name.split(".").pop() || "png";
      const path = `${merchantId}/logo-${Date.now()}.${ext}`;

      const { error: uploadError } = await supabase.storage
        .from("logos")
        .upload(path, file, { upsert: true });

      if (uploadError) throw uploadError;

      const { data: urlData } = supabase.storage.from("logos").getPublicUrl(path);
      const publicUrl = urlData.publicUrl;

      const { error: updateError } = await supabase
        .from("merchants")
        .update({ logo_url: publicUrl })
        .eq("id", merchantId);

      if (updateError) throw updateError;

      setLogoUrl(publicUrl);
    } catch (err: any) {
      alert(err?.message || "Logo upload failed.");
    } finally {
      setUploadingLogo(false);
      if (logoInputRef.current) logoInputRef.current.value = "";
    }
  }

  async function handleDownload(period: "weekly" | "monthly") {
    if (!merchantId) return;
    setDownloading(period);
    try {
      await downloadSummary(merchantId, restaurantName, period);
    } catch (err: any) {
      alert(err?.message || "Download failed.");
    } finally {
      setDownloading(null);
    }
  }

  function statusTag(c: ClientRow) {
    const ninetyDaysAgo = Date.now() - 90 * 24 * 60 * 60 * 1000;
    if (c.last_visit_at && new Date(c.last_visit_at).getTime() < ninetyDaysAgo) {
      return <span className="tag tag-lapsed">Lapsed</span>;
    }
    if ((c.visit_count || 0) > 1) {
      return <span className="tag tag-returning">Returning</span>;
    }
    return <span className="tag tag-new">New</span>;
  }

  function timeAgo(dateStr: string | null) {
    if (!dateStr) return "—";
    const diff = Date.now() - new Date(dateStr).getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 60) return `${mins}m ago`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs}h ago`;
    const days = Math.floor(hrs / 24);
    return `${days}d ago`;
  }

  if (loading) {
    return (
      <div className="dash-v2">
        <p style={{ color: "var(--muted)" }}>Loading...</p>
      </div>
    );
  }

  const totalCredits = planLimit(plan);
  const percentUsed = Math.min(
    100,
    Math.round(((totalCredits - credits) / totalCredits) * 100)
  );
  const low = credits / totalCredits <= 0.2;
  const outOfCredits = credits <= 0;
  const isTrial = plan === "trial" || accountStatus === "trial";

  return (
    <div className="dash-v2">
      {/* COMPACT HEADER WITH LOGO */}
      <div className="dash-header">
        <div
          className="dash-header-left"
          style={{ display: "flex", alignItems: "center", gap: 12, minWidth: 0 }}
        >
          <div style={{ textAlign: "center", flexShrink: 0 }}>
            <button
              type="button"
              onClick={() => logoInputRef.current?.click()}
              disabled={uploadingLogo}
              title="Upload restaurant logo"
              style={{
                width: 48,
                height: 48,
                borderRadius: 10,
                border: "1px solid var(--line)",
                background: "var(--bg-subtle)",
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                overflow: "hidden",
                padding: 4,
              }}
            >
              {logoUrl ? (
                <img
                  src={logoUrl}
                  alt="Restaurant logo"
                  style={{
                    maxWidth: "100%",
                    maxHeight: "100%",
                    objectFit: "contain",
                    display: "block",
                  }}
                />
              ) : (
                <Camera size={18} color="var(--muted)" />
              )}
            </button>
            <div style={{ fontSize: 10, color: "var(--muted)", marginTop: 2 }}>Logo</div>
          </div>

          <input
            ref={logoInputRef}
            type="file"
            accept="image/*"
            onChange={handleLogoChange}
            style={{ display: "none" }}
          />

          <div style={{ minWidth: 0 }}>
            <div className="dash-header-title">{restaurantName || "Rekap Dashboard"}</div>
            <div className="dash-header-sub">
              {restaurantCode && (
                <>
                  Code: <strong>{restaurantCode}</strong>
                </>
              )}
            </div>
          </div>
        </div>

        <button className="action-pill" onClick={handleLogout} style={{ flexShrink: 0 }}>
          <LogOut size={14} /> Logout
        </button>
      </div>

      {/* COMPACT ACTION ROW */}
      <div className="action-row">
        <Link href="/cashier-login" className="action-pill primary">
          <Phone size={14} /> Cashier
        </Link>
        <Link href="/cashiers" className="action-pill">
          <UserPlus size={14} /> Cashiers
        </Link>
        <Link href="/promotions" className="action-pill">
          <Gift size={14} /> Promotions
        </Link>
        <Link href="/surveys" className="action-pill">
          <MessageSquare size={14} /> Surveys
        </Link>
        <Link href="/messages" className="action-pill">
          <Inbox size={14} /> Messages
        </Link>
      </div>

      {/* SLIM PLAN / CREDIT BAR */}
      <div className={`plan-bar ${outOfCredits ? "exhausted" : isTrial ? "trial" : ""}`}>
        <div className="plan-row-top">
          <span className="plan-label">
            <Coins size={14} color="var(--accent)" />
            {outOfCredits
              ? "Out of credits — messages paused"
              : isTrial
              ? `Free trial · ${credits} credits left`
              : `Plan: ${plan} · ${credits} / ${totalCredits} credits`}
          </span>
          <span className="plan-meta">
            {outOfCredits
              ? "Top up or choose a plan"
              : isTrial
              ? "30 free credits"
              : creditsResetAt
              ? `Resets ${new Date(creditsResetAt).toLocaleDateString()}`
              : ""}
          </span>
        </div>
        <div className="credit-progress">
          <div
            className={`credit-progress-fill ${low ? "low" : ""}`}
            style={{ width: `${percentUsed}%` }}
          />
        </div>
        <div className="plan-actions">
          {(outOfCredits || isTrial || low) && (
            <Link href="/pricing" className={`action-pill ${outOfCredits ? "primary" : ""}`}>
              {outOfCredits ? "Choose a plan" : "View plans"}
            </Link>
          )}
          {!outOfCredits && !isTrial && low && (
            <Link href="/pricing" className="action-pill primary">
              Top up
            </Link>
          )}
        </div>
      </div>

      {/* SUMMARY DOWNLOADS */}
      <div className="action-row" style={{ marginBottom: 14 }}>
        <button
          type="button"
          className="action-pill"
          onClick={() => handleDownload("weekly")}
          disabled={downloading === "weekly"}
        >
          <Download size={14} />{" "}
          {downloading === "weekly" ? "Preparing..." : "Weekly summary"}
        </button>
        <button
          type="button"
          className="action-pill"
          onClick={() => handleDownload("monthly")}
          disabled={downloading === "monthly"}
        >
          <Download size={14} />{" "}
          {downloading === "monthly" ? "Preparing..." : "Monthly summary"}
        </button>
      </div>

      {/* COMPACT STATS */}
      <div className="stats-row">
        <div className="stat-mini">
          <div className="stat-mini-label">Customers</div>
          <div className="stat-mini-value">{stats.totalClients}</div>
        </div>
        <div className="stat-mini">
          <div className="stat-mini-label">Visits</div>
          <div className="stat-mini-value">{stats.totalVisits}</div>
        </div>
        <div className="stat-mini">
          <div className="stat-mini-label">Returning</div>
          <div className="stat-mini-value">{stats.returning}</div>
        </div>
        <div className="stat-mini">
          <div className="stat-mini-label">Lapsed</div>
          <div className="stat-mini-value">{stats.lapsed}</div>
        </div>
      </div>

      {/* SENTIMENT STRIP */}
      <div className="sentiment-strip">
        <div>
          <div className="sentiment-strip-label">Average sentiment</div>
          <div className="sentiment-strip-value">
            {stats.avgRating > 0 ? `${stats.avgRating.toFixed(1)} / 5` : "No ratings yet"}
          </div>
        </div>
        <div className="sentiment-strip-meta">
          {stats.responses} response{stats.responses === 1 ? "" : "s"}
        </div>
      </div>

      {/* CUSTOMER TABLE */}
      <div className="dash-card">
        <div className="dash-card-header">
          <span className="dash-card-title">
            <Users
              size={16}
              style={{ verticalAlign: "middle", marginRight: 6, color: "var(--accent)" }}
            />
            Customer Base
          </span>
          <span style={{ fontSize: 12, color: "var(--muted)" }}>{clients.length} total</span>
        </div>

        {clients.length === 0 ? (
          <p style={{ fontSize: 14, color: "var(--muted)" }}>
            No customers yet. Open the Cashier screen to add the first one.
          </p>
        ) : (
          <div className="table-wrap">
            <table className="client-table">
              <thead>
                <tr>
                  <th>Phone</th>
                  <th>Visits</th>
                  <th>Last</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {clients.map((c) => (
                  <tr
                    key={c.id}
                    onClick={() => router.push(`/clients/${c.id}`)}
                    style={{ cursor: "pointer" }}
                    className="clickable-row"
                  >
                    <td style={{ fontWeight: 600 }}>
                      <Link href={`/clients/${c.id}`} style={{ color: "inherit" }}>
                        {c.phone}
                      </Link>
                    </td>
                    <td>{c.visit_count}</td>
                    <td>{timeAgo(c.last_visit_at)}</td>
                    <td>{statusTag(c)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
