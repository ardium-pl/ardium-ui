import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ArdiumProgressCircleComponent } from './progress-circle.component';
import { ArdiumProgressCircleModule } from './progress-circle.module';

describe('ArdiumProgressCircleComponent', () => {
  let fixture: ComponentFixture<ArdiumProgressCircleComponent>;

  function render(inputs: Record<string, unknown>): HTMLElement {
    for (const [name, value] of Object.entries(inputs)) {
      fixture.componentRef.setInput(name, value);
    }
    fixture.detectChanges();
    return fixture.nativeElement.querySelector('.ard-progress-circle');
  }

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [ArdiumProgressCircleModule] });
    fixture = TestBed.createComponent(ArdiumProgressCircleComponent);
  });

  it('should expose the value to assistive technologies', () => {
    const circle = render({ value: 40 });
    expect(circle.getAttribute('role')).toBe('progressbar');
    expect(circle.getAttribute('aria-valuemin')).toBe('0');
    expect(circle.getAttribute('aria-valuemax')).toBe('100');
    expect(circle.getAttribute('aria-valuenow')).toBe('40');

    render({ value: 0 });
    expect(circle.getAttribute('aria-valuenow')).toBe('0');
  });

  it('should expose the value in relation to max', () => {
    const circle = render({ value: 3, max: 8 });
    expect(circle.getAttribute('aria-valuemax')).toBe('8');
    expect(circle.getAttribute('aria-valuenow')).toBe('3');
  });

  it('should keep the exposed value between 0 and max', () => {
    const circle = render({ value: 12, max: 8 });
    expect(circle.getAttribute('aria-valuenow')).toBe('8');

    render({ value: -1 });
    expect(circle.getAttribute('aria-valuenow')).toBe('0');
  });

  it('should expose the same value when reversed or when the text is hidden', () => {
    const circle = render({ value: 40, reverse: true, hideValue: true });
    expect(circle.getAttribute('aria-valuenow')).toBe('40');
  });

  it('should have a label only when it is defined', () => {
    const circle = render({});
    expect(circle.hasAttribute('aria-label')).toBeFalse();

    render({ ariaLabel: 'Uploading' });
    expect(circle.getAttribute('aria-label')).toBe('Uploading');
  });
});
