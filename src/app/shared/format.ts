const usd = new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'USD' });
export const money = (v: number): string => usd.format(v);
/** Porcentaje con signo explícito: "+1.23 %". */
export const pct = (v: number): string => `${v > 0 ? '+' : ''}${v.toFixed(2)} %`;
export const signedMoney = (v: number): string => `${v > 0 ? '+' : ''}${usd.format(v)}`;

/** "lookback 20 · entryZ 2" */
export const paramsText = (p: Record<string, number> | null): string =>
  p && Object.keys(p).length ? Object.entries(p).map(([k, v]) => `${k} ${v}`).join(' · ') : '—';
