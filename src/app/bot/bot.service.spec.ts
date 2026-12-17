import { TestBed } from '@angular/core/testing';
import { BOT_HUB_FACTORY, BotHub, BotService } from './bot.service';
import { BotSnapshot, BotStatus, MetricsDto } from './models';

class FakeHub implements BotHub {
  handlers: Record<string, (...a: any[]) => void> = {};
  on(e: string, h: (...a: any[]) => void) { this.handlers[e] = h; }
  onreconnecting(h: () => void) { this.handlers['reconnecting'] = h; }
  onreconnected(h: () => void) { this.handlers['reconnected'] = h; }
  onclose(h: () => void) { this.handlers['close'] = h; }
  start() { return Promise.resolve(); }
}

export const metrics: MetricsDto = {
  totalReturnPct: 0, buyHoldReturnPct: 0, maxDrawdownPct: 0, sharpe: 0, winRatePct: 0, profitFactor: null,
  trades: 0, feesPaid: 0, killSwitchTriggered: false,
};
export const status = (o: Partial<BotStatus> = {}): BotStatus => ({
  state: 'stopped', mode: null, coinId: null, symbol: null, interval: null, fast: null, slow: null, seed: null,
  startedAt: null, initialCash: 1000, equity: 1000, cash: 1000, position: null, dayStartEquity: 1000,
  maxDailyLossPct: 5, killSwitchAt: null, metrics, candlesProcessed: 0, lastCandleTime: null, error: null, ...o,
});
const candle = (time: number) => ({ time, open: 1, high: 2, low: 1, close: 2, volume: 1 });
const snapshot: BotSnapshot = { status: status(), candles: [candle(1)], equity: [{ time: 1, equity: 1000 }], trades: [] };
const trade = (n: number) => ({ entryTime: 'a', exitTime: String(n), entryPrice: 1, exitPrice: 2, qty: 1, netPnl: n, fees: 0, reason: 'señal' });

describe('BotService', () => {
  let hub: FakeHub;
  let service: BotService;
  let post: (() => Promise<unknown>) | undefined;

  beforeEach(async () => {
    hub = new FakeHub();
    post = undefined;
    globalThis.fetch = ((url: string, init?: RequestInit) =>
      init?.method === 'POST' && post ? post() : Promise.resolve({ ok: true, json: async () => snapshot })) as unknown as typeof fetch;
    TestBed.configureTestingModule({ providers: [{ provide: BOT_HUB_FACTORY, useValue: () => hub }] });
    service = TestBed.inject(BotService);
    await new Promise((r) => setTimeout(r));
  });

  it('carga el snapshot y queda en vivo', () => {
    expect(service.candles().length).toBe(1);
    expect(service.connection()).toBe('en vivo');
  });

  it('un tick agrega vela y punto de equity', () => {
    hub.handlers['tick']({ candle: candle(2), equity: 1010 });
    expect(service.candles().map((c) => c.time)).toEqual([1, 2]);
    expect(service.equity().at(-1)).toEqual({ time: 2, equity: 1010 });
  });

  it('un trade se antepone', () => {
    hub.handlers['trade'](trade(1));
    hub.handlers['trade'](trade(2));
    expect(service.trades().map((t) => t.netPnl)).toEqual([2, 1]);
  });

  it('start con 409 expone el mensaje del back', async () => {
    post = () => Promise.resolve({ ok: false, status: 409, json: async () => ({ error: 'El bot ya está corriendo' }) });
    await service.start({ mode: 'demo', coinId: 'bitcoin', interval: '1m', fast: 5, slow: 20, initialCash: 1000 });
    expect(service.actionError()).toBe('El bot ya está corriendo');
    expect(service.busy()).toBe(false);
  });
});
