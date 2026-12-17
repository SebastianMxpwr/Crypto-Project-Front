import { DestroyRef, inject, Injectable, InjectionToken, signal } from '@angular/core';
import { HubConnectionBuilder } from '@microsoft/signalr';
import { environment } from '../../environments/environment';
import { BotSnapshot, BotStatus, CandleDto, EquityPoint, StartRequest, TradeDto } from './models';

export type BotConnection = 'conectando' | 'en vivo' | 'reconectando' | 'sin conexión';

/** Parte del HubConnection que usa el servicio (permite un hub falso en pruebas). */
export interface BotHub {
  on(event: string, handler: (...args: any[]) => void): void;
  onreconnecting(handler: () => void): void;
  onreconnected(handler: () => void): void;
  onclose(handler: () => void): void;
  start(): Promise<void>;
}

export const BOT_HUB_FACTORY = new InjectionToken<() => BotHub>('BOT_HUB_FACTORY', {
  providedIn: 'root',
  factory: () => () =>
    new HubConnectionBuilder().withUrl(`${environment.apiUrl}/hubs/bot`).withAutomaticReconnect().build(),
});

const MAX = 500;
const RETRY_MS = 5000;

@Injectable({ providedIn: 'root' })
export class BotService {
  readonly status = signal<BotStatus | null>(null);
  readonly candles = signal<CandleDto[]>([]);
  readonly equity = signal<EquityPoint[]>([]);
  readonly trades = signal<TradeDto[]>([]);
  readonly connection = signal<BotConnection>('conectando');
  /** Error de la última acción (iniciar/detener) devuelto por el back. */
  readonly actionError = signal<string | null>(null);
  readonly busy = signal(false);

  private readonly hub = inject(BOT_HUB_FACTORY)();
  private timers = new Set<ReturnType<typeof setTimeout>>();

  constructor() {
    inject(DestroyRef).onDestroy(() => this.timers.forEach(clearTimeout));
    this.hub.on('status', (s: BotStatus) => this.status.set(s));
    this.hub.on('tick', (t: { candle: CandleDto; equity: number }) => {
      this.candles.update((c) => this.append(c, t.candle, (x) => x.time));
      this.equity.update((e) => this.append(e, { time: t.candle.time, equity: t.equity }, (x) => x.time));
    });
    this.hub.on('trade', (t: TradeDto) => this.trades.update((l) => [t, ...l]));
    this.hub.onreconnecting(() => this.connection.set('reconectando'));
    this.hub.onreconnected(() => {
      this.connection.set('en vivo');
      void this.loadSnapshot(); // pudo perder velas mientras estaba caído
    });
    this.hub.onclose(() => {
      this.connection.set('sin conexión');
      this.later(() => this.connect());
    });
    void this.connect();
  }

  async start(req: StartRequest): Promise<void> {
    await this.post('/api/bot/start', req);
  }

  async stop(): Promise<void> {
    await this.post('/api/bot/stop');
  }

  private async post(path: string, body?: unknown): Promise<void> {
    this.busy.set(true);
    this.actionError.set(null);
    try {
      const res = await fetch(`${environment.apiUrl}${path}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: body === undefined ? undefined : JSON.stringify(body),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        this.actionError.set(data?.error ?? `El servidor respondió ${res.status}`);
        return;
      }
      this.status.set(data as BotStatus);
      if (path.endsWith('/start')) { // arranque nuevo: el back reinicia velas, equity y operaciones
        await this.loadSnapshot();
      }
    } catch {
      this.actionError.set('No se pudo contactar al servidor.');
    } finally {
      this.busy.set(false);
    }
  }

  private async connect(): Promise<void> {
    this.connection.set(this.status() ? 'reconectando' : 'conectando');
    try {
      await this.loadSnapshot(true);
      await this.hub.start();
      this.connection.set('en vivo');
    } catch {
      this.connection.set('sin conexión');
      this.later(() => this.connect());
    }
  }

  private async loadSnapshot(strict = false): Promise<void> {
    try {
      const res = await fetch(`${environment.apiUrl}/api/bot/snapshot`);
      if (!res.ok) throw new Error(String(res.status));
      const s: BotSnapshot = await res.json();
      this.status.set(s.status);
      this.candles.set(s.candles.slice(-MAX));
      this.equity.set(s.equity.slice(-MAX));
      this.trades.set(s.trades);
    } catch (e) {
      if (strict) throw e;
    }
  }

  /** Agrega al final (o reemplaza si es la misma vela) y conserva las últimas MAX. */
  private append<T>(list: T[], item: T, time: (x: T) => number): T[] {
    const last = list.at(-1);
    const next = last && time(last) === time(item) ? [...list.slice(0, -1), item] : [...list, item];
    return next.length > MAX ? next.slice(-MAX) : next;
  }

  private later(fn: () => void): void {
    const t = setTimeout(() => {
      this.timers.delete(t);
      fn();
    }, RETRY_MS);
    this.timers.add(t);
  }
}
