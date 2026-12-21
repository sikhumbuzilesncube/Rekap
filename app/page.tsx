export default function Home() {
  return (
    <main className="min-h-screen bg-white text-stone-900">
      <header className="border-b border-stone-200">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-2">
            <span className="text-xl font-semibold tracking-tight">Rekap</span>
            <span className="text-xs text-stone-500">by GatekeeperAI</span>
          </div>
          <a
            href="#pilot"
            className="rounded-lg bg-orange-700 px-4 py-2 text-sm font-medium text-white hover:bg-orange-800"
          >
            Book a free pilot
          </a>
        </div>
      </header>

      <section className="bg-stone-50">
        <div className="mx-auto max-w-6xl px-6 py-24 text-center">
          <p className="mb-4 text-sm font-medium uppercase tracking-wider text-orange-700">
            Built for Zimbabwe restaurants
          </p>
          <h1 className="mx-auto max-w-3xl text-4xl font-semibold leading-tight tracking-tight sm:text-6xl">
            Know your customers. Bring them back.
          </h1>
          <p className="mx-auto mt-6 max-w-2xl text-lg text-stone-600">
            One WhatsApp message after every visit. The customer replies with a single emoji.
            Rekap turns that into real feedback, a customer list you own, and promotions that
            bring people back.
          </p>
          <a
            href="#pilot"
            className="mt-10 inline-block rounded-lg bg-orange-700 px-6 py-3 text-sm font-medium text-white hover:bg-orange-800"
          >
            Book a free 2-month pilot
          </a>
        </div>
      </section>

      <footer className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-6 py-10 text-sm text-stone-500 sm:flex-row">
        <p>
          <span className="font-semibold text-stone-900">Rekap</span> — a GatekeeperAI product
        </p>
        <p>Harare, Zimbabwe · Pay via PayNow</p>
      </footer>
    </main>
  );
}
