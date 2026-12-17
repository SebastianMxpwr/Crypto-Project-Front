import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { AbstractControl, FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { BacktestResult, COINS, CompareResult, StrategyChoice, WalkForwardResult } from '../bot/models';
import { paramsText, pct } from '../shared/format';
import { LineChartComponent } from '../shared/line-chart.component';
import { MetricsCardsComponent } from '../shared/metrics-cards.component';
import { StrategyPickerComponent } from '../shared/strategy-picker.component';
import { TradesTableComponent } from '../shared/trades-table.component';
import { BacktestService } from './backtest.service';

const INTERVALS = ['1h', '4h', '1d'];

@Component({
  selector: 'app-backtest',
  imports: [ReactiveFormsModule, DatePipe, LineChartComponent, MetricsCardsComponent, TradesTableComponent, StrategyPickerComponent],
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
  protected readonly paramsText = paramsText;
  protected readonly simpleChoice = signal<StrategyChoice | null>(null);
  protected readonly wfChoice = signal<StrategyChoice | null>(null);

  protected readonly tab = signal<'simple' | 'wf' | 'compare'>('simple');
  protected readonly loading = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly simple = signal<BacktestResult | null>(null);
  protected readonly wf = signal<WalkForwardResult | null>(null);
  protected readonly cmp = signal<CompareResult | null>(null);
  protected readonly source = signal<'synthetic' | 'binance'>('synthetic');

  protected readonly simpleForm = this.fb.group({
      source: ['synthetic' as 'synthetic' | 'binance'],
      coinId: ['bitcoin'],
      interval: ['1h'],
      from: ['2022-01-01'],
      to: [''],
      seed: [42],
      candles: [5000, [Validators.min(100), Validators.max(20000)]],
      initialCash: [1000, [Validators.required, Validators.min(100), Validators.max(10_000_000)]],
    },
  );
  protected readonly wfForm = this.fb.group({
    coinId: ['bitcoin'],
    interval: ['1h'],
    from: ['2022-01-01'],
    train: [4320, [Validators.required, Validators.min(10)]],
    test: [720, [Validators.required, Validators.min(10)]],
    initialCash: [1000, [Validators.required, Validators.min(100), Validators.max(10_000_000)]],
  });

  protected readonly cmpForm = this.fb.group({
    coinId: ['bitcoin'],
    interval: ['1d'],
    from: ['2022-01-01'],
    includeHoldout: [false],
    initialCash: [1000, [Validators.required, Validators.min(100), Validators.max(10_000_000)]],
  });

  constructor() {
    this.simpleForm.controls.source.valueChanges.subscribe((s) => this.source.set(s));
  }

  protected setTab(t: 'simple' | 'wf' | 'compare'): void {
    this.tab.set(t);
    this.error.set(null);
  }

  protected run(): void {
    const f = this.simpleForm;
    if (f.invalid) return f.markAllAsTouched();
    const choice = this.simpleChoice();
    if (!choice) return;
    const v = f.getRawValue();
    const synth = v.source === 'synthetic';
    void this.exec(async () => {
      this.simple.set(await this.api.run({
        source: v.source, coinId: v.coinId, interval: v.interval, ...choice, initialCash: v.initialCash,
        ...(synth ? { seed: v.seed, candles: v.candles } : { from: v.from || undefined, to: v.to || undefined }),
      }));
    });
  }

  protected runWf(): void {
    const f = this.wfForm;
    if (f.invalid) return f.markAllAsTouched();
    const c = this.wfChoice();
    if (!c) return;
    const v = f.getRawValue();
    void this.exec(async () => {
      this.wf.set(await this.api.walkForward({ ...v, from: v.from || undefined, strategy: c.strategy, regimeFilter: c.regimeFilter }));
    });
  }

  protected runCompare(): void {
    const f = this.cmpForm;
    if (f.invalid) return f.markAllAsTouched();
    const v = f.getRawValue();
    void this.exec(async () => {
      this.cmp.set(await this.api.compare({ ...v, from: v.from || undefined }));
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
