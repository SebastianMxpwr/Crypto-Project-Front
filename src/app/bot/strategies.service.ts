import { Injectable, signal } from '@angular/core';
import { environment } from '../../environments/environment';
import { StrategyInfo } from './models';

/** Catálogo de estrategias: se pide una sola vez; nombres, rangos y defaults vienen del back. */
@Injectable({ providedIn: 'root' })
export class StrategiesService {
  readonly strategies = signal<StrategyInfo[]>([]);
  readonly error = signal<string | null>(null);

  constructor() {
    void this.load();
  }

  private async load(): Promise<void> {
    try {
      const res = await fetch(`${environment.apiUrl}/api/strategies`);
      if (!res.ok) throw new Error();
      this.strategies.set(await res.json());
    } catch {
      this.error.set('No se pudieron cargar las estrategias.');
    }
  }
}
