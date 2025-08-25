import { ComponentFixture, TestBed } from '@angular/core/testing';

import { CryptoSelectedComponent } from './crypto-selected.component';

describe('CryptoSelectedComponent', () => {
  let component: CryptoSelectedComponent;
  let fixture: ComponentFixture<CryptoSelectedComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CryptoSelectedComponent]
    })
    .compileComponents();
    
    fixture = TestBed.createComponent(CryptoSelectedComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
