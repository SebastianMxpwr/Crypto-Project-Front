export interface PriceSnapshot {
  id: string;
  symbol: string;
  name: string;
  priceUsd: number;
  change24hPct: number | null; // null si CoinGecko no lo manda
  updatedAt: string;
}
