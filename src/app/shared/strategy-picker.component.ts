import { ChangeDetectionStrategy, Component, computed, effect, inject, input, output, signal } from '@angular/core';
import { StrategyChoice, StrategyId } from '../bot/models';
import { StrategiesService } from '../bot/strategies.service';

type Values = Record<string, number>;
/** Reglas entre parámetros (contrato B4). Devuelven el mensaje si se rompen. */
const RULES: Record<StrategyId, (v: Values) => string | null> = {
  'sma-cross': (v) => (v['fast'] >= v['slow'] ? 'La media rápida debe ser menor que la lenta.' : null),
  'mean-reversion': (v) =>
    v['exitZ'] <= -v['entryZ'] ? 'La salida (z) debe ser mayor que la entrada con signo negativo (−entrada).' : null,
  breakout: (v) => (v['exitN'] >= v['entryN'] ? 'El mínimo de N velas debe ser menor que el máximo.' : null),
};

@Component({
  selector: 'app-strategy-picker',
  template: `
    <div class="formulario">
      <div class="campo">
        <label [for]="id + '-sel'">Estrategia</label>
        <select [id]="id + '-sel'" [disabled]="disabled()" [attr.aria-describedby]="id + '-desc'"
          (change)="pick($any($event.target).value)">
          @for (s of svc.strategies(); track s.id) {
            <option [value]="s.id" [selected]="s.id === info()?.id">{{ s.name }}</option>
          }
        </select>
        <p [id]="id + '-desc'" class="ayuda">{{ info()?.description ?? svc.error() ?? 'Cargando estrategias…' }}</p>
      </div>
      @if (withParams() && info(); as i) {
        @for (p of i.params; track p.key) {
          <div class="campo">
            <label [for]="id + '-' + p.key">{{ p.label }}</label>
            <input [id]="id + '-' + p.key" type="number" [min]="p.min" [max]="p.max" [step]="p.step"
              [value]="values()[p.key]" [disabled]="disabled()"
              [attr.aria-invalid]="rangeError(p.key) !== null || rule() !== null"
              [attr.aria-describedby]="rangeError(p.key) ? id + '-e-' + p.key : rule() ? id + '-rule' : null"
              (input)="set(p.key, $any($event.target).valueAsNumber)" />
            @if (rangeError(p.key); as e) { <p class="error" [id]="id + '-e-' + p.key">{{ e }}</p> }
          </div>
        }
      }
      <div class="campo">
        <label class="opcion-radio">
          <input type="checkbox" [checked]="regime()" [disabled]="disabled()" [attr.aria-describedby]="id + '-reg'"
            (change)="regime.set($any($event.target).checked)" />
          <span><strong>Filtro de régimen</strong></span>
        </label>
        <p [id]="id + '-reg'" class="ayuda">Solo entra cuando el mercado está en tendencia (cruce, ruptura) o lateral (reversión).</p>
      </div>
    </div>
    @if (rule(); as r) { <p [id]="id + '-rule'" class="aviso aviso-error" role="alert">{{ r }}</p> }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class StrategyPickerComponent {
  protected readonly svc = inject(StrategiesService);
  /** Prefijo de ids para poder tener dos pickers en la página. */
  readonly idPrefix = input('sp');
  readonly withParams = input(true);
  readonly disabled = input(false);
  /** Elección válida, o null mientras haya errores o no cargue el catálogo. */
  readonly choice = output<StrategyChoice | null>();

  protected get id(): string { return this.idPrefix(); }
  private readonly selected = signal<StrategyId | null>(null);
  private readonly edited = signal<Values>({});
  protected readonly regime = signal(false);
  protected readonly info = computed(() => {
    const all = this.svc.strategies();
    return all.find((s) => s.id === this.selected()) ?? all[0] ?? null;
  });
  protected readonly values = computed<Values>(() => {
    const i = this.info();
    return i ? Object.fromEntries(i.params.map((p) => [p.key, this.edited()[p.key] ?? p.default])) : {};
  });
  protected readonly rule = computed(() => {
    const i = this.info();
    // Las reglas solo aplican si cada campo está en rango (si no, ya hay error propio).
    return i && this.withParams() && i.params.every((p) => !this.rangeError(p.key)) ? RULES[i.id](this.values()) : null;
  });

  constructor() {
    effect(() => {
      const i = this.info();
      const ok = i && (!this.withParams() || (i.params.every((p) => !this.rangeError(p.key)) && !this.rule()));
      this.choice.emit(ok ? { strategy: i.id, params: this.withParams() ? this.values() : {}, regimeFilter: this.regime() } : null);
    });
  }

  protected pick(id: StrategyId): void {
    this.selected.set(id);
    this.edited.set({});
  }

  protected set(key: string, v: number): void {
    this.edited.update((e) => ({ ...e, [key]: v }));
  }

  protected rangeError(key: string): string | null {
    const p = this.info()?.params.find((x) => x.key === key);
    const v = this.values()[key];
    return p && !(v >= p.min && v <= p.max) ? `${p.label}: entre ${p.min} y ${p.max}.` : null;
  }
}
