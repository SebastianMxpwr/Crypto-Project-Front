import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BotComponent } from './bot.component';
import { BotService } from './bot.service';
import { BotStatus } from './models';
import { fakeStrategies, status } from './testing';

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
  TestBed.configureTestingModule({ providers: [{ provide: BotService, useValue: svc }, fakeStrategies] });
  const f = TestBed.createComponent(BotComponent);
  f.detectChanges();
  return { f, svc, el: f.nativeElement as HTMLElement };
}

describe('BotComponent', () => {
  it('start manda strategy, params y regimeFilter (sin fast/slow)', () => {
    const { f, svc, el } = setup(status());
    (el.querySelector('input[type=checkbox]') as HTMLInputElement).click();
    f.detectChanges();
    (el.querySelector('form') as HTMLFormElement).dispatchEvent(new Event('submit'));
    const req = svc.start.mock.calls[0][0];
    expect(req).toMatchObject({ strategy: 'sma-cross', params: { fast: 20, slow: 50 }, regimeFilter: true });
    expect(req).not.toHaveProperty('fast');
    expect(req).not.toHaveProperty('slow');
  });

  it('no inicia si la estrategia es inválida', () => {
    const { f, svc, el } = setup(status());
    const fast = el.querySelector('#b-fast') as HTMLInputElement;
    fast.value = '90';
    fast.dispatchEvent(new Event('input'));
    f.detectChanges();
    (el.querySelector('form') as HTMLFormElement).dispatchEvent(new Event('submit'));
    expect(svc.start).not.toHaveBeenCalled();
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
