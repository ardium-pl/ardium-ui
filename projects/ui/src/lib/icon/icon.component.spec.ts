import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ArdiumIconComponent } from './icon.component';
import { ArdiumIconModule } from './icon.module';

describe('ArdiumIconComponent', () => {
  let fixture: ComponentFixture<ArdiumIconComponent>;
  const icon = (): HTMLElement => fixture.nativeElement.querySelector('.ard-icon');

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [ArdiumIconModule] });
    fixture = TestBed.createComponent(ArdiumIconComponent);
    fixture.componentRef.setInput('icon', 'home');
  });

  it('should be hidden from assistive technologies without ariaLabel', () => {
    fixture.detectChanges();
    expect(icon().getAttribute('aria-hidden')).toBe('true');
    expect(icon().hasAttribute('aria-label')).toBeFalse();
    expect(icon().hasAttribute('role')).toBeFalse();
  });

  it('should be exposed as an image with ariaLabel', () => {
    fixture.componentRef.setInput('ariaLabel', 'Home page');
    fixture.detectChanges();
    expect(icon().hasAttribute('aria-hidden')).toBeFalse();
    expect(icon().getAttribute('aria-label')).toBe('Home page');
    expect(icon().getAttribute('role')).toBe('img');
  });
});
