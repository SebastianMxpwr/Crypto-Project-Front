export type Side = 'buy' | 'sell';

export interface PortfolioTrade {
  id: number; coinId: string; side: Side; quantity: number; priceUsd: number; executedAt: number; // ms
}
export interface TradeRequest { coinId: string; side: Side; quantity: number; priceUsd?: number; executedAt?: number }

export interface Position {
  coinId: string; symbol: string; name: string; quantity: number; avgCostUsd: number; costBasisUsd: number;
  realizedPnlUsd: number; priceUsd: number | null; valueUsd: number | null;
  unrealizedPnlUsd: number | null; unrealizedPct: number | null;
}
export interface Totals {
  costBasisUsd: number; realizedPnlUsd: number; valueUsd: number | null;
  unrealizedPnlUsd: number | null; totalPnlUsd: number | null;
}
export interface PortfolioDto { positions: Position[]; totals: Totals }
