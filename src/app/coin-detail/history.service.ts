import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { CoinHistory, HistoryRange } from './history';

@Injectable({ providedIn: 'root' })
export class HistoryService {
  private readonly http = inject(HttpClient);

  get(id: string, range: HistoryRange): Observable<CoinHistory> {
    return this.http.get<CoinHistory>(`${environment.apiUrl}/api/coins/${encodeURIComponent(id)}/history`, {
      params: { range },
    });
  }
}
