import { Injectable } from '@angular/core';
import { environment } from '../../environments/environment';
import { PortfolioDto, PortfolioTrade, TradeRequest } from './portfolio.models';

@Injectable({ providedIn: 'root' })
export class PortfolioService {
  get(): Promise<PortfolioDto> { return this.call('GET', '/api/portfolio'); }
  trades(): Promise<PortfolioTrade[]> { return this.call('GET', '/api/portfolio/trades'); }
  add(req: TradeRequest): Promise<PortfolioTrade> { return this.call('POST', '/api/portfolio/trades', req); }
  remove(id: number): Promise<void> { return this.call('DELETE', `/api/portfolio/trades/${id}`); }

  /** Lanza Error con el `error` del back (400, 409, 503) o uno genérico. */
  private async call<T>(method: string, path: string, body?: unknown): Promise<T> {
    let res: Response;
    try {
      res = await fetch(`${environment.apiUrl}${path}`, {
        method,
        headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
        body: body === undefined ? undefined : JSON.stringify(body),
      });
    } catch {
      throw new Error('No se pudo contactar al servidor.');
    }
    const data = res.status === 204 ? null : await res.json().catch(() => null);
    if (!res.ok) throw new Error(data?.error ?? `El servidor respondió ${res.status}`);
    return data as T;
  }
}
