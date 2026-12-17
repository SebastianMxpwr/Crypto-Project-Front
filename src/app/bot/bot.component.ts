import { DatePipe } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  computed,
  effect,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import {
  CandlestickSeries,
  createChart,
  createSeriesMarkers,
  IChartApi,
  IPriceLine,
  ISeriesApi,
  ISeriesMarkersPluginApi,
  SeriesMarker,
  Time,
  UTCTimestamp,
} from 'lightweight-charts';
import { chartColors } from '../shared/chart-colors';
import { money, paramsText } from '../shared/format';
import { LineChartComponent } from '../shared/line-chart.component';
import { MetricsCardsComponent } from '../shared/metrics-cards.component';
import { StrategyPickerComponent } from '../shared/strategy-picker.component';
import { TradesTableComponent } from '../shared/trades-table.component';
import { BotService } from './bot.service';
import { BotMode, COINS, StartRequest, StrategyChoice } from './models';

const INTERVALS = ['1m', '5m', '15m', '1h'];
const STATE_LABEL = {
  stopped: 'Detenido',
  running: 'Corriendo',
  killed: 'Apagado por riesgo',
} as const;
const STATE_ICON = { stopped: 'stop_circle', running: 'play_circle', killed: 'gpp_maybe' } as const;

@Component({
  selector: 'app-bot',
  imports: [
    ReactiveFormsModule,
    DatePipe,
    LineChartComponent,
    MetricsCardsComponent,
    TradesTableComponent,
    StrategyPickerComponent,
  ],
  templateUrl: './bot.component.html',
  styleUrl: './bot.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BotComponent {
  protected readonly svc = inject(BotService);
  protected readonly coins = COINS;
  protected readonly intervals = INTERVALS;
  protected readonly money = money;
  protected readonly paramsText = paramsText;
  protected readonly choice = signal<StrategyChoice | null>(null);
  protected readonly stateLabel = STATE_LABEL;
  protected readonly stateIcon = STATE_ICON;

  protected readonly form = inject(FormBuilder).nonNullable.group({
    mode: ['demo' as BotMode],
    coinId: ['bitcoin'],
    interval: ['1m'],
    initialCash: [1000, [Validators.required, Validators.min(100), Validators.max(10_000_000)]],
    seed: [null as number | null],
  });
  protected readonly mode = signal<BotMode>('demo');

  protected readonly running = computed(() => this.svc.status()?.state === 'running');
  protected readonly killed = computed(() => this.svc.status()?.state === 'killed');

  /** Pérdida del día en % del capital con que abrió el día (0 si va ganando). */
  protected readonly dayLossPct = computed(() => {
    const s = this.svc.status();
    return s && s.dayStartEquity > 0
      ? Math.max(0, ((s.dayStartEquity - s.equity) / s.dayStartEquity) * 100)
      : 0;
  });
  protected readonly limitPct = computed(() => this.svc.status()?.maxDailyLossPct ?? 0);
  protected readonly riskFill = computed(() =>
    this.limitPct() > 0 ? Math.min(100, (this.dayLossPct() / this.limitPct()) * 100) : 0,
  );

  private readonly container = viewChild.required<ElementRef<HTMLElement>>('grafica');
  private readonly theme = signal(document.documentElement.dataset['tema']);
  private readonly series = signal<ISeriesApi<'Candlestick'> | null>(null);
  private chart?: IChartApi;
  private markers?: ISeriesMarkersPluginApi<Time>;
  private stopLine?: IPriceLine;

  constructor() {
    const observer = new MutationObserver(() =>
      this.theme.set(document.documentElement.dataset['tema']),
    );
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-tema'],
    });
    inject(DestroyRef).onDestroy(() => {
      observer.disconnect();
      this.chart?.remove();
    });

    this.form.controls.mode.valueChanges.subscribe((m) => this.mode.set(m));

    // El formulario se bloquea mientras el bot corre.
    effect(() =>
      this.running()
        ? this.form.disable({ emitEvent: false })
        : this.form.enable({ emitEvent: false }),
    );

    effect(() => {
      const el = this.container().nativeElement;
      if (this.chart) return;
      const c = chartColors(el);
      this.chart = createChart(el, {
        autoSize: true,
        ...c.chart,
        timeScale: { timeVisible: true },
      });
      const s = this.chart.addSeries(CandlestickSeries, c.candles);
      this.markers = createSeriesMarkers(s, []);
      this.series.set(s);
    });

    effect(() => {
      this.theme();
      const s = this.series();
      if (!s || !this.chart) return;
      const c = chartColors(this.container().nativeElement);
      this.chart.applyOptions(c.chart);
      s.applyOptions(c.candles);
    });

    effect(() => {
      const s = this.series();
      if (!s) return;
      s.setData(this.svc.candles().map((c) => ({ ...c, time: c.time as UTCTimestamp })));
    });

    // Marcadores de entrada/salida y línea del stop.
    effect(() => {
      const s = this.series();
      if (!s) return;
      const sec = (iso: string) => Math.floor(Date.parse(iso) / 1000) as UTCTimestamp;
      const c = chartColors(this.container().nativeElement);
      const list: SeriesMarker<Time>[] = [];
      for (const t of this.svc.trades()) {
        list.push({
          time: sec(t.entryTime),
          position: 'belowBar',
          shape: 'arrowUp',
          color: c.up,
          text: 'Entrada',
        });
        list.push({
          time: sec(t.exitTime),
          position: 'aboveBar',
          shape: 'arrowDown',
          color: c.down,
          text: `Salida (${t.reason})`,
        });
      }
      const pos = this.svc.status()?.position;
      if (pos)
        list.push({
          time: sec(pos.entryTime),
          position: 'belowBar',
          shape: 'arrowUp',
          color: c.up,
          text: 'Entrada',
        });
      list.sort((a, b) => (a.time as number) - (b.time as number));
      this.markers?.setMarkers(list);

      if (this.stopLine) s.removePriceLine(this.stopLine);
      this.stopLine = pos
        ? s.createPriceLine({
            price: pos.stopPrice,
            color: c.down,
            lineWidth: 1,
            lineStyle: 2,
            axisLabelVisible: true,
            title: 'Stop',
          })
        : undefined;
    });
  }

  protected err(name: 'initialCash'): boolean {
    const c = this.form.controls[name];
    return c.invalid && (c.touched || c.dirty);
  }

  protected start(): void {
    const choice = this.choice();
    if (this.form.invalid || !choice) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    const req: StartRequest = {
      mode: v.mode,
      coinId: v.coinId,
      interval: v.interval,
      ...choice,
      initialCash: v.initialCash,
    };
    if (v.mode === 'demo' && v.seed !== null) req.seed = v.seed;
    void this.svc.start(req);
  }

  protected stop(): void {
    void this.svc.stop();
  }
}
