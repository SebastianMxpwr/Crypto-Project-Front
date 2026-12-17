import { TestBed } from '@angular/core/testing';
import { PortfolioService } from './portfolio.service';

describe('PortfolioService', () => {
  let calls: { url: string; init?: RequestInit }[];
  let reply: { status: number; body: unknown };
  let svc: PortfolioService;

  beforeEach(() => {
    calls = [];
    reply = { status: 200, body: {} };
    globalThis.fetch = ((url: string, init?: RequestInit) => {
      calls.push({ url, init });
      return Promise.resolve({ ok: reply.status < 400, status: reply.status, json: async () => reply.body });
    }) as unknown as typeof fetch;
    svc = TestBed.inject(PortfolioService);
  });

  it('GET portfolio y trades', async () => {
    await svc.get();
    await svc.trades();
    expect(calls.map((c) => [c.url.replace(/^.*\/api/, '/api'), c.init?.method])).toEqual([
      ['/api/portfolio', 'GET'], ['/api/portfolio/trades', 'GET'],
    ]);
  });

  it('POST manda el body como JSON', async () => {
    await svc.add({ coinId: 'bitcoin', side: 'buy', quantity: 1 });
    expect(calls[0].init?.method).toBe('POST');
    expect(calls[0].init?.body).toBe('{"coinId":"bitcoin","side":"buy","quantity":1}');
  });

  it('DELETE acepta 204 y un 409 lanza el error del back', async () => {
    reply = { status: 204, body: null };
    await svc.remove(7);
    expect(calls[0].url).toMatch(/\/api\/portfolio\/trades\/7$/);
    expect(calls[0].init?.method).toBe('DELETE');
    reply = { status: 409, body: { error: 'No tienes suficiente BTC' } };
    await expect(svc.remove(7)).rejects.toThrow('No tienes suficiente BTC');
  });
});
