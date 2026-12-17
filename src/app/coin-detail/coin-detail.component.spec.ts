import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, provideRouter } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { BehaviorSubject, of, throwError } from 'rxjs';
import { CoinDetailComponent } from './coin-detail.component';
import { HistoryService } from './history.service';
import { PricesService } from '../prices/prices.service';
import { CoinHistory } from './history';

const chartMock = vi.hoisted(() => ({
  series: { setData: vi.fn(), update: vi.fn(), applyOptions: vi.fn() },
  chart: { addSeries: vi.fn(), applyOptions: vi.fn(), timeScale: () => ({ fitContent: vi.fn() }), remove: vi.fn() },
}));
vi.mock('lightweight-charts', () => ({
  CandlestickSeries: {},
  ColorType: { Solid: 'solid' },
  createChart: () => {
    chartMock.chart.addSeries.mockReturnValue(chartMock.series);
    return chartMock.chart;
  },
}));

const history: CoinHistory = {
  id: 'bitcoin', symbol: 'BTC', range: '30d', interval: '1d',
  candles: [
    { time: 1, open: 100, high: 120, low: 90, close: 110, volume: 1 },
    { time: 2, open: 110, high: 150, low: 80, close: 120, volume: 1 },
  ],
};
const btc = (priceUsd: number, updatedAt = '1970-01-01T00:00:02Z') => ({
  id: 'bitcoin', symbol: 'BTC', name: 'Bitcoin', priceUsd, change24hPct: 2, updatedAt,
});

function setup(get: () => unknown) {
  const prices = signal([btc(120)]);
  TestBed.configureTestingModule({
    providers: [
      provideRouter([]),
      { provide: HistoryService, useValue: { get } },
      { provide: PricesService, useValue: { prices, status: signal('en vivo') } },
      { provide: ActivatedRoute, useValue: { paramMap: of(new Map([['id', 'bitcoin']])), queryParamMap: new BehaviorSubject(new Map()) } },
    ],
  });
  const f = TestBed.createComponent(CoinDetailComponent);
  f.detectChanges();
  return { f, prices, el: f.nativeElement as HTMLElement };
}

describe('CoinDetailComponent', () => {
  beforeEach(() => vi.clearAllMocks());

  it('muestra el resumen con mínimo, máximo y cambio', () => {
    const { f, el } = setup(() => of(history));
    f.detectChanges();
    const text = el.querySelector('.resumen')!.textContent!;
    expect(text).toContain('En 30 días');
    expect(text).toMatch(/mín. USD\s80.00/);
    expect(text).toMatch(/máx. USD\s150.00/);
    expect(text).toContain('+20.00 %');
    expect(chartMock.series.setData).toHaveBeenCalled();
  });

  it('un precio nuevo actualiza la última vela', () => {
    const { f, prices } = setup(() => of(history));
    f.detectChanges();
    prices.set([btc(160)]);
    f.detectChanges();
    expect(chartMock.series.update).toHaveBeenCalledWith(expect.objectContaining({ time: 2, close: 160, high: 160 }));
  });

  it('un precio de un día posterior abre una vela nueva', () => {
    const { f, prices } = setup(() => of(history));
    f.detectChanges();
    prices.set([btc(160, '1970-01-02T05:00:00Z')]);
    f.detectChanges();
    expect(chartMock.series.update).toHaveBeenCalledWith(
      expect.objectContaining({ time: 86400, open: 120, high: 160, low: 120, close: 160 }));
  });

  it('el 404 muestra que la moneda no existe', () => {
    const { f, el } = setup(() => throwError(() => new HttpErrorResponse({ status: 404, error: { error: 'x' } })));
    f.detectChanges();
    expect(el.textContent).toContain('No encontramos esa moneda');
  });
});
