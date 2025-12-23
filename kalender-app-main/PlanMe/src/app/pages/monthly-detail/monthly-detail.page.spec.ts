import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MonthlyDetailPage } from './monthly-detail.page';

describe('MonthlyDetailPage', () => {
  let component: MonthlyDetailPage;
  let fixture: ComponentFixture<MonthlyDetailPage>;

  beforeEach(() => {
    fixture = TestBed.createComponent(MonthlyDetailPage);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
