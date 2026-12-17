import { ChangeDetectionStrategy, Component, DestroyRef, ElementRef, effect, inject, input, signal, viewChild } from '@angular/core';
import { createChart, IChartApi, ISeriesApi, LineSeries, UTCTimestamp } from 'lightweight-charts';
import { EquityPoint } from '../bot/models';
import { chartColors } from './chart-colors';

/** Curva de capital (línea). Compartida por Bot y Backtest. */
@Component({
  selector: 'app-line-chart',
  template: `<div #grafica class="grafica" role="img" [attr.aria-label]="label()"></div>`,
  styles: `:host { display: block; } .grafica { width: 100%; height: 240px; }`,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LineChartComponent {
  readonly points = input.required<EquityPoint[]>();
  readonly label = input('Curva de capital');

  private readonly container = viewChild.required<ElementRef<HTMLElement>>('grafica');
  private readonly theme = signal(document.documentElement.dataset['tema']);
  private readonly series = signal<ISeriesApi<'Line'> | null>(null);
  private chart?: IChartApi;

  constructor() {
    const observer = new MutationObserver(() => this.theme.set(document.documentElement.dataset['tema']));
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-tema'] });
    inject(DestroyRef).onDestroy(() => {
      observer.disconnect();
      this.chart?.remove();
    });

    effect(() => {
      const el = this.container().nativeElement;
      if (this.chart) return;
      const c = chartColors(el);
      this.chart = createChart(el, { autoSize: true, ...c.chart });
      this.series.set(this.chart.addSeries(LineSeries, { color: c.primary, lineWidth: 2 }));
    });

    effect(() => {
      this.theme();
      const s = this.series();
      if (!s || !this.chart) return;
      const c = chartColors(this.container().nativeElement);
      this.chart.applyOptions(c.chart);
      s.applyOptions({ color: c.primary });
    });

    effect(() => {
      const s = this.series();
      const pts = this.points();
      if (!s) return;
      s.setData(pts.map((p) => ({ time: p.time as UTCTimestamp, value: p.equity })));
      this.chart?.timeScale().fitContent();
    });
  }
}
