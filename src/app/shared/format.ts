import { AbstractControl, ValidationErrors } from '@angular/forms';
const usd = new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'USD' });
export const money = (v: number): string => usd.format(v);
/** Porcentaje con signo explícito: "+1.23 %". */
export const pct = (v: number): string => `${v > 0 ? '+' : ''}${v.toFixed(2)} %`;
export const signedMoney = (v: number): string => `${v > 0 ? '+' : ''}${usd.format(v)}`;

/** La media rápida debe ser menor que la lenta. */
export function fastLessThanSlow(g: AbstractControl): ValidationErrors | null {
  const { fast, slow } = g.value;
  return fast != null && slow != null && fast >= slow ? { fastSlow: true } : null;
}
