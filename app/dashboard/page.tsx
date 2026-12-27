"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { supabase } from "../../lib/supabase";
import {
  Users,
  Phone,
  ArrowLeft,
  MessageSquare,
  Gift,
  LogOut,
  UserPlus,
  Inbox,
  Coins,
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
  const [merchantId, setMerchantId] = useState<string | null>(null);
  const [restaurantName, setRestaurantName] = useState("");
  const [restaurantCode, setRestaurantCode] = useState("");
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
      .select("plan, account_status, credits_remaining, credits_reset_at")
      .eq("user_id", session.session.user.id)
      .maybeSingle();

    if (!merchant) return;
    setPlan(merchant.plan || "trial");
    setAccountStatus(merchant.account_status || "active");
    setCredits(merchant.credits_remaining ?? 0);
    setCreditsResetAt(merchant.credits_reset_at || null);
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
        .select("id, name, code, plan, account_status, credits_remaining, credits_reset_at")
        .eq("user_id", session.session.user.id)
        .maybeSingle();

      if (!merchant) {
        router.push("/onboarding");
        return;
      }

      setMerchantId(merchant.id);
      setRestaurantName(merchant.name);
      setRestaurantCode(merchant.code || "");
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
      <div className="dash-shell">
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
  const critical = credits / totalCredits <= 0.05;
  const outOfCredits = credits <= 0;
  const isTrial = plan === "trial" || accountStatus === "trial";

  return (
    <div className="dash-shell">
      <div className="dash-top">
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <Link href="/" className="btn btn-outline" style={{ padding: "8px 12px" }}>
            <ArrowLeft size={16} /> Home
          </Link>
          <div>
            <div className="dash-title">Rekap · Dashboard</div>
            <div style={{ fontSize: 12, color: "var(--muted)" }}>
              {restaurantName}
              {restaurantCode && (
                <>
                  {" · "}Code: <strong>{restaurantCode}</strong>
                </>
              )}
            </div>
          </div>
        </div>
        <div className="dash-actions">
          <Link href="/cashiers" className="btn btn-outline">
            <UserPlus size={16} /> Cashiers
          </Link>
          <Link href="/promotions" className="btn btn-outline">
            <Gift size={16} /> Promotions
          </Link>
          <Link href="/surveys" className="btn btn-outline">
            <MessageSquare size={16} /> Surveys
          </Link>
          <Link href="/messages" className="btn btn-outline">
            <Inbox size={16} /> Messages
          </Link>
          <Link href="/cashier-login" className="btn btn-primary">
            <Phone size={16} /> Cashier Sign-in
          </Link>
          <button className="btn btn-outline" onClick={handleLogout}>
            <LogOut size={16} /> Logout
          </button>
        </div>
      </div>

      {outOfCredits ? (
        <div className="trial-banner trial-expired">
          <div className="trial-banner-top">
            <span className="trial-title">
              <Coins size={15} style={{ verticalAlign: "middle", marginRight: 6 }} />
              Out of credits
            </span>
          </div>
          <div className="trial-sub">
            All outbound messages are paused. Choose a plan or top up to keep capturing customers
            and sending surveys.
          </div>
          <div style={{ marginTop: 12 }}>
            <Link href="/pricing" className="btn btn-primary">
              Choose a plan
            </Link>
          </div>
        </div>
      ) : isTrial ? (
        <div className="trial-banner">
          <div className="trial-banner-top">
            <span className="trial-title">Free trial · 30 credits</span>
          </div>
          <div className="trial-sub">
            All features are unlocked during your trial. Choose a plan when you're ready to scale.
          </div>
          <div style={{ marginTop: 12 }}>
            <Link href="/pricing" className="btn btn-outline">
              View plans
            </Link>
          </div>
        </div>
      ) : null}

      <div className="credit-bar">
        <div className="credit-bar-top">
          <span
            className="credit-bar-title"
            style={{ display: "flex", alignItems: "center", gap: 6 }}
          >
            <Coins size={16} color="var(--accent)" /> Message credits
          </span>
          <span className="credit-bar-sub">
            {credits} / {totalCredits} remaining · Plan: {plan}
          </span>
        </div>
        <div className="credit-progress">
          <div
            className={`credit-progress-fill ${low ? "low" : ""}`}
            style={{ width: `${percentUsed}%` }}
          />
        </div>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            fontSize: 12,
            color: "var(--muted)",
            marginTop: 8,
          }}
        >
          <span>
            {outOfCredits
              ? "0 credits — top up or renew to send messages"
              : critical
              ? "Almost out of credits"
              : low
              ? "Low balance — top up soon"
              : `${percentUsed}% used`}
          </span>
          <span>
            {isTrial
              ? "Trial credits"
              : creditsResetAt
              ? `Resets ${new Date(creditsResetAt).toLocaleDateString()}`
              : ""}
          </span>
        </div>
      </div>

      <div className="sentiment-bar">
        <div>
          <div style={{ fontSize: 12, color: "var(--muted)" }}>Average sentiment</div>
          <div className="sentiment-score">
            {stats.avgRating > 0 ? `${stats.avgRating.toFixed(1)} / 5` : "No ratings yet"}
          </div>
        </div>
        <div style={{ textAlign: "right", fontSize: 13, color: "var(--muted)" }}>
          {stats.responses} response{stats.responses === 1 ? "" : "s"}
        </div>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-label">Customers</div>
          <div className="stat-value">{stats.totalClients}</div>
          <div className="stat-sub">Captured base</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Visits</div>
          <div className="stat-value">{stats.totalVisits}</div>
          <div className="stat-sub">Logged total</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Returning</div>
          <div className="stat-value">{stats.returning}</div>
          <div className="stat-sub">2+ visits</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Lapsed</div>
          <div className="stat-value">{stats.lapsed}</div>
          <div className="stat-sub">90+ days away</div>
        </div>
      </div>

      <div className="dash-card">
        <div className="dash-card-header">
          <span className="dash-card-title">
            <Users
              size={18}
              style={{ verticalAlign: "middle", marginRight: 6, color: "var(--accent)" }}
            />
            Customer Base
          </span>
          <span style={{ fontSize: 12, color: "var(--muted)" }}>{clients.length} total</span>
        </div>

        {clients.length === 0 ? (
          <p style={{ fontSize: 14, color: "var(--muted)" }}>
            No customers yet. Use the Cashier screen to add the first one.
          </p>
        ) : (
          <div style={{ overflowX: "auto" }}>
            <table className="client-table">
              <thead>
                <tr>
                  <th>Phone</th>
                  <th>Visits</th>
                  <th>Last Visit</th>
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
