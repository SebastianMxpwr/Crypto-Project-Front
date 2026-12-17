import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { AbstractControl, FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { BacktestResult, COINS, WalkForwardResult } from '../bot/models';
import { fastLessThanSlow, pct } from '../shared/format';
import { LineChartComponent } from '../shared/line-chart.component';
import { MetricsCardsComponent } from '../shared/metrics-cards.component';
import { TradesTableComponent } from '../shared/trades-table.component';
import { BacktestService } from './backtest.service';

const INTERVALS = ['1h', '4h', '1d'];

@Component({
  selector: 'app-backtest',
  imports: [ReactiveFormsModule, DatePipe, LineChartComponent, MetricsCardsComponent, TradesTableComponent],
  templateUrl: './backtest.component.html',
  styleUrl: './backtest.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BacktestComponent {
  private readonly api = inject(BacktestService);
  private readonly fb = inject(FormBuilder).nonNullable;
  protected readonly coins = COINS;
  protected readonly intervals = INTERVALS;
  protected readonly pct = pct;

  protected readonly tab = signal<'simple' | 'wf'>('simple');
  protected readonly loading = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly simple = signal<BacktestResult | null>(null);
  protected readonly wf = signal<WalkForwardResult | null>(null);
  protected readonly source = signal<'synthetic' | 'binance'>('synthetic');

  protected readonly simpleForm = this.fb.group(
    {
      source: ['synthetic' as 'synthetic' | 'binance'],
      coinId: ['bitcoin'],
      interval: ['1h'],
      from: ['2022-01-01'],
      to: [''],
      seed: [42],
      candles: [5000, [Validators.min(100), Validators.max(20000)]],
      fast: [5, [Validators.required, Validators.min(2), Validators.max(500)]],
      slow: [20, [Validators.required, Validators.min(2), Validators.max(500)]],
      initialCash: [1000, [Validators.required, Validators.min(100), Validators.max(10_000_000)]],
    },
    { validators: fastLessThanSlow },
  );
  protected readonly wfForm = this.fb.group({
    coinId: ['bitcoin'],
    interval: ['1h'],
    from: ['2022-01-01'],
    train: [4320, [Validators.required, Validators.min(10)]],
    test: [720, [Validators.required, Validators.min(10)]],
    initialCash: [1000, [Validators.required, Validators.min(100), Validators.max(10_000_000)]],
  });

  constructor() {
    this.simpleForm.controls.source.valueChanges.subscribe((s) => this.source.set(s));
  }

  protected setTab(t: 'simple' | 'wf'): void {
    this.tab.set(t);
    this.error.set(null);
  }

  protected run(): void {
    const f = this.simpleForm;
    if (f.invalid) return f.markAllAsTouched();
    const v = f.getRawValue();
    const synth = v.source === 'synthetic';
    void this.exec(async () => {
      this.simple.set(await this.api.run({
        source: v.source, coinId: v.coinId, interval: v.interval, fast: v.fast, slow: v.slow, initialCash: v.initialCash,
        ...(synth ? { seed: v.seed, candles: v.candles } : { from: v.from || undefined, to: v.to || undefined }),
      }));
    });
  }

  protected runWf(): void {
    const f = this.wfForm;
    if (f.invalid) return f.markAllAsTouched();
    const v = f.getRawValue();
    void this.exec(async () => {
      this.wf.set(await this.api.walkForward({ ...v, from: v.from || undefined }));
    });
  }

  protected bad(c: AbstractControl): boolean {
    return c.invalid && c.touched;
  }

  private async exec(job: () => Promise<void>): Promise<void> {
    this.loading.set(true);
    this.error.set(null);
    try {
      await job();
    } catch (e) {
      this.error.set((e as Error).message);
    } finally {
      this.loading.set(false);
    }
  }
}
