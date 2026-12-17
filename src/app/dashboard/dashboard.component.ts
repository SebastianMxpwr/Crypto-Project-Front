import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { DatePipe, DecimalPipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { PricesService } from '../prices/prices.service';

@Component({
  selector: 'app-dashboard',
  imports: [DatePipe, DecimalPipe, RouterLink],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DashboardComponent {
  protected readonly svc = inject(PricesService);
  protected readonly status = this.svc.status;
  protected readonly prices = this.svc.prices;
  protected readonly lastUpdate = computed(() =>
    this.prices().reduce((max, p) => (p.updatedAt > max ? p.updatedAt : max), ''),
  );
  private readonly usd = new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'USD' });

  protected money(v: number): string {
    return this.usd.format(v);
  }
}
