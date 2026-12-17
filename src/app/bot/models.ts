// Contrato B3 (back <-> front). No cambiar sin avisar al senior.
export type BotState = 'stopped' | 'running' | 'killed';
export type BotMode = 'demo' | 'online';
export interface CandleDto { time: number; open: number; high: number; low: number; close: number; volume: number }
export interface EquityPoint { time: number; equity: number }
export interface TradeDto {
  entryTime: string; exitTime: string; entryPrice: number; exitPrice: number; qty: number;
  netPnl: number; fees: number; reason: string;
}
export interface MetricsDto {
  totalReturnPct: number; buyHoldReturnPct: number; maxDrawdownPct: number; sharpe: number;
  winRatePct: number; profitFactor: number | null; trades: number; feesPaid: number; killSwitchTriggered: boolean;
}
export interface PositionDto { qty: number; entryPrice: number; stopPrice: number; entryTime: string }
export interface BotStatus {
  state: BotState; mode: BotMode | null; coinId: string | null; symbol: string | null; interval: string | null;
  fast: number | null; slow: number | null; seed: number | null; startedAt: string | null;
  initialCash: number; equity: number; cash: number; position: PositionDto | null;
  dayStartEquity: number; maxDailyLossPct: number; killSwitchAt: string | null;
  metrics: MetricsDto; candlesProcessed: number; lastCandleTime: string | null; error: string | null;
}
export interface BotSnapshot { status: BotStatus; candles: CandleDto[]; equity: EquityPoint[]; trades: TradeDto[] }
export interface StartRequest {
  mode: BotMode; coinId: string; interval: string; fast: number; slow: number; initialCash: number; seed?: number;
}

export interface BacktestRequest {
  source: 'synthetic' | 'binance'; coinId: string; interval: string; from?: string; to?: string;
  seed?: number; candles?: number; fast: number; slow: number; initialCash: number;
}
export interface BacktestResult { metrics: MetricsDto; equity: EquityPoint[]; trades: TradeDto[]; candlesCount: number }
export interface WalkForwardRequest { coinId: string; interval: string; from?: string; train: number; test: number; initialCash: number }
export interface WalkForwardWindow {
  index: number; testFrom: string; testTo: string; fast: number | null; slow: number | null;
  trainSharpe: number | null; testReturnPct: number; testTrades: number; killSwitch: boolean;
}
export interface WalkForwardResult { windows: WalkForwardWindow[]; outOfSample: MetricsDto; equity: EquityPoint[] }

export const COINS: { id: string; label: string }[] = [
  { id: 'bitcoin', label: 'Bitcoin (BTC)' },
  { id: 'ethereum', label: 'Ethereum (ETH)' },
  { id: 'solana', label: 'Solana (SOL)' },
  { id: 'ripple', label: 'XRP (XRP)' },
  { id: 'cardano', label: 'Cardano (ADA)' },
];
