import { HttpErrorResponse } from '@angular/common/http';
import {
  ChangeDetectionStrategy, Component, DestroyRef, computed, effect, inject, signal, viewChild, ElementRef,
} from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { CandlestickSeries, ColorType, createChart, IChartApi, ISeriesApi, UTCTimestamp } from 'lightweight-charts';
import { BehaviorSubject, catchError, combineLatest, map, of, startWith, switchMap } from 'rxjs';
import { PricesService } from '../prices/prices.service';
import { Candle, CoinHistory, HistoryRange } from './history';
import { HistoryService } from './history.service';

type State =
  | { kind: 'loading' }
  | { kind: 'ok'; data: CoinHistory }
  | { kind: 'notfound' }
  | { kind: 'error'; message: string };

const RANGES: { value: HistoryRange; label: string }[] = [
  { value: '7d', label: '7 días' },
  { value: '30d', label: '30 días' },
  { value: '1y', label: '1 año' },
];
const DEFAULT_RANGE: HistoryRange = '30d';
const STEP_SECONDS: Record<string, number> = { '1h': 3600, '4h': 14400, '1d': 86400 };

@Component({
  selector: 'app-coin-detail',
  imports: [DecimalPipe, RouterLink],
  templateUrl: './coin-detail.component.html',
  styleUrl: './coin-detail.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CoinDetailComponent {
  protected readonly ranges = RANGES;
  protected readonly status = inject(PricesService).status;
  private readonly prices = inject(PricesService).prices;
  private readonly history = inject(HistoryService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly retry$ = new BehaviorSubject<void>(undefined);
  private readonly usd = new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'USD' });

  protected readonly id = toSignal(this.route.paramMap.pipe(map((p) => p.get('id') ?? '')), { initialValue: '' });
  protected readonly range = toSignal(
    this.route.queryParamMap.pipe(
      map((q) => RANGES.find((r) => r.value === q.get('range'))?.value ?? DEFAULT_RANGE),
    ),
    { initialValue: DEFAULT_RANGE },
  );

  protected readonly state = toSignal(
    combineLatest([this.route.paramMap, this.route.queryParamMap, this.retry$]).pipe(
      switchMap(([p, q]) => {
        const range = RANGES.find((r) => r.value === q.get('range'))?.value ?? DEFAULT_RANGE;
        return this.history.get(p.get('id') ?? '', range).pipe(
          map((data): State => ({ kind: 'ok', data })),
          catchError((e: HttpErrorResponse) =>
            of<State>(
              e.status === 404
                ? { kind: 'notfound' }
                : { kind: 'error', message: e.error?.error ?? 'No se pudo cargar el historial' },
            ),
          ),
          startWith<State>({ kind: 'loading' }),
        );
      }),
    ),
    { initialValue: { kind: 'loading' } as State },
  );

  protected readonly coin = computed(() => this.prices().find((p) => p.id === this.id()));

  protected readonly summary = computed(() => {
    const s = this.state();
    if (s.kind !== 'ok' || !s.data.candles.length) return '';
    const c = s.data.candles;
    const min = Math.min(...c.map((x) => x.low));
    const max = Math.max(...c.map((x) => x.high));
    const change = ((c[c.length - 1].close - c[0].open) / c[0].open) * 100;
    const label = RANGES.find((r) => r.value === s.data.range)?.label ?? s.data.range;
    const sign = change >= 0 ? '+' : '';
    return `En ${label}: mín. ${this.money(min)}, máx. ${this.money(max)}, cambio ${sign}${change.toFixed(2)} %`;
  });

  private readonly container = viewChild.required<ElementRef<HTMLElement>>('grafica');
  private readonly theme = signal(document.documentElement.dataset['tema']);
  private readonly series = signal<ISeriesApi<'Candlestick'> | null>(null);
  private chart?: IChartApi;
  private last?: Candle;

  constructor() {
    const observer = new MutationObserver(() => this.theme.set(document.documentElement.dataset['tema']));
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-tema'] });
    inject(DestroyRef).onDestroy(() => {
      observer.disconnect();
      this.chart?.remove();
    });

    // Crea la gráfica una sola vez, cuando el contenedor ya existe.
    effect(() => {
      const el = this.container().nativeElement;
      if (this.chart) return;
      this.chart = createChart(el, { autoSize: true, ...this.chartColors(el).chart });
      this.series.set(this.chart.addSeries(CandlestickSeries, this.chartColors(el).series));
    });

    // Cambio de tema claro/oscuro.
    effect(() => {
      this.theme();
      const s = this.series();
      if (!s || !this.chart) return;
      const c = this.chartColors(this.container().nativeElement);
      this.chart.applyOptions(c.chart);
      s.applyOptions(c.series);
    });

    // Datos del historial.
    effect(() => {
      const s = this.series();
      const st = this.state();
      if (!s || st.kind !== 'ok') return;
      this.last = st.data.candles.at(-1);
      s.setData(st.data.candles.map((c) => ({ ...c, time: c.time as UTCTimestamp })));
      this.chart?.timeScale().fitContent();
    });

    // Precio en vivo: el back solo manda velas cerradas, así que el precio abre (o actualiza) la vela en curso.
    effect(() => {
      const coin = this.coin();
      const s = this.series();
      const st = this.state();
      if (!s || !coin || st.kind !== 'ok' || !this.last || this.last.close === coin.priceUsd) return;
      const price = coin.priceUsd;
      const step = STEP_SECONDS[st.data.interval] ?? 3600;
      const bucket = Math.floor(Date.parse(coin.updatedAt) / 1000 / step) * step;
      this.last = bucket > this.last.time
        ? { time: bucket, open: this.last.close, high: Math.max(this.last.close, price), low: Math.min(this.last.close, price), close: price, volume: 0 }
        : { ...this.last, close: price, high: Math.max(this.last.high, price), low: Math.min(this.last.low, price) };
      s.update({ ...this.last, time: this.last.time as UTCTimestamp });
    });
  }

  protected setRange(range: HistoryRange): void {
    this.router.navigate([], { queryParams: { range }, queryParamsHandling: 'merge' });
  }

  protected reload(): void {
    this.retry$.next();
  }

  protected money(v: number): string {
    return this.usd.format(v);
  }

  /** Lee las variables --pv-* del tema; el elemento las resuelve a rgb() para que la librería las entienda. */
  private chartColors(el: HTMLElement) {
    const css = (name: string) => {
      el.style.color = `var(${name})`;
      return getComputedStyle(el).color;
    };
    const up = css('--pv-exito');
    const down = css('--pv-error');
    return {
      chart: {
        layout: { background: { type: ColorType.Solid, color: css('--pv-superficie') }, textColor: css('--pv-texto') },
        grid: { vertLines: { color: css('--pv-borde') }, horzLines: { color: css('--pv-borde') } },
      },
      series: { upColor: up, borderUpColor: up, wickUpColor: up, downColor: down, borderDownColor: down, wickDownColor: down },
    };
  }
}
