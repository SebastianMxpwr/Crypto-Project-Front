// Datos de prueba compartidos por los specs del bot y del backtest.
import { signal } from '@angular/core';
import { BotStatus, MetricsDto, StrategyInfo } from './models';
import { StrategiesService } from './strategies.service';

export const metrics: MetricsDto = {
  totalReturnPct: 0, buyHoldReturnPct: 0, maxDrawdownPct: 0, sharpe: 0, winRatePct: 0, profitFactor: null,
  trades: 0, feesPaid: 0, killSwitchTriggered: false,
};
export const status = (o: Partial<BotStatus> = {}): BotStatus => ({
  state: 'stopped', mode: null, coinId: null, symbol: null, interval: null, strategy: null, strategyName: null, params: null, regimeFilter: false, seed: null,
  startedAt: null, initialCash: 1000, equity: 1000, cash: 1000, position: null, dayStartEquity: 1000,
  maxDailyLossPct: 5, killSwitchAt: null, metrics, candlesProcessed: 0, lastCandleTime: null, error: null, ...o,
});

export const STRATEGIES: StrategyInfo[] = [
  { id: 'sma-cross', name: 'Cruce de medias', description: 'Compra cuando la media rápida cruza sobre la lenta.', params: [
    { key: 'fast', label: 'Media rápida', min: 2, max: 200, step: 1, default: 20 },
    { key: 'slow', label: 'Media lenta', min: 3, max: 500, step: 1, default: 50 },
  ] },
  { id: 'breakout', name: 'Ruptura (Donchian)', description: 'Compra al romper el máximo.', params: [
    { key: 'entryN', label: 'Máximo de N velas', min: 5, max: 200, step: 1, default: 20 },
    { key: 'exitN', label: 'Mínimo de N velas', min: 2, max: 200, step: 1, default: 10 },
  ] },
];
/** Proveedor del catálogo falso para las pruebas. */
export const fakeStrategies = { provide: StrategiesService, useValue: { strategies: signal(STRATEGIES), error: signal(null) } };
