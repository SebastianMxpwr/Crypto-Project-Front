import { TestBed } from '@angular/core/testing';
import { StrategyChoice } from '../bot/models';
import { fakeStrategies } from '../bot/testing';
import { StrategyPickerComponent } from './strategy-picker.component';

function setup() {
  TestBed.configureTestingModule({ providers: [fakeStrategies] });
  const f = TestBed.createComponent(StrategyPickerComponent);
  const emitted: (StrategyChoice | null)[] = [];
  f.componentInstance.choice.subscribe((c) => emitted.push(c));
  f.detectChanges();
  return { f, emitted, el: f.nativeElement as HTMLElement };
}
const type = (el: HTMLElement, id: string, v: string) => {
  const i = el.querySelector(id) as HTMLInputElement;
  i.value = v;
  i.dispatchEvent(new Event('input'));
};

describe('StrategyPickerComponent', () => {
  it('genera los campos desde el catálogo y emite los defaults', () => {
    const { el, emitted } = setup();
    expect(el.querySelectorAll('input[type=number]').length).toBe(2);
    expect(el.querySelector('label[for=sp-fast]')!.textContent).toContain('Media rápida');
    expect(emitted.at(-1)).toEqual({ strategy: 'sma-cross', params: { fast: 20, slow: 50 }, regimeFilter: false });
  });

  it('con fast >= slow muestra el error y emite null', () => {
    const { f, el, emitted } = setup();
    type(el, '#sp-fast', '60');
    f.detectChanges();
    expect(el.querySelector('[role=alert]')!.textContent).toContain('La media rápida debe ser menor que la lenta');
    expect(emitted.at(-1)).toBeNull();
  });
});
