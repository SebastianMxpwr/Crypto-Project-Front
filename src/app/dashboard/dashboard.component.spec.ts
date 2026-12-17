import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { DashboardComponent } from './dashboard.component';
import { PricesService } from '../prices/prices.service';
import { PriceSnapshot } from '../prices/price-snapshot';

const mk = (i: number, change: number, price: number): PriceSnapshot => ({
  id: `c${i}`, symbol: `C${i}`, name: `Coin ${i}`, priceUsd: price, change24hPct: change, updatedAt: '2026-01-01T12:00:00Z',
});

describe('DashboardComponent', () => {
  it('renderiza 5 filas con flechas y precio formateado', () => {
    const data = [mk(1, 2.5, 1234.5), mk(2, -1.2, 10), mk(3, 0.1, 5), mk(4, -3, 7), mk(5, 4, 9)];
    TestBed.configureTestingModule({
      providers: [provideRouter([]), { provide: PricesService, useValue: { prices: signal(data), status: signal('en vivo'), changed: signal(new Set()) } }],
    });
    const f = TestBed.createComponent(DashboardComponent);
    f.detectChanges();
    const el = f.nativeElement as HTMLElement;
    const rows = el.querySelectorAll('tbody tr');
    expect(rows.length).toBe(5);
    expect(rows[0].textContent).toContain('▲');
    expect(rows[1].textContent).toContain('▼');
    expect(rows[0].textContent).toContain('1,234.50');
  });

  it('el nombre enlaza al detalle de la moneda', () => {
    const btc: PriceSnapshot = { ...mk(1, 1, 1), id: 'bitcoin', name: 'Bitcoin' };
    TestBed.configureTestingModule({
      providers: [provideRouter([]), { provide: PricesService, useValue: { prices: signal([btc]), status: signal('en vivo'), changed: signal(new Set()) } }],
    });
    const f = TestBed.createComponent(DashboardComponent);
    f.detectChanges();
    expect((f.nativeElement as HTMLElement).querySelector('tbody a')!.getAttribute('href')).toBe('/coin/bitcoin');
  });
});
