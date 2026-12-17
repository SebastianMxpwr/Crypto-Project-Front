import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { HistoryService } from './history.service';
import { CoinHistory } from './history';

describe('HistoryService', () => {
  it('arma la URL con el rango y devuelve la respuesta tipada', () => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    const http = TestBed.inject(HttpTestingController);
    const body: CoinHistory = {
      id: 'bitcoin', symbol: 'BTC', range: '7d', interval: '1h',
      candles: [{ time: 1, open: 1, high: 2, low: 0.5, close: 1.5, volume: 10 }],
    };
    let got: CoinHistory | undefined;
    TestBed.inject(HistoryService).get('bitcoin', '7d').subscribe((h) => (got = h));
    const req = http.expectOne((r) => r.url.endsWith('/api/coins/bitcoin/history'));
    expect(req.request.params.get('range')).toBe('7d');
    req.flush(body);
    expect(got).toEqual(body);
    http.verify();
  });
});
