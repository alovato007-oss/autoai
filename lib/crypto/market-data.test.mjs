import test from "node:test";
import assert from "node:assert/strict";
import { fetchBinanceMarketSnapshot, normalizeBinanceTickers } from "./market-data.mjs";

const rows = [
  { symbol: "SOLUSDT", lastPrice: "150.25", priceChangePercent: "2.5", volume: "1234", closeTime: 1760000000000 },
  { symbol: "BTCUSDT", lastPrice: "60000", priceChangePercent: "-1.25", volume: "50", closeTime: 1760000000000 },
  { symbol: "DOGEUSDT", lastPrice: "0.1", priceChangePercent: "3", volume: "999", closeTime: 1760000000000 },
  { symbol: "ETHUSDT", lastPrice: "3000", priceChangePercent: "0.75", volume: "100", closeTime: 1760000000000 },
  { symbol: "XRPUSDT", lastPrice: "0.6", priceChangePercent: "-0.2", volume: "500", closeTime: 1760000000000 },
  { symbol: "USDCUSDT", lastPrice: "1.0001", priceChangePercent: "0.01", volume: "10000", closeTime: 1760000000000 }
];

test("normalizes supported assets in stable watchlist order and excludes unsupported symbols", () => {
  const snapshot = normalizeBinanceTickers(rows, "2026-11-30T12:00:00.000Z");
  assert.deepEqual(snapshot.assets.map((asset) => asset.asset), ["BTC", "ETH", "SOL", "XRP", "USDC"]);
  assert.equal(snapshot.assets[0].price, 60000);
  assert.equal(snapshot.assets[0].change24hPct, -1.25);
  assert.equal(snapshot.assets[0].source, "binance_public");
  assert.equal(snapshot.assets[0].observedAt, "2025-10-09T08:53:20.000Z");
});

test("rejects malformed prices and fails when no supported valid tickers remain", () => {
  const snapshot = normalizeBinanceTickers([{ symbol: "BTCUSDT", lastPrice: "NaN" }]);
  assert.equal(snapshot.assets.length, 0);
  assert.throws(() => normalizeBinanceTickers([{ symbol: "DOGEUSDT", lastPrice: "0.1" }]), /No valid supported market tickers/);
});

test("fetches only the configured public watchlist and returns normalized observations", async () => {
  let requestedUrl = "";
  const fetchImpl = async (url) => {
    requestedUrl = String(url);
    return { ok: true, json: async () => rows };
  };
  const snapshot = await fetchBinanceMarketSnapshot({
    fetchImpl,
    now: () => new Date("2026-11-30T12:00:00.000Z"),
    signal: new AbortController().signal
  });
  assert.match(requestedUrl, /api\.binance\.com\/api\/v3\/ticker\/24hr/);
  assert.deepEqual(snapshot.assets.map((asset) => asset.asset), ["BTC", "ETH", "SOL", "XRP", "USDC"]);
});

test("surfaces provider HTTP errors instead of returning a false empty balance", async () => {
  const fetchImpl = async () => ({ ok: false, status: 503 });
  await assert.rejects(
    fetchBinanceMarketSnapshot({ fetchImpl, signal: new AbortController().signal }),
    /Binance market request failed: 503/
  );
});
