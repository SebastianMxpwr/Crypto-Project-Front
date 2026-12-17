import { TestBed } from '@angular/core/testing';
import { BacktestComponent } from './backtest.component';
import { BacktestService } from './backtest.service';
import { CompareResult, WalkForwardResult } from '../bot/models';
import { fakeStrategies, metrics } from '../bot/testing';

vi.mock('lightweight-charts', () => ({
  LineSeries: {}, ColorType: { Solid: 'solid' },
  createChart: () => ({
    addSeries: () => ({ setData: vi.fn(), applyOptions: vi.fn() }),
    applyOptions: vi.fn(), timeScale: () => ({ fitContent: vi.fn() }), remove: vi.fn(),
  }),
}));

const win = (index: number) => ({
  index, testFrom: '2024-01-01T00:00:00Z', testTo: '2024-01-31T00:00:00Z', params: { fast: 5, slow: 20 },
  trainSharpe: 1.234, testReturnPct: index === 1 ? 3.5 : -1.2, testTrades: 7, killSwitch: false,
});

describe('BacktestComponent', () => {
  it('walk-forward pinta una fila por ventana y las métricas fuera de muestra', async () => {
    const result: WalkForwardResult = {
      windows: [win(1), win(2), win(3)], outOfSample: { ...metrics, totalReturnPct: 12.5, trades: 21 }, equity: [],
    };
    const walkForward = vi.fn().mockResolvedValue(result);
    TestBed.configureTestingModule({ providers: [{ provide: BacktestService, useValue: { walkForward } }, fakeStrategies] });
    const f = TestBed.createComponent(BacktestComponent);
    f.detectChanges();
    const el = f.nativeElement as HTMLElement;
    (el.querySelectorAll('.pestanas button')[1] as HTMLButtonElement).click();
    f.detectChanges();
    (el.querySelector('form') as HTMLFormElement).dispatchEvent(new Event('submit'));
    await f.whenStable();
    f.detectChanges();
    expect(walkForward).toHaveBeenCalled();
    expect(el.querySelectorAll('tbody tr').length).toBe(3);
    expect(el.textContent).toContain('fast 5 · slow 20');
    expect(el.textContent).toContain('+12.50 %');
    expect(el.textContent).toContain('Resultado fuera de muestra; con comisiones y slippage.');
  });

  it('comparar pinta 6 filas, comprar y mantener y la nota', async () => {
    const row = (i: number) => ({
      strategy: 'sma-cross' as const, name: `Estrategia ${i}`, regimeFilter: i % 2 === 0, metrics: { ...metrics, totalReturnPct: 10 - i },
    });
    const result: CompareResult = {
      rows: [0, 1, 2, 3, 4, 5].map(row), buyHoldReturnPct: 33.3, from: '2022-01-01T00:00:00Z', to: '2024-01-01T00:00:00Z',
      windows: 12, note: 'Nota de sobreajuste.',
    };
    const compare = vi.fn().mockResolvedValue(result);
    TestBed.configureTestingModule({ providers: [{ provide: BacktestService, useValue: { compare } }, fakeStrategies] });
    const f = TestBed.createComponent(BacktestComponent);
    f.detectChanges();
    const el = f.nativeElement as HTMLElement;
    (el.querySelectorAll('.pestanas button')[2] as HTMLButtonElement).click();
    f.detectChanges();
    (el.querySelector('form') as HTMLFormElement).dispatchEvent(new Event('submit'));
    await f.whenStable();
    f.detectChanges();
    expect(compare).toHaveBeenCalledWith(expect.objectContaining({ coinId: 'bitcoin', includeHoldout: false }));
    expect(el.querySelectorAll('tbody tr').length).toBe(7);
    expect(el.querySelector('tr.referencia')!.textContent).toContain('+33.30 %');
    expect(el.textContent).toContain('Nota de sobreajuste.');
    expect(el.textContent).toContain('12 ventanas');
  });
});
