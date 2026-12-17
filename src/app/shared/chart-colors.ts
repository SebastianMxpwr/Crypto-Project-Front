/** Lee las variables --pv-* del tema; el elemento las resuelve a rgb() para que la librería las entienda. */
import { ColorType } from 'lightweight-charts';

export function chartColors(el: HTMLElement) {
  const css = (name: string) => {
    el.style.color = `var(${name})`;
    return getComputedStyle(el).color;
  };
  const up = css('--pv-exito');
  const down = css('--pv-error');
  return {
    primary: css('--pv-primario'),
    text: css('--pv-texto'),
    chart: {
      layout: { background: { type: ColorType.Solid, color: css('--pv-superficie') }, textColor: css('--pv-texto') },
      grid: { vertLines: { color: css('--pv-borde') }, horzLines: { color: css('--pv-borde') } },
    },
    candles: { upColor: up, borderUpColor: up, wickUpColor: up, downColor: down, borderDownColor: down, wickDownColor: down },
    up,
    down,
  };
}
