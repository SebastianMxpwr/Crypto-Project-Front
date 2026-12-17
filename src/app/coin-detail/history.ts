export type HistoryRange = '7d' | '30d' | '1y';

export interface Candle {
  time: number; // segundos Unix UTC
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export interface CoinHistory {
  id: string;
  symbol: string;
  range: HistoryRange;
  interval: string;
  candles: Candle[];
}
