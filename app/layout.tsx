import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "TAO Lens — Bittensor Subnet Health & Validator Analyser",
  description:
    "Developer tool for Bittensor: live subnet health scores, metagraph anomaly checks, validator APY ranking and coldkey stake analysis. Free Taoswap API, no key, no account.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-ink-950 font-sans text-slate-200 antialiased">
        <div className="flex min-h-screen flex-col">
          <header className="border-b border-ink-700/60 bg-ink-900/80 backdrop-blur">
            <div className="mx-auto flex w-full max-w-7xl items-center justify-between gap-4 px-4 py-4 sm:px-6">
              <div className="flex items-center gap-3">
                <div aria-hidden className="flex h-9 w-9 items-center justify-center rounded-lg bg-accent font-mono text-lg font-bold text-ink-950">
                  τ
                </div>
                <div>
                  <p className="text-base font-bold leading-tight tracking-tight text-white sm:text-lg">TAO Lens</p>
                  <p className="text-xs leading-tight text-slate-400">Bittensor Subnet Health &amp; Validator Analyser</p>
                </div>
              </div>
              <span className="hidden rounded-full border border-ink-600 bg-ink-800 px-3 py-1 text-xs font-medium text-slate-300 sm:inline-block">
                Bittensor Global Hackathon 2026 · Track 2: Dev Tools
              </span>
            </div>
          </header>
          <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6">{children}</main>
          <footer className="border-t border-ink-700/60 py-4 text-center text-xs text-slate-500">
            Live data: Taoswap free API (api.taoswap.org, no key) + CoinGecko public API for TAO/USD. Health scores are a debugging heuristic, not financial advice. No funds move through this tool.
          </footer>
        </div>
      </body>
    </html>
  );
}
