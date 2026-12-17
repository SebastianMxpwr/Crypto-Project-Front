import { Injectable } from '@angular/core';
import { environment } from '../../environments/environment';
import { BacktestRequest, BacktestResult, CompareRequest, CompareResult, WalkForwardRequest, WalkForwardResult } from '../bot/models';

@Injectable({ providedIn: 'root' })
export class BacktestService {
  run(req: BacktestRequest): Promise<BacktestResult> {
    return this.post('/api/backtest/run', req);
  }

  walkForward(req: WalkForwardRequest): Promise<WalkForwardResult> {
    return this.post('/api/backtest/walkforward', req);
  }

  compare(req: CompareRequest): Promise<CompareResult> {
    return this.post('/api/backtest/compare', req);
  }

  /** Lanza Error con el mensaje del back (400) o uno genérico. */
  private async post<T>(path: string, body: unknown): Promise<T> {
    let res: Response;
    try {
      res = await fetch(`${environment.apiUrl}${path}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
    } catch {
      throw new Error('No se pudo contactar al servidor.');
    }
    const data = await res.json().catch(() => null);
    if (!res.ok) throw new Error(data?.error ?? `El servidor respondió ${res.status}`);
    return data as T;
  }
}
