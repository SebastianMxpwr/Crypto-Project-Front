import { TestBed } from '@angular/core/testing';
import { PRICE_HUB_FACTORY, PriceHub, PricesService } from './prices.service';
import { PriceSnapshot } from './price-snapshot';

class FakeHub implements PriceHub {
  handlers: Record<string, (...a: any[]) => void> = {};
  on(e: string, h: (p: PriceSnapshot[]) => void) { this.handlers[e] = h; }
  onreconnecting(h: () => void) { this.handlers['reconnecting'] = h; }
  onreconnected(h: () => void) { this.handlers['reconnected'] = h; }
  onclose(h: () => void) { this.handlers['close'] = h; }
  start() { return Promise.resolve(); }
}

const btc = (priceUsd: number): PriceSnapshot => ({
  id: 'bitcoin', symbol: 'BTC', name: 'Bitcoin', priceUsd, change24hPct: 1, updatedAt: '2026-01-01T00:00:00Z',
});

describe('PricesService', () => {
  let hub: FakeHub;
  let service: PricesService;

  beforeEach(async () => {
    hub = new FakeHub();
    globalThis.fetch = (() => Promise.resolve({ ok: true, json: async () => [btc(100)] })) as unknown as typeof fetch;
    TestBed.configureTestingModule({ providers: [{ provide: PRICE_HUB_FACTORY, useValue: () => hub }] });
    service = TestBed.inject(PricesService);
    await new Promise((r) => setTimeout(r));
  });

  it('carga el GET inicial y queda en vivo', () => {
    expect(service.prices()[0].priceUsd).toBe(100);
    expect(service.status()).toBe('en vivo');
  });

  it('un mensaje "prices" actualiza el signal y marca la moneda cambiada', () => {
    hub.handlers['prices']([btc(105)]);
    expect(service.prices()[0].priceUsd).toBe(105);
    expect(service.changed().has('bitcoin')).toBe(true);
  });

  it('reconectando y cierre cambian el estado', () => {
    hub.handlers['reconnecting']();
    expect(service.status()).toBe('reconectando');
    hub.handlers['close']();
    expect(service.status()).toBe('sin conexión');
  });
});
