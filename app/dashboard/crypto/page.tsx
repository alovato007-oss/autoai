import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { fetchBinanceMarketSnapshot, type CryptoMarketSnapshot } from "@/lib/crypto/market-data.mjs";

export const dynamic = "force-dynamic";
export const revalidate = 0;

function formatPrice(value: number) {
  return new Intl.NumberFormat("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: value < 1 ? 6 : 2
  }).format(value);
}

export default async function CryptoOperationsPage() {
  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  if (!claims?.claims) redirect("/login?next=/dashboard/crypto");

  let snapshot: CryptoMarketSnapshot | null = null;
  let marketUnavailable = false;

  try {
    snapshot = await fetchBinanceMarketSnapshot();
  } catch {
    marketUnavailable = true;
  }

  return (
    <main className="engineering-shell">
      <header className="engineering-header">
        <div>
          <div className="engineering-kicker">AUTOAI / JARVIS · PERSONAL OPERATIONS</div>
          <h1>Crypto Operations</h1>
          <p>Read-only market intelligence for your personal crypto accumulation system.</p>
        </div>
        <Link className="engineering-back" href="/dashboard">← Back to AutoAI</Link>
      </header>

      <div className="engineering-meta">
        <span>Provider: <b>Binance public market data</b></span>
        <span>Permission: <b>READ ONLY</b></span>
        <span>Watchlist: <b>BTC · ETH · SOL · XRP · USDC</b></span>
        <span>Updated: <b>{snapshot ? new Date(snapshot.fetchedAt).toLocaleString() : "Unavailable"}</b></span>
      </div>

      {marketUnavailable && (
        <div className="engineering-alert" role="status">
          Live market data is temporarily unavailable. No price or balance has been fabricated. Refresh this page to retry.
        </div>
      )}

      <section className="engineering-metrics">
        <div className="engineering-metric"><span>Tracked assets</span><b>{snapshot?.assets.length ?? "—"}</b></div>
        <div className="engineering-metric"><span>Data source</span><b style={{ fontSize: 19 }}>Binance</b></div>
        <div className="engineering-metric"><span>Trading access</span><b style={{ fontSize: 19 }}>Disabled</b></div>
        <div className="engineering-metric"><span>Wallet balance</span><b style={{ fontSize: 19 }}>Not connected</b></div>
      </section>

      <section className="engineering-panel">
        <div className="engineering-section-head">
          <div>
            <div className="engineering-kicker">MARKET INTELLIGENCE</div>
            <h2>Live watchlist</h2>
          </div>
          <span className={snapshot ? "engineering-live" : "engineering-fail"}>
            {snapshot ? "FEED AVAILABLE" : "FEED UNAVAILABLE"}
          </span>
        </div>

        {snapshot ? (
          <div className="engineering-list">
            {snapshot.assets.map((asset) => (
              <div className="engineering-row" key={asset.symbol}>
                <div>
                  <b>{asset.asset} <span style={{ color: "#8290a2", fontWeight: 400 }}>{asset.symbol}</span></b>
                  <small>Observed {new Date(asset.observedAt).toLocaleString()} · Source: Binance public</small>
                </div>
                <div style={{ textAlign: "right" }}>
                  <b>{formatPrice(asset.price)} USDT</b>
                  <small style={{ color: asset.change24hPct === null ? "#9aa7b6" : asset.change24hPct >= 0 ? "#83e1aa" : "#ff9b9b" }}>
                    {asset.change24hPct === null ? "24h change unavailable" : `${asset.change24hPct >= 0 ? "+" : ""}${asset.change24hPct.toFixed(2)}% · 24h`}
                  </small>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="engineering-empty">No current market observations are available.</p>
        )}
      </section>

      <div className="engineering-columns" style={{ marginTop: 16 }}>
        <section className="engineering-panel">
          <div className="engineering-kicker">CURRENT CAPABILITY</div>
          <h2>Market data only</h2>
          <p className="engineering-empty">This first live module reads public market prices. It does not connect to your Binance account, read wallet balances, earn rewards, or execute trades.</p>
        </section>
        <section className="engineering-panel">
          <div className="engineering-kicker">NEXT BUILD PHASE</div>
          <h2>Earnings and portfolio ledger</h2>
          <p className="engineering-empty">The next phases add verified no-deposit opportunities, a receipt-backed earnings ledger, private portfolio records, and JARVIS reporting after schema and security tests pass.</p>
        </section>
      </div>
      <p className="engineering-footnote" style={{ marginTop: 18 }}>
        Market prices are informational and can change quickly. A market price is not proof of an account balance or a recommendation to buy or sell.
      </p>
    </main>
  );
}
