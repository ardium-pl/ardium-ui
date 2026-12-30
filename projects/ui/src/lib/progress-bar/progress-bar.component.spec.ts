import { Component, signal, ViewEncapsulation } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ArdiumProgressBarModule } from './progress-bar.module';
import { ProgressBarMode } from './progress-bar.types';

@Component({
  imports: [ArdiumProgressBarModule],
  template: `
    <ard-progress-bar
      [mode]="mode()"
      [value]="value()"
      [bufferValue]="80"
      [ariaLabel]="ariaLabel()"
      [style]="style()"
    />
  `,
  styleUrls: ['../../themes/default/progress-bar.scss'],
  encapsulation: ViewEncapsulation.None,
})
class HostComponent {
  readonly mode = signal<ProgressBarMode>(ProgressBarMode.Determinate);
  readonly value = signal<any>(40);
  readonly ariaLabel = signal('');
  readonly style = signal('');
}

describe('ArdiumProgressBarComponent', () => {
  let fixture: ComponentFixture<HostComponent>;
  let host: HostComponent;

  const bar = (): HTMLElement => fixture.nativeElement.querySelector('.ard-progress-bar');

  beforeEach(() => {
    fixture = TestBed.createComponent(HostComponent);
    host = fixture.componentInstance;
  });

  describe('accessibility', () => {
    for (const mode of [ProgressBarMode.Determinate, ProgressBarMode.Buffer]) {
      it(`should expose the value in ${mode} mode`, () => {
        host.mode.set(mode);
        fixture.detectChanges();
        expect(bar().getAttribute('role')).toBe('progressbar');
        expect(bar().getAttribute('aria-valuemin')).toBe('0');
        expect(bar().getAttribute('aria-valuemax')).toBe('100');
        expect(bar().getAttribute('aria-valuenow')).toBe('40');

        host.value.set(0);
        fixture.detectChanges();
        expect(bar().getAttribute('aria-valuenow')).toBe('0');
      });
    }

    for (const mode of [ProgressBarMode.Indeterminate, ProgressBarMode.Query]) {
      it(`should not expose the value in ${mode} mode`, () => {
        host.mode.set(mode);
        fixture.detectChanges();
        expect(bar().getAttribute('role')).toBe('progressbar');
        expect(bar().hasAttribute('aria-valuenow')).toBeFalse();
      });
    }

    it('should keep the exposed value between 0 and 100', () => {
      host.value.set(120);
      fixture.detectChanges();
      expect(bar().getAttribute('aria-valuenow')).toBe('100');

      host.value.set(-5);
      fixture.detectChanges();
      expect(bar().getAttribute('aria-valuenow')).toBe('0');
    });

    it('should have a label only when it is defined', () => {
      fixture.detectChanges();
      expect(bar().hasAttribute('aria-label')).toBeFalse();

      host.ariaLabel.set('Uploading');
      fixture.detectChanges();
      expect(bar().getAttribute('aria-label')).toBe('Uploading');
    });
  });

  describe('buffer animation', () => {
    /** Returns how far the dots move to the left during a single animation cycle, in pixels. */
    function getAnimationDistance(): number {
      host.mode.set(ProgressBarMode.Buffer);
      fixture.detectChanges();
      const animation = bar()
        .getAnimations({ subtree: true })
        .find(a => (a as CSSAnimation).animationName === 'buffer')!;
      animation.pause();
      animation.currentTime = (animation.effect!.getComputedTiming().duration as number) / 2;

      const dots = getComputedStyle(bar().querySelector('.ard-progress-bar__background')!, '::after');
      return new DOMMatrix(dots.transform).m41 * -2;
    }

    // dots are as wide as the bar is high and have the same space between them
    it('should move by the distance between dots at the default height', () => {
      expect(getAnimationDistance()).toBeCloseTo(8, 1);
    });

    it('should move by the distance between dots at a custom height', () => {
      host.style.set('--ard-progress-bar-height: 10px');
      expect(getAnimationDistance()).toBeCloseTo(20, 1);
    });

    it('should use the distance defined by the CSS variable', () => {
      host.style.set('--ard-progress-bar-buffer-animation-distance: 30px');
      expect(getAnimationDistance()).toBeCloseTo(30, 1);
    });
  });
});
