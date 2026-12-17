import { DestroyRef, inject, Injectable, InjectionToken, signal } from '@angular/core';
import { HubConnectionBuilder } from '@microsoft/signalr';
import { environment } from '../../environments/environment';
import { PriceSnapshot } from './price-snapshot';

export type ConnectionStatus = 'conectando' | 'en vivo' | 'reconectando' | 'sin conexión';

/** Parte del HubConnection que usa el servicio (permite un hub falso en pruebas). */
export interface PriceHub {
  on(event: string, handler: (prices: PriceSnapshot[]) => void): void;
  onreconnecting(handler: () => void): void;
  onreconnected(handler: () => void): void;
  onclose(handler: () => void): void;
  start(): Promise<void>;
}

export const PRICE_HUB_FACTORY = new InjectionToken<() => PriceHub>('PRICE_HUB_FACTORY', {
  providedIn: 'root',
  factory: () => () =>
    new HubConnectionBuilder()
      .withUrl(`${environment.apiUrl}/hubs/prices`)
      .withAutomaticReconnect()
      .build(),
});

const RETRY_MS = 5000;
const FLASH_MS = 1200;

@Injectable({ providedIn: 'root' })
export class PricesService {
  readonly prices = signal<PriceSnapshot[]>([]);
  readonly status = signal<ConnectionStatus>('conectando');
  /** Ids de monedas cuyo precio cambió en la última actualización (para resaltar la fila). */
  readonly changed = signal<ReadonlySet<string>>(new Set());

  private readonly hub = inject(PRICE_HUB_FACTORY)();
  private timers = new Set<ReturnType<typeof setTimeout>>();

  constructor() {
    inject(DestroyRef).onDestroy(() => this.timers.forEach(clearTimeout));
    this.hub.on('prices', (p) => this.setPrices(p));
    this.hub.onreconnecting(() => this.status.set('reconectando'));
    this.hub.onreconnected(() => this.status.set('en vivo'));
    this.hub.onclose(() => {
      this.status.set('sin conexión');
      this.later(() => this.connect());
    });
    this.connect();
  }

  private async connect(): Promise<void> {
    this.status.set(this.prices().length ? 'reconectando' : 'conectando');
    try {
      const res = await fetch(`${environment.apiUrl}/api/prices`);
      if (!res.ok) throw new Error(String(res.status));
      this.setPrices(await res.json());
      await this.hub.start();
      this.status.set('en vivo');
    } catch {
      this.status.set('sin conexión');
      this.later(() => this.connect());
    }
  }

  private setPrices(next: PriceSnapshot[]): void {
    const old = new Map(this.prices().map((p) => [p.id, p.priceUsd]));
    const changed = next.filter((p) => old.has(p.id) && old.get(p.id) !== p.priceUsd).map((p) => p.id);
    this.prices.set(next);
    if (changed.length) {
      this.changed.set(new Set(changed));
      this.later(() => this.changed.set(new Set()), FLASH_MS);
    }
  }

  private later(fn: () => void, ms = RETRY_MS): void {
    const t = setTimeout(() => {
      this.timers.delete(t);
      fn();
    }, ms);
    this.timers.add(t);
  }
}
