import { ComponentFixture, TestBed } from '@angular/core/testing';

import { CryptoChartsComponent } from './crypto-charts.component';

describe('CryptoChartsComponent', () => {
  let component: CryptoChartsComponent;
  let fixture: ComponentFixture<CryptoChartsComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CryptoChartsComponent]
    })
    .compileComponents();
    
    fixture = TestBed.createComponent(CryptoChartsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
