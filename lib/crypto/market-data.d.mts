export type CryptoMarketAsset = {
  asset: "BTC" | "ETH" | "SOL" | "XRP" | "USDC";
  symbol: string;
  quoteCurrency: "USDT";
  price: number;
  change24hPct: number | null;
  volume24h: number | null;
  observedAt: string;
  fetchedAt: string;
  source: "binance_public";
};

export type CryptoMarketSnapshot = {
  provider: "binance_public";
  quoteCurrency: "USDT";
  fetchedAt: string;
  assets: CryptoMarketAsset[];
};

export function normalizeBinanceTickers(payload: unknown, fetchedAt?: string): CryptoMarketSnapshot;
export function fetchBinanceMarketSnapshot(options?: {
  fetchImpl?: typeof fetch;
  now?: () => Date;
  signal?: AbortSignal;
}): Promise<CryptoMarketSnapshot>;
export const CRYPTO_WATCHLIST: ReadonlyArray<{ asset: string; symbol: string }>;
