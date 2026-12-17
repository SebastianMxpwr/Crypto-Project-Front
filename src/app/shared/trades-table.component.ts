import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { TradeDto } from '../bot/models';
import { money, signedMoney } from './format';

@Component({
  selector: 'app-trades-table',
  imports: [DatePipe],
  template: `
    @if (trades().length === 0) {
      <div class="vacio"><span class="icono" aria-hidden="true">receipt_long</span><p>Sin operaciones todavía.</p></div>
    } @else {
      <div class="tabla-contenedor">
        <table class="tabla tabla-resp">
          <caption class="oculto">Operaciones simuladas</caption>
          <thead>
            <tr>
              <th scope="col">Entrada</th><th scope="col">Salida</th>
              <th scope="col" class="num">P/L neto</th><th scope="col" class="num">Comisiones</th><th scope="col">Motivo</th>
            </tr>
          </thead>
          <tbody>
            @for (t of trades(); track t.exitTime + t.entryTime) {
              <tr>
                <td data-label="Entrada">{{ t.entryTime | date: 'dd/MM HH:mm' }} · {{ money(t.entryPrice) }}</td>
                <td data-label="Salida">{{ t.exitTime | date: 'dd/MM HH:mm' }} · {{ money(t.exitPrice) }}</td>
                <td class="num" data-label="P/L neto"><span class="tendencia" [class.sube]="t.netPnl >= 0" [class.baja]="t.netPnl < 0">{{ signedMoney(t.netPnl) }}</span></td>
                <td class="num" data-label="Comisiones">{{ money(t.fees) }}</td>
                <td data-label="Motivo">{{ t.reason }}</td>
              </tr>
            }
          </tbody>
        </table>
      </div>
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TradesTableComponent {
  readonly trades = input.required<TradeDto[]>();
  protected readonly money = money;
  protected readonly signedMoney = signedMoney;
}
