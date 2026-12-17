import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BotComponent } from './bot.component';
import { BotService } from './bot.service';
import { BotStatus } from './models';
import { status } from './bot.service.spec';

const chartMock = vi.hoisted(() => {
  const series = { setData: vi.fn(), applyOptions: vi.fn(), createPriceLine: vi.fn(), removePriceLine: vi.fn(), update: vi.fn() };
  return {
    series,
    chart: { addSeries: vi.fn(() => series), applyOptions: vi.fn(), timeScale: () => ({ fitContent: vi.fn() }), remove: vi.fn() },
  };
});
vi.mock('lightweight-charts', () => ({
  CandlestickSeries: {}, LineSeries: {}, ColorType: { Solid: 'solid' },
  createChart: () => chartMock.chart,
  createSeriesMarkers: () => ({ setMarkers: vi.fn() }),
}));

function setup(st: BotStatus | null) {
  const svc = {
    status: signal(st), candles: signal([]), equity: signal([]), trades: signal([]),
    connection: signal('en vivo'), actionError: signal<string | null>(null), busy: signal(false),
    start: vi.fn(), stop: vi.fn(),
  };
  TestBed.configureTestingModule({ providers: [{ provide: BotService, useValue: svc }] });
  const f = TestBed.createComponent(BotComponent);
  f.detectChanges();
  return { f, svc, el: f.nativeElement as HTMLElement };
}

describe('BotComponent', () => {
  it('impide iniciar con media rápida >= lenta', () => {
    const { f, svc, el } = setup(status());
    f.componentInstance['form'].patchValue({ fast: 30, slow: 20 });
    (el.querySelector('form') as HTMLFormElement).dispatchEvent(new Event('submit'));
    f.detectChanges();
    expect(svc.start).not.toHaveBeenCalled();
    expect(el.textContent).toContain('La media rápida debe ser menor que la lenta');
  });

  it('con status killed muestra el aviso del kill switch', () => {
    const { el } = setup(status({ state: 'killed' }));
    expect(el.textContent).toContain('Kill switch activado');
    expect(el.textContent).toContain('Apagado por riesgo');
  });

  it('la barra de riesgo calcula la pérdida contra el límite', () => {
    const { el } = setup(status({ state: 'running', dayStartEquity: 1000, equity: 980, maxDailyLossPct: 5 }));
    const bar = el.querySelector('[role=progressbar]')!;
    expect(bar.getAttribute('aria-valuenow')).toBe('2');
    expect(bar.getAttribute('aria-valuemax')).toBe('5');
    expect((bar.firstElementChild as HTMLElement).style.width).toBe('40%');
  });
});
