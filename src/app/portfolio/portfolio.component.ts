import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { COINS } from '../bot/models';
import { PricesService } from '../prices/prices.service';
import { money, pct, signedMoney } from '../shared/format';
import { PortfolioDto, PortfolioTrade, Position, Side, Totals } from './portfolio.models';
import { PortfolioService } from './portfolio.service';

type LivePosition = Position & { live: boolean };

@Component({
  selector: 'app-portfolio',
  imports: [ReactiveFormsModule, DatePipe],
  templateUrl: './portfolio.component.html',
  styleUrl: './portfolio.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PortfolioComponent {
  private readonly api = inject(PortfolioService);
  private readonly prices = inject(PricesService);
  protected readonly coins = COINS;
  protected readonly money = money;
  protected readonly pct = pct;
  protected readonly signedMoney = signedMoney;

  protected readonly data = signal<PortfolioDto | null>(null);
  protected readonly trades = signal<PortfolioTrade[]>([]);
  protected readonly error = signal<string | null>(null);
  protected readonly busy = signal(false);

  protected readonly form = inject(FormBuilder).nonNullable.group({
    coinId: ['bitcoin'],
    side: ['buy' as Side],
    quantity: [null as number | null, [Validators.required, Validators.min(Number.MIN_VALUE)]],
    priceUsd: [null as number | null],
    executedAt: [''],
  });
  private readonly coinId = signal('bitcoin');

  private readonly live = computed(() => new Map(this.prices.prices().map((p) => [p.id, p.priceUsd])));
  /** Precio actual de la moneda elegida (pista del formulario). */
  protected readonly hint = computed(() => this.live().get(this.coinId()) ?? null);

  /** Posiciones con valor y P/L recalculados con el precio en vivo; si falta, el del GET. */
  protected readonly positions = computed<LivePosition[]>(() =>
    (this.data()?.positions ?? []).map((p) => {
      const price = this.live().get(p.coinId) ?? p.priceUsd;
      if (price === null || p.quantity === 0) return { ...p, priceUsd: price, live: false };
      const value = p.quantity * price;
      const unreal = value - p.costBasisUsd;
      return {
        ...p, priceUsd: price, valueUsd: value, unrealizedPnlUsd: unreal,
        unrealizedPct: p.costBasisUsd ? (unreal / p.costBasisUsd) * 100 : null, live: true,
      };
    }),
  );

  protected readonly totals = computed<Totals | null>(() => {
    const t = this.data()?.totals;
    if (!t) return null;
    const open = this.positions().filter((p) => p.quantity > 0);
    if (open.some((p) => p.valueUsd === null)) return { ...t, valueUsd: null, unrealizedPnlUsd: null, totalPnlUsd: null };
    const value = open.reduce((s, p) => s + p.valueUsd!, 0);
    const unreal = open.reduce((s, p) => s + p.unrealizedPnlUsd!, 0);
    return { ...t, valueUsd: value, unrealizedPnlUsd: unreal, totalPnlUsd: unreal + t.realizedPnlUsd };
  });

  protected readonly symbol = (id: string) => this.data()?.positions.find((p) => p.coinId === id)?.symbol ?? id;

  constructor() {
    this.form.controls.coinId.valueChanges.subscribe((c) => this.coinId.set(c));
    void this.refresh();
  }

  protected tone(v: number | null): string { return v === null ? '' : v > 0 ? 'sube' : v < 0 ? 'baja' : 'neutra'; }
  protected sm(v: number | null): string { return v === null ? '—' : signedMoney(v); }
  protected m(v: number | null): string { return v === null ? '—' : money(v); }

  protected async submit(): Promise<void> {
    if (this.form.invalid || this.busy()) return;
    const f = this.form.getRawValue();
    const req: { coinId: string; side: Side; quantity: number; priceUsd?: number; executedAt?: string } = {
      coinId: f.coinId, side: f.side, quantity: f.quantity!,
    };
    if (f.priceUsd !== null && String(f.priceUsd) !== '') req.priceUsd = f.priceUsd;
    if (f.executedAt) req.executedAt = new Date(f.executedAt).toISOString();
    await this.act(() => this.api.add(req), () => this.form.patchValue({ quantity: null, priceUsd: null, executedAt: '' }));
  }

  protected async remove(t: PortfolioTrade): Promise<void> {
    if (!confirm(`¿Borrar esta operación de ${this.symbol(t.coinId)}?`)) return;
    await this.act(() => this.api.remove(t.id));
  }

  private async act(fn: () => Promise<unknown>, ok?: () => void): Promise<void> {
    this.busy.set(true);
    this.error.set(null);
    try {
      await fn();
      ok?.();
      await this.refresh();
    } catch (e) {
      this.error.set((e as Error).message);
    } finally {
      this.busy.set(false);
    }
  }

  private async refresh(): Promise<void> {
    try {
      const [d, t] = await Promise.all([this.api.get(), this.api.trades()]);
      this.data.set(d);
      this.trades.set(t);
    } catch (e) {
      this.error.set((e as Error).message);
    }
  }
}
