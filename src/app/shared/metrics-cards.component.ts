import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { MetricsDto } from '../bot/models';
import { money, pct } from './format';

@Component({
  selector: 'app-metrics-cards',
  template: `
    <dl class="metricas">
      @if (capital() !== null) {
        <div class="metrica"><dt>Capital</dt><dd>{{ money(capital()!) }}</dd></div>
      }
      <div class="metrica">
        <dt>Retorno</dt>
        <dd [class.pos]="m().totalReturnPct > 0" [class.neg]="m().totalReturnPct < 0">{{ pct(m().totalReturnPct) }}</dd>
        <dd class="aparte">Comprar y mantener: {{ pct(m().buyHoldReturnPct) }}</dd>
      </div>
      <div class="metrica"><dt>Caída máxima</dt><dd>{{ m().maxDrawdownPct.toFixed(2) }} %</dd></div>
      <div class="metrica"><dt>Operaciones</dt><dd>{{ m().trades }}</dd></div>
      <div class="metrica"><dt>Ganadoras</dt><dd>{{ m().winRatePct.toFixed(1) }} %</dd></div>
      @if (full()) {
        <div class="metrica"><dt>Sharpe</dt><dd>{{ m().sharpe.toFixed(2) }}</dd></div>
        <div class="metrica"><dt>Factor de beneficio</dt><dd>{{ m().profitFactor === null ? '—' : m().profitFactor!.toFixed(2) }}</dd></div>
        <div class="metrica"><dt>Comisiones</dt><dd>{{ money(m().feesPaid) }}</dd></div>
      }
    </dl>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MetricsCardsComponent {
  readonly metrics = input.required<MetricsDto>();
  readonly capital = input<number | null>(null);
  readonly full = input(false);
  protected readonly m = computed(() => this.metrics());
  protected readonly money = money;
  protected readonly pct = pct;
}
