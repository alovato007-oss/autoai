const WATCHLIST = Object.freeze([
  { asset: "BTC", symbol: "BTCUSDT" },
  { asset: "ETH", symbol: "ETHUSDT" },
  { asset: "SOL", symbol: "SOLUSDT" },
  { asset: "XRP", symbol: "XRPUSDT" },
  { asset: "USDC", symbol: "USDCUSDT" }
]);

function finiteNumber(value) {
  if (typeof value !== "string" && typeof value !== "number") return null;
  if (String(value).trim() === "") return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

function isoTimestamp(value, fallback) {
  const parsed = finiteNumber(value);
  if (parsed === null || parsed <= 0) return fallback;
  const date = new Date(parsed);
  return Number.isNaN(date.getTime()) ? fallback : date.toISOString();
}

export function normalizeBinanceTickers(payload, fetchedAt = new Date().toISOString()) {
  if (!Array.isArray(payload)) {
    throw new Error("Invalid Binance market payload: expected an array");
  }

  const bySymbol = new Map(
    payload
      .filter((row) => row && typeof row === "object" && typeof row.symbol === "string")
      .map((row) => [row.symbol, row])
  );

  const assets = WATCHLIST.flatMap(({ asset, symbol }) => {
    const row = bySymbol.get(symbol);
    if (!row) return [];

    const price = finiteNumber(row.lastPrice);
    if (price === null || price <= 0) return [];

    const change24hPct = finiteNumber(row.priceChangePercent);
    const volume24h = finiteNumber(row.volume);

    return [{
      asset,
      symbol,
      quoteCurrency: "USDT",
      price,
      change24hPct,
      volume24h: volume24h !== null && volume24h >= 0 ? volume24h : null,
      observedAt: isoTimestamp(row.closeTime, fetchedAt),
      fetchedAt,
      source: "binance_public"
    }];
  });

  if (assets.length === 0) {
    throw new Error("No valid supported market tickers were returned");
  }

  return {
    provider: "binance_public",
    quoteCurrency: "USDT",
    fetchedAt,
    assets
  };
}

export async function fetchBinanceMarketSnapshot({
  fetchImpl = fetch,
  now = () => new Date(),
  signal
} = {}) {
  const symbols = JSON.stringify(WATCHLIST.map(({ symbol }) => symbol));
  const url = `https://api.binance.com/api/v3/ticker/24hr?symbols=${encodeURIComponent(symbols)}`;
  const response = await fetchImpl(url, {
    method: "GET",
    headers: { Accept: "application/json" },
    cache: "no-store",
    signal: signal ?? AbortSignal.timeout(8000)
  });

  if (!response.ok) {
    throw new Error(`Binance market request failed: ${response.status}`);
  }

  const payload = await response.json();
  return normalizeBinanceTickers(payload, now().toISOString());
}

export const CRYPTO_WATCHLIST = WATCHLIST;
