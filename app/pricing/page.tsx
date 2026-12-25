"use client";

import Link from "next/link";
import { ArrowLeft, Check } from "lucide-react";

export default function PricingPage() {
  return (
    <div className="dash-shell">
      <div className="dash-top">
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <Link href="/dashboard" className="btn btn-outline" style={{ padding: "8px 12px" }}>
            <ArrowLeft size={16} /> Dashboard
          </Link>
          <span className="dash-title">Rekap · Choose a plan</span>
        </div>
      </div>

      <div className="section-header" style={{ marginBottom: 24 }}>
        <h2>Choose your plan</h2>
        <p>Simple monthly pricing. Pay via PayNow — EcoCash, card, or zipit.</p>
      </div>

      <div className="grid-3">
        {[
          {
            name: "Starter",
            price: "$30",
            credits: "300 messages / month",
            desc: "Small independent restaurant",
          },
          {
            name: "Growth",
            price: "$50",
            credits: "800 messages / month",
            desc: "Busy restaurant",
            featured: true,
          },
          {
            name: "Pro",
            price: "$80",
            credits: "1,800 messages / month",
            desc: "Large restaurant or small chain",
          },
        ].map((p) => (
          <div key={p.name} className={`pricing-card ${p.featured ? "featured" : ""}`}>
            {p.featured && <span className="badge">Most popular</span>}
            <h3>{p.name}</h3>
            <p style={{ fontSize: 14, color: "var(--muted)", marginTop: 4 }}>{p.desc}</p>
            <div className="price">
              {p.price}
              <span> / month</span>
            </div>
            <div className="credits">{p.credits}</div>
            <button
              type="button"
              className={`btn ${p.featured ? "btn-primary" : "btn-outline"}`}
              style={{ width: "100%", marginTop: 20 }}
              onClick={() => alert(`PayNow checkout for ${p.name} — coming next.`)}
            >
              Pay {p.price} via PayNow
            </button>
          </div>
        ))}
      </div>

      <p style={{ textAlign: "center", fontSize: 12, color: "var(--muted)", marginTop: 24 }}>
        1 credit = 1 outbound message. Top-ups available. Annual plans save 2 months.
      </p>
    </div>
  );
}
