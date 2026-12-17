import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { PricesService } from '../prices/prices.service';
import { PortfolioDto } from './portfolio.models';
import { PortfolioComponent } from './portfolio.component';
import { PortfolioService } from './portfolio.service';

const dto: PortfolioDto = {
  positions: [{
    coinId: 'bitcoin', symbol: 'BTC', name: 'Bitcoin', quantity: 2, avgCostUsd: 100, costBasisUsd: 200, realizedPnlUsd: 0,
    priceUsd: 100, valueUsd: 200, unrealizedPnlUsd: 0, unrealizedPct: 0,
  }],
  totals: { costBasisUsd: 200, realizedPnlUsd: 0, valueUsd: 200, unrealizedPnlUsd: 0, totalPnlUsd: 0 },
};
const snap = (priceUsd: number) => [{ id: 'bitcoin', symbol: 'BTC', name: 'Bitcoin', priceUsd, change24hPct: null, updatedAt: '' }];

async function setup() {
  const prices = signal(snap(100));
  const api = { get: vi.fn(async () => dto), trades: vi.fn(async () => []), add: vi.fn(async () => ({})), remove: vi.fn() };
  TestBed.configureTestingModule({ providers: [{ provide: PortfolioService, useValue: api }, { provide: PricesService, useValue: { prices } }] });
  const f = TestBed.createComponent(PortfolioComponent);
  f.detectChanges();
  await f.whenStable();
  f.detectChanges();
  return { f, api, prices, el: f.nativeElement as HTMLElement };
}

describe('PortfolioComponent', () => {
  it('recalcula el P/L cuando cambia el precio en vivo', async () => {
    const { f, prices, el } = await setup();
    prices.set(snap(150));
    f.detectChanges();
    expect(el.textContent).toMatch(/\+USD\s100\.00/); // 2 × 150 − 200
    expect(el.textContent).toContain('+50.00 %');
  });

  it('muestra el error 409 del back', async () => {
    const { f, api, el } = await setup();
    api.add.mockRejectedValueOnce(new Error('No tienes suficiente BTC para vender 5'));
    el.querySelector<HTMLInputElement>('#p-qty')!.value = '5';
    el.querySelector<HTMLInputElement>('#p-qty')!.dispatchEvent(new Event('input'));
    el.querySelector('form')!.dispatchEvent(new Event('submit'));
    await f.whenStable();
    f.detectChanges();
    expect(el.querySelector('[aria-live] .aviso-error')?.textContent).toContain('No tienes suficiente BTC');
  });

  it('el precio vacío no va en el body', async () => {
    const { f, api, el } = await setup();
    const qty = el.querySelector<HTMLInputElement>('#p-qty')!;
    qty.value = '1';
    qty.dispatchEvent(new Event('input'));
    el.querySelector('form')!.dispatchEvent(new Event('submit'));
    await f.whenStable();
    expect(api.add).toHaveBeenCalledWith({ coinId: 'bitcoin', side: 'buy', quantity: 1 });
  });
});
