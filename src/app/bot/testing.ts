// Datos de prueba compartidos por los specs del bot y del backtest.
import { BotStatus, MetricsDto } from './models';

export const metrics: MetricsDto = {
  totalReturnPct: 0, buyHoldReturnPct: 0, maxDrawdownPct: 0, sharpe: 0, winRatePct: 0, profitFactor: null,
  trades: 0, feesPaid: 0, killSwitchTriggered: false,
};
export const status = (o: Partial<BotStatus> = {}): BotStatus => ({
  state: 'stopped', mode: null, coinId: null, symbol: null, interval: null, fast: null, slow: null, seed: null,
  startedAt: null, initialCash: 1000, equity: 1000, cash: 1000, position: null, dayStartEquity: 1000,
  maxDailyLossPct: 5, killSwitchAt: null, metrics, candlesProcessed: 0, lastCandleTime: null, error: null, ...o,
});
