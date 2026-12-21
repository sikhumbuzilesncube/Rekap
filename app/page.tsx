import {
  MessageSquareHeart,
  Users,
  Repeat,
  Gift,
  Star,
  AlertTriangle,
  ArrowRight,
  Check,
} from "lucide-react";

export default function Home() {
  return (
    <div className="min-h-screen">
      {/* NAV */}
      <header className="sticky top-0 z-50 border-b border-line bg-bg/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-2">
            <span className="text-xl font-semibold tracking-tight">Rekap</span>
            <span className="hidden text-xs text-muted sm:inline">by GatekeeperAI</span>
          </div>
          <nav className="hidden items-center gap-8 text-sm text-muted md:flex">
            <a href="#how-it-works" className="hover:text-ink">How it works</a>
            <a href="#features" className="hover:text-ink">Features</a>
            <a href="#pricing" className="hover:text-ink">Pricing</a>
            <a href="#faq" className="hover:text-ink">FAQ</a>
          </nav>
          <a
            href="#pilot"
            className="rounded-lg bg-accent px-4 py-2 text-sm font-medium text-white transition hover:bg-accent-hover"
          >
            Book a free pilot
          </a>
        </div>
      </header>

      {/* HERO */}
      <section className="border-b border-line bg-bg-subtle">
        <div className="mx-auto max-w-6xl px-6 py-24 text-center">
          <p className="mb-4 text-sm font-medium uppercase tracking-wider text-accent">
            Built for Zimbabwe restaurants
          </p>
          <h1 className="mx-auto max-w-3xl text-4xl font-semibold leading-tight tracking-tight sm:text-6xl">
            Know your customers.
            <br />
            Bring them back.
          </h1>
          <p className="mx-auto mt-6 max-w-2xl text-lg text-muted">
            One WhatsApp message after every visit. The customer replies with a single emoji.
            Rekap turns that into real feedback, a customer list you own, and promotions that bring
            people back.
          </p>
          <div className="mt-10 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <a
              href="#pilot"
              className="inline-flex items-center gap-2 rounded-lg bg-accent px-6 py-3 text-sm font-medium text-white transition hover:bg-accent-hover"
            >
              Book a free 2-month pilot <ArrowRight className="h-4 w-4" />
            </a>
            <a
              href="#how-it-works"
              className="rounded-lg border border-line bg-bg px-6 py-3 text-sm font-medium text-ink transition hover:bg-bg-subtle"
            >
              See how it works
            </a>
          </div>
          <p className="mt-6 text-xs text-muted">
            No forms. No QR codes. No app to install. Works with your phone at the till.
          </p>
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section id="how-it-works" className="border-b border-line">
        <div className="mx-auto max-w-6xl px-6 py-24">
          <div className="mb-14 text-center">
            <h2 className="text-3xl font-semibold tracking-tight">Four steps. Ten seconds at the till.</h2>
            <p className="mx-auto mt-3 max-w-xl text-muted">
              Your cashier captures a phone number. Everything else happens automatically.
            </p>
          </div>
          <div className="grid gap-8 md:grid-cols-4">
            {[
              {
                n: "01",
                title: "Capture",
                text: "At payment, your cashier takes the customer's number. It takes 10 seconds, with consent.",
              },
              {
                n: "02",
                title: "Survey",
                text: "30 minutes later, the customer gets a WhatsApp: How was your visit? They reply with one emoji.",
              },
              {
                n: "03",
                title: "Build your base",
                text: "Every customer is now in your database — who's new, who's returning, who's drifting away.",
              },
              {
                n: "04",
                title: "Bring them back",
                text: "Send birthday offers, welcome offers, and we miss you discounts automatically.",
              },
            ].map((s) => (
              <div key={s.n} className="rounded-xl border border-line p-6">
                <span className="text-sm font-medium text-accent">{s.n}</span>
                <h3 className="mt-3 text-lg font-semibold">{s.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted">{s.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FEATURES */}
      <section id="features" className="border-b border-line bg-bg-subtle">
        <div className="mx-auto max-w-6xl px-6 py-24">
          <div className="mb-14 text-center">
            <h2 className="text-3xl font-semibold tracking-tight">Three things you finally own</h2>
            <p className="mx-auto mt-3 max-w-xl text-muted">
              Feedback, customer retention, and promotions — all working together.
            </p>
          </div>
          <div className="grid gap-6 md:grid-cols-3">
            {[
              {
                icon: MessageSquareHeart,
                title: "Real feedback",
                points: [
                  "Emoji ratings, no forms",
                  "Negative alerts in under an hour",
                  "Google review funnel for happy guests",
                ],
              },
              {
                icon: Users,
                title: "Your customer base",
                points: [
                  "Every customer captured with consent",
                  "Visit history and retention tracking",
                  "Know who's new, returning, and lapsed",
                ],
              },
              {
                icon: Gift,
                title: "Promotions that work",
                points: [
                  "Birthday offers for loyal customers",
                  "Welcome offers for new customers",
                  "We miss you discounts for lapsed customers",
                ],
              },
            ].map((f) => (
              <div key={f.title} className="rounded-xl border border-line bg-bg p-6">
                <f.icon className="h-6 w-6 text-accent" />
                <h3 className="mt-4 text-lg font-semibold">{f.title}</h3>
                <ul className="mt-4 space-y-2">
                  {f.points.map((p) => (
                    <li key={p} className="flex items-start gap-2 text-sm text-muted">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-success" />
                      {p}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* DARK INSIGHTS */}
      <section className="border-b border-line bg-ink text-white">
        <div className="mx-auto max-w-6xl px-6 py-24">
          <div className="grid gap-12 md:grid-cols-2 md:items-center">
            <div>
              <h2 className="text-3xl font-semibold tracking-tight">
                Your numbers, without the guesswork
              </h2>
              <p className="mt-4 text-white/70">
                Every visit tells you something. Rekap shows you the signal — what customers think,
                who is coming back, and what to do next.
              </p>
              <ul className="mt-8 space-y-4">
                {[
                  { icon: Star, text: "Daily sentiment score and trends" },
                  { icon: Repeat, text: "Retention rate — who returns and how often" },
                  { icon: AlertTriangle, text: "Instant alerts when a customer is unhappy" },
                  { icon: Users, text: "Capture rate per cashier, per shift" },
                ].map((item) => (
                  <li key={item.text} className="flex items-center gap-3 text-sm">
                    <item.icon className="h-5 w-5 text-accent" />
                    <span className="text-white/90">{item.text}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/5 p-6">
              <p className="text-sm text-white/60">Example · This week</p>
              <div className="mt-4 grid grid-cols-2 gap-4">
                <div className="rounded-xl bg-white/10 p-4">
                  <p className="text-xs text-white/60">Sentiment</p>
                  <p className="mt-1 text-2xl font-semibold">4.2 / 5</p>
                </div>
                <div className="rounded-xl bg-white/10 p-4">
                  <p className="text-xs text-white/60">Return rate</p>
                  <p className="mt-1 text-2xl font-semibold">63%</p>
                </div>
                <div className="rounded-xl bg-white/10 p-4">
                  <p className="text-xs text-white/60">Capture rate</p>
                  <p className="mt-1 text-2xl font-semibold">78%</p>
                </div>
                <div className="rounded-xl bg-white/10 p-4">
                  <p className="text-xs text-white/60">Won back</p>
                  <p className="mt-1 text-2xl font-semibold">7</p>
                </div>
              </div>
              <p className="mt-4 text-xs text-white/50">
                Illustrative dashboard metrics.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* PRICING */}
      <section id="pricing" className="border-b border-line">
        <div className="mx-auto max-w-6xl px-6 py-24">
          <div className="mb-14 text-center">
            <h2 className="text-3xl font-semibold tracking-tight">Simple monthly pricing</h2>
            <p className="mx-auto mt-3 max-w-xl text-muted">
              All plans include surveys, the customer base, dashboard, and promotions. Pay via
              PayNow — EcoCash, card, or zipit.
            </p>
          </div>
          <div className="grid gap-6 md:grid-cols-3">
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
              <div
                key={p.name}
                className={`rounded-xl border p-6 ${
                  p.featured
                    ? "border-accent bg-bg ring-1 ring-accent"
                    : "border-line bg-bg"
                }`}
              >
                {p.featured && (
                  <span className="mb-3 inline-block rounded-full bg-accent/10 px-3 py-1 text-xs font-medium text-accent">
                    Most popular
                  </span>
                )}
                <h3 className="text-lg font-semibold">{p.name}</h3>
                <p className="mt-1 text-sm text-muted">{p.desc}</p>
                <p className="mt-4 text-3xl font-semibold">
                  {p.price}
                  <span className="text-sm font-normal text-muted"> / month</span>
                </p>
                <p className="mt-2 text-sm text-muted">{p.credits}</p>
                <a
                  href="#pilot"
                  className={`mt-6 block rounded-lg px-4 py-2 text-center text-sm font-medium transition ${
                    p.featured
                      ? "bg-accent text-white hover:bg-accent-hover"
                      : "border border-line hover:bg-bg-subtle"
                  }`}
                >
                  Start with {p.name}
                </a>
              </div>
            ))}
          </div>
          <p className="mt-6 text-center text-xs text-muted">
            Top-ups available. Annual plans save 2 months. Surveys always send, even if credits run low.
          </p>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="border-b border-line bg-bg-subtle">
        <div className="mx-auto max-w-3xl px-6 py-24">
          <h2 className="mb-10 text-center text-3xl font-semibold tracking-tight">
            Questions restaurants ask
          </h2>
          <div className="space-y-6">
            {[
              {
                q: "Will my cashiers actually capture numbers?",
                a: "It takes about 10 seconds. We train your team on-site and show you capture rate per cashier on the dashboard, so you can see who is doing it and coach where needed.",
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
              <div key={item.q} className="rounded-xl border border-line bg-bg p-6">
                <h3 className="font-semibold">{item.q}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted">{item.a}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section id="pilot" className="border-b border-line">
        <div className="mx-auto max-w-4xl px-6 py-24 text-center">
          <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">
            Try Rekap free for 2 months
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-muted">
            We are onboarding a small number of Zimbabwe restaurants for a free pilot. No cost, no
            commitment — in exchange for honest feedback.
          </p>
          <a
            href="https://wa.me/"
            className="mt-8 inline-flex items-center gap-2 rounded-lg bg-accent px-6 py-3 text-sm font-medium text-white transition hover:bg-accent-hover"
          >
            Book a free pilot on WhatsApp <ArrowRight className="h-4 w-4" />
          </a>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="bg-bg">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-6 py-10 text-sm text-muted sm:flex-row">
          <p>
            <span className="font-semibold text-ink">Rekap</span> — a GatekeeperAI product
          </p>
          <p>Harare, Zimbabwe · Pay via PayNow</p>
        </div>
      </footer>
    </div>
  );
}
