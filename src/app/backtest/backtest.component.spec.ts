import { TestBed } from '@angular/core/testing';
import { BacktestComponent } from './backtest.component';
import { BacktestService } from './backtest.service';
import { WalkForwardResult } from '../bot/models';
import { metrics } from '../bot/bot.service.spec';

vi.mock('lightweight-charts', () => ({
  LineSeries: {}, ColorType: { Solid: 'solid' },
  createChart: () => ({
    addSeries: () => ({ setData: vi.fn(), applyOptions: vi.fn() }),
    applyOptions: vi.fn(), timeScale: () => ({ fitContent: vi.fn() }), remove: vi.fn(),
  }),
}));

const win = (index: number) => ({
  index, testFrom: '2024-01-01T00:00:00Z', testTo: '2024-01-31T00:00:00Z', fast: 5, slow: 20,
  trainSharpe: 1.234, testReturnPct: index === 1 ? 3.5 : -1.2, testTrades: 7, killSwitch: false,
});

describe('BacktestComponent', () => {
  it('walk-forward pinta una fila por ventana y las métricas fuera de muestra', async () => {
    const result: WalkForwardResult = {
      windows: [win(1), win(2), win(3)], outOfSample: { ...metrics, totalReturnPct: 12.5, trades: 21 }, equity: [],
    };
    const walkForward = vi.fn().mockResolvedValue(result);
    TestBed.configureTestingModule({ providers: [{ provide: BacktestService, useValue: { walkForward } }] });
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
    expect(el.textContent).toContain('+12.50 %');
    expect(el.textContent).toContain('Resultado fuera de muestra; con comisiones y slippage.');
  });
});
