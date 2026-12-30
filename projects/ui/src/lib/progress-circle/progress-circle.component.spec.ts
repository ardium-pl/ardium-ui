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

  describe('percentage', () => {
    const text = (circle: HTMLElement) => circle.querySelector('.ard-progress-circle-value')!.textContent!.trim();
    const fill = (circle: HTMLElement) =>
      circle.querySelector<HTMLElement>('.ard-progress-circle-overlay')!.style.getPropertyValue('--ard-_progress-circle-fill-amount');

    const cases = [
      { value: 3, max: 8, percent: 37.5, text: '38%' },
      { value: 12, max: 8, percent: 100, text: '100%' },
      { value: -4, max: 8, percent: 0, text: '0%' },
      { value: 0, max: 0, percent: 0, text: '0%' },
      { value: 5, max: 0, percent: 0, text: '0%' },
      { value: 5, max: -10, percent: 0, text: '0%' },
    ];
    for (const { value, max, percent, text: expectedText } of cases) {
      it(`should be ${percent} when value is ${value} and max is ${max}`, () => {
        const circle = render({ value, max });
        expect(fixture.componentInstance.percentValue()).toBe(percent);
        expect(fixture.componentInstance.getValueContext()).toEqual({ value, max, percentValue: percent, $implicit: percent });
        expect(text(circle)).toBe(expectedText);
        expect(fill(circle)).toBe(`${percent}%`);

        render({ reverse: true });
        expect(fill(circle)).toBe(`${100 - percent}%`);
      });
    }

    it('should expose no progress when max is not a positive number', () => {
      const circle = render({ value: 5, max: 0 });
      expect(circle.getAttribute('aria-valuenow')).toBe('0');
      // the default is 100
      expect(circle.hasAttribute('aria-valuemax')).toBeFalse();
    });
  });

  it('should have a label only when it is defined', () => {
    const circle = render({});
    expect(circle.hasAttribute('aria-label')).toBeFalse();

    render({ ariaLabel: 'Uploading' });
    expect(circle.getAttribute('aria-label')).toBe('Uploading');
  });
});
