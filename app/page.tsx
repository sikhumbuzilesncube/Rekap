import {
  MessageSquare,
  Users,
  Repeat,
  Gift,
  Star,
  AlertTriangle,
  ArrowRight,
  Check,
  Phone,
  BarChart3,
  ShieldCheck,
} from "lucide-react";

export default function Home() {
  return (
    <div>
      <header className="nav">
        <div className="container nav-inner">
          <div className="brand">
            <span className="brand-name">Rekap</span>
            <span className="brand-sub">by GatekeeperAI</span>
          </div>
          <nav className="nav-links">
            <a href="#how-it-works">How it works</a>
            <a href="#features">Features</a>
            <a href="#insights">Insights</a>
            <a href="#pricing">Pricing</a>
            <a href="#faq">FAQ</a>
          </nav>
          <a href="/login" className="btn btn-primary">
            Log in
          </a>
        </div>
      </header>

      <section className="hero">
        <div className="container">
          <p className="eyebrow">Customer retention platform for restaurants</p>
          <h1>
            Know your customers.
            <br />
            Bring them back.
          </h1>
          <p>
            One message after every visit. The customer replies with a single emoji. Rekap turns
            that into real feedback, a customer list you own, and promotions that bring people back.
          </p>
          <div className="hero-actions">
            <a href="/login" className="btn btn-primary">
              Start free pilot <ArrowRight size={16} />
            </a>
            <a href="#how-it-works" className="btn btn-outline">
              See how it works
            </a>
          </div>
          <p className="hero-note">
            No forms. No QR codes. No app to install. Runs on the phone at your till.
          </p>
        </div>
      </section>

      {/* TRUST STRIP */}
      <section className="trust-strip">
        <div className="container trust-grid">
          <div>
            <div className="trust-num">10 sec</div>
            <div className="trust-label">At the till per customer</div>
          </div>
          <div>
            <div className="trust-num">1 emoji</div>
            <div className="trust-label">To rate every visit</div>
          </div>
          <div>
            <div className="trust-num">0 apps</div>
            <div className="trust-label">For customers to install</div>
          </div>
          <div>
            <div className="trust-num">100%</div>
            <div className="trust-label">Customer data you own</div>
          </div>
        </div>
      </section>

      <section id="how-it-works" className="section">
        <div className="container">
          <div className="section-header">
            <h2>Four steps. Ten seconds at the till.</h2>
            <p>Your cashier captures a phone number. Everything else happens automatically.</p>
          </div>
          <div className="grid-4">
            {[
              {
                n: "01",
                title: "Capture",
                text: "At payment, the cashier takes the customer's number. Ten seconds, with clear consent.",
              },
              {
                n: "02",
                title: "Survey",
                text: "After the visit, the customer gets one message: How was your visit? They reply with one emoji.",
              },
              {
                n: "03",
                title: "Build your base",
                text: "Every customer is now in your database — who is new, who returns, who is drifting away.",
              },
              {
                n: "04",
                title: "Bring them back",
                text: "Send birthday offers, welcome offers, and we-miss-you discounts automatically.",
              },
            ].map((s) => (
              <div key={s.n} className="card">
                <span className="step-num">{s.n}</span>
                <h3>{s.title}</h3>
                <p>{s.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="features" className="section section-subtle">
        <div className="container">
          <div className="section-header">
            <h2>Three things you finally own</h2>
            <p>Feedback, customer retention, and promotions — working together in one platform.</p>
          </div>
          <div className="grid-3">
            {[
              {
                icon: MessageSquare,
                title: "Real feedback",
                points: [
                  "Emoji ratings, no forms",
                  "Negative alerts within the hour",
                  "Google review funnel for happy guests",
                ],
              },
              {
                icon: Users,
                title: "Your customer base",
                points: [
                  "Every customer captured with consent",
                  "Visit history and retention tracking",
                  "Know who is new, returning, and lapsed",
                ],
              },
              {
                icon: Gift,
                title: "Promotions that work",
                points: [
                  "Birthday offers for loyal customers",
                  "Welcome offers for new customers",
                  "Win-back discounts for lapsed customers",
                ],
              },
            ].map((f) => {
              const Icon = f.icon;
              return (
                <div key={f.title} className="card">
                  <Icon size={22} color="#C2410C" />
                  <h3>{f.title}</h3>
                  <ul className="feature-list">
                    {f.points.map((p) => (
                      <li key={p}>
                        <Check size={15} className="check" />
                        {p}
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <section id="insights" className="section-dark">
        <div className="container grid-2">
          <div>
            <h2>Your numbers, without the guesswork</h2>
            <p>
              Every visit tells you something. Rekap shows the signal — what customers think, who
              is coming back, and what to do next.
            </p>
            <ul className="dark-list">
              {[
                { icon: Star, text: "Daily sentiment score and trends" },
                { icon: Repeat, text: "Retention rate — who returns and how often" },
                { icon: AlertTriangle, text: "Instant alerts when a customer is unhappy" },
                { icon: BarChart3, text: "Capture rate per cashier, per shift" },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <li key={item.text}>
                    <Icon size={18} />
                    {item.text}
                  </li>
                );
              })}
            </ul>
          </div>
          <div className="metrics-card">
            <p style={{ color: "rgba(255,255,255,0.6)", fontSize: 13 }}>
              Example · This week
            </p>
            <div className="metrics-grid">
              <div className="metric">
                <div className="metric-label">Sentiment</div>
                <div className="metric-value">4.2 / 5</div>
              </div>
              <div className="metric">
                <div className="metric-label">Return rate</div>
                <div className="metric-value">63%</div>
              </div>
              <div className="metric">
                <div className="metric-label">Capture rate</div>
                <div className="metric-value">78%</div>
              </div>
              <div className="metric">
                <div className="metric-label">Won back</div>
                <div className="metric-value">7</div>
              </div>
            </div>
            <p style={{ color: "rgba(255,255,255,0.5)", fontSize: 12, marginTop: 16 }}>
              Illustrative dashboard metrics.
            </p>
          </div>
        </div>
      </section>

      <section id="pricing" className="section">
        <div className="container">
          <div className="section-header">
            <h2>Simple monthly pricing</h2>
            <p>
              All plans include surveys, the customer base, dashboard, and promotions. Pay via
              PayNow — EcoCash, card, or zipit.
            </p>
          </div>
          <div className="grid-3">
            {[
              {
                name: "Starter",
                price: "$20",
                desc: "Small independent restaurant",
                credits: "300 messages / month",
              },
              {
                name: "Growth",
                price: "$40",
                desc: "Busy restaurant",
                credits: "800 messages / month",
                featured: true,
              },
              {
                name: "Pro",
                price: "$75",
                desc: "Large restaurant or small chain",
                credits: "1,800 messages / month",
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
                <a href="/login" className={`btn ${p.featured ? "btn-primary" : "btn-outline"}`}>
                  Start with {p.name}
                </a>
              </div>
            ))}
          </div>
          <p style={{ textAlign: "center", fontSize: 12, color: "var(--muted)", marginTop: 24 }}>
            Top-ups available. Annual plans save 2 months. Surveys always send, even if credits run
            low.
          </p>
        </div>
      </section>

      <section id="faq" className="section section-subtle">
        <div className="container" style={{ maxWidth: 780 }}>
          <div className="section-header">
            <h2>Questions restaurants ask</h2>
          </div>
          {[
            {
              q: "Will my cashiers actually capture numbers?",
              a: "It takes about 10 seconds. We train your team on-site and show capture rate per cashier on the dashboard, so you can see who is doing it and coach where needed.",
            },
            {
              q: "Do customers reply?",
              a: "Emoji replies are far easier than forms. During the pilot we track response rate and tune timing and wording to get the best reply rate.",
            },
            {
              q: "What if a customer doesn't have WhatsApp?",
              a: "Rekap automatically falls back to SMS if WhatsApp isn't available or isn't delivered.",
            },
            {
              q: "What happens if the internet is down?",
              a: "The cashier app works offline and syncs when you're back online. No lost captures.",
            },
            {
              q: "Do I need to change my POS?",
              a: "No. Rekap runs on your own phone or tablet at the till. It's an independent platform — no POS integration needed to start.",
            },
            {
              q: "Who owns the customer data?",
              a: "You do. We capture consent clearly, handle opt-outs automatically, and you can export your customer list at any time.",
            },
          ].map((item) => (
            <div key={item.q} className="faq-item">
              <h3>{item.q}</h3>
              <p>{item.a}</p>
            </div>
          ))}
        </div>
      </section>

      <section id="pilot" className="cta">
        <div className="container" style={{ maxWidth: 780 }}>
          <h2>Try Rekap free for 2 months</h2>
          <p>
            We are onboarding a small number of Zimbabwe restaurants for a free pilot. No cost, no
            commitment — in exchange for honest feedback.
          </p>
          <a href="/login" className="btn btn-primary">
            Start free pilot <ArrowRight size={16} />
          </a>
        </div>
      </section>

      <footer className="footer">
        <div className="container footer-inner">
          <p>
            <strong>Rekap</strong> — a GatekeeperAI product
          </p>
          <p style={{ display: "flex", alignItems: "center", gap: 6 }}>
            <ShieldCheck size={14} /> Harare, Zimbabwe · Pay via PayNow
          </p>
        </div>
      </footer>
    </div>
  );
}
