import { Component, provideZoneChangeDetection, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import 'first-last';
import { CompareWithFn } from '../types/item-storage.types';
import { ArdiumSegmentComponent } from './segment.component';
import { ArdiumSegmentModule } from './segment.module';

@Component({
  imports: [ArdiumSegmentModule],
  template: `
    <ard-segment
      [options]="options()"
      [(value)]="value"
      [compareWith]="compareWith()"
      [multiselectable]="multiselectable()"
      [requireValue]="requireValue()"
      [maxLength]="maxLength()"
      [readonly]="readonly()"
      [itemsPerRow]="itemsPerRow()"
      (valueChange)="changes.push($event)"
      (add)="added.push($event)"
      (remove)="removed.push($event)"
      (touch)="touchCount = touchCount + 1"
    />
    <button class="outside"></button>
  `,
})
class HostComponent {
  readonly options = signal<any[]>(['a', 'b', 'c', 'd']);
  readonly value = signal<any>(undefined);
  readonly compareWith = signal<CompareWithFn | undefined>(undefined);
  readonly multiselectable = signal(false);
  readonly requireValue = signal(false);
  readonly maxLength = signal<number | undefined>(undefined);
  readonly readonly = signal(false);
  readonly itemsPerRow = signal(Infinity);

  readonly changes: any[] = [];
  readonly added: any[][] = [];
  readonly removed: any[][] = [];
  touchCount = 0;
}

describe('ArdiumSegmentComponent', () => {
  let fixture: ComponentFixture<HostComponent>;
  let host: HostComponent;
  let warnSpy: jasmine.Spy;

  const segment = (): ArdiumSegmentComponent => fixture.debugElement.query(By.directive(ArdiumSegmentComponent)).componentInstance;
  const container = (): HTMLElement => fixture.nativeElement.querySelector('.ard-segment-container');
  const buttons = (): HTMLButtonElement[] => Array.from(fixture.nativeElement.querySelectorAll('.ard-segment-option'));
  const labelsOf = (selector: string): string[] =>
    Array.from<HTMLElement>(fixture.nativeElement.querySelectorAll(selector)).map(el => el.textContent!.trim());
  const highlighted = () => labelsOf('.ard-option-highlighted');
  const selected = () => labelsOf('.ard-option-selected');

  function render(): void {
    fixture.detectChanges();
    TestBed.tick();
    fixture.detectChanges();
  }
  function focus(): void {
    container().dispatchEvent(new FocusEvent('focus'));
    render();
  }
  function press(code: string, init: KeyboardEventInit = {}): KeyboardEvent {
    const event = new KeyboardEvent('keydown', { code, bubbles: true, cancelable: true, ...init });
    container().dispatchEvent(event);
    render();
    return event;
  }
  function click(index: number): void {
    buttons()[index].click();
    render();
  }

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideZoneChangeDetection()] });
    warnSpy = spyOn(console, 'warn');
    fixture = TestBed.createComponent(HostComponent);
    host = fixture.componentInstance;
  });

  describe('keyboard', () => {
    it('should highlight the first option when focused', () => {
      render();
      focus();
      expect(highlighted()).toEqual(['a']);
    });

    it('should move the highlight with arrows and wrap around', () => {
      render();
      focus();
      press('ArrowRight');
      expect(highlighted()).toEqual(['b']);
      press('ArrowLeft');
      press('ArrowLeft');
      expect(highlighted()).toEqual(['d']);
      press('ArrowRight');
      expect(highlighted()).toEqual(['a']);
    });

    it('should move the highlight with Home and End', () => {
      render();
      focus();
      press('End');
      expect(highlighted()).toEqual(['d']);
      press('Home');
      expect(highlighted()).toEqual(['a']);
    });

    for (const code of ['Enter', 'Space']) {
      it(`should select the highlighted option with ${code}`, () => {
        host.value.set('a');
        render();
        focus();
        press('ArrowRight');
        press(code);
        expect(host.value()).toBe('b');
        expect(selected()).toEqual(['b']);
      });
    }

    it('should not clear the selected option in single-select mode', () => {
      host.value.set('a');
      render();
      focus();
      press('Enter');
      expect(host.value()).toBe('a');
      expect(host.removed).toEqual([]);
    });

    it('should toggle the highlighted option in multi-select mode', () => {
      host.multiselectable.set(true);
      host.value.set([]);
      render();
      focus();
      press('Enter');
      expect(host.value()).toEqual(['a']);
      press('Enter');
      expect(host.value()).toEqual([]);
    });

    it('should skip disabled options', () => {
      host.options.set([{ value: 'a' }, { value: 'b', disabled: true }, { value: 'c' }]);
      render();
      focus();
      press('ArrowRight');
      expect(highlighted()).toEqual(['c']);
    });

    it('should not highlight an option which became disabled', () => {
      host.options.set([{ value: 'a' }, { value: 'b' }]);
      render();
      focus();
      host.options.set([{ value: 'a', disabled: true }, { value: 'b' }]);
      render();
      expect(highlighted()).toEqual([]);
      press('ArrowRight');
      expect(highlighted()).toEqual(['b']);
    });

    it('should work with object values and compareWith', () => {
      host.options.set([
        { value: { id: 1 }, label: 'a' },
        { value: { id: 2 }, label: 'b' },
      ]);
      host.compareWith.set((a: any, b: any) => a.id === b.id);
      host.value.set({ id: 1 });
      render();
      focus();
      press('ArrowRight');
      expect(highlighted()).toEqual(['b']);
      press('Enter');
      expect(host.value()).toEqual({ id: 2 });
    });

    it('should extend and shrink the highlight with Shift in both directions', () => {
      host.multiselectable.set(true);
      host.value.set([]);
      render();
      focus();
      press('End');
      press('ArrowLeft', { shiftKey: true });
      press('ArrowLeft', { shiftKey: true });
      expect(highlighted()).toEqual(['b', 'c', 'd']);
      press('ArrowRight', { shiftKey: true });
      expect(highlighted()).toEqual(['c', 'd']);
      press('Enter');
      expect(host.value()).toEqual(['c', 'd']);
    });

    it('should not extend the highlight with Shift in single-select mode', () => {
      render();
      focus();
      press('ArrowRight', { shiftKey: true });
      expect(highlighted()).toEqual(['b']);
    });

    it('should highlight and select all options with Ctrl+A', () => {
      host.multiselectable.set(true);
      host.value.set([]);
      render();
      focus();
      expect(press('KeyA', { ctrlKey: true }).defaultPrevented).toBeTrue();
      expect(highlighted()).toEqual(['a', 'b', 'c', 'd']);
      press('Enter');
      expect(host.value()).toEqual(['a', 'b', 'c', 'd']);
      expect(host.added).toEqual([['a', 'b', 'c', 'd']]);
    });

    it('should ignore Ctrl+A in single-select mode', () => {
      render();
      focus();
      press('KeyA', { ctrlKey: true });
      expect(highlighted()).toEqual(['a']);
    });

    it('should move only between selected options when the limit is reached', () => {
      host.multiselectable.set(true);
      host.maxLength.set(2);
      host.value.set(['a']);
      render();
      focus();
      press('End');
      press('Enter');
      expect(host.value()).toEqual(['a', 'd']);
      press('ArrowLeft');
      expect(highlighted()).toEqual(['a']);
    });

    it('should continue from the same place when the highlighted option can no longer be highlighted', () => {
      host.multiselectable.set(true);
      host.maxLength.set(2);
      host.value.set([]);
      render();
      focus();
      press('ArrowRight');
      host.value.set(['a', 'c']);
      render();
      press('ArrowRight');
      expect(highlighted()).toEqual(['c']);
      press('Home');
      host.value.set(['b', 'd']);
      render();
      press('ArrowLeft', { shiftKey: true });
      expect(highlighted()).toContain('d');
    });

    it('should do nothing when readonly', () => {
      host.value.set('a');
      host.readonly.set(true);
      render();
      focus();
      press('ArrowRight');
      press('Enter');
      expect(highlighted()).toEqual([]);
      expect(host.value()).toBe('a');
    });
  });

  describe('mouse', () => {
    function hover(index: number, type: 'mouseenter' | 'mouseleave'): void {
      buttons()[index].dispatchEvent(new MouseEvent('mousemove', { bubbles: true }));
      buttons()[index].dispatchEvent(new MouseEvent(type));
      render();
    }

    it('should highlight only the hovered option', () => {
      render();
      hover(1, 'mouseenter');
      expect(highlighted()).toEqual(['b']);
      hover(1, 'mouseleave');
      expect(highlighted()).toEqual([]);
    });

    it('should focus the component instead of the clicked option', () => {
      render();
      const event = new MouseEvent('mousedown', { bubbles: true, cancelable: true });
      buttons()[1].dispatchEvent(event);
      expect(event.defaultPrevented).toBeTrue();
      expect(document.activeElement).toBe(container());
    });
  });

  describe('requireValue', () => {
    beforeEach(() => {
      host.multiselectable.set(true);
      host.requireValue.set(true);
      host.value.set(['a', 'b']);
      render();
    });

    it('should allow removing options until one is left', () => {
      click(0);
      expect(host.value()).toEqual(['b']);
      expect(host.removed).toEqual([['a']]);
      click(1);
      expect(host.value()).toEqual(['b']);
      expect(host.removed).toEqual([['a']]);
      expect(host.changes).toEqual([['b']]);
    });

    it('should keep the first option when removing all of them at once', () => {
      segment().unselectItem(...segment().itemStorage.options());
      expect(host.value()).toEqual(['a']);
      expect(host.removed).toEqual([['b']]);
    });
  });

  describe('options loaded later', () => {
    it('should keep the value until the options are available', () => {
      host.options.set([]);
      host.value.set('b');
      render();
      expect(host.value()).toBe('b');

      host.options.set(['a', 'b']);
      render();
      expect(host.value()).toBe('b');
      expect(selected()).toEqual(['b']);
      expect(warnSpy).not.toHaveBeenCalled();
    });

    it('should keep the values in multi-select mode', () => {
      host.multiselectable.set(true);
      host.options.set([]);
      host.value.set(['a', 'b']);
      render();
      host.options.set(['a', 'b']);
      render();
      expect(host.value()).toEqual(['a', 'b']);
    });

    it('should clear a value missing from the loaded options and warn once', () => {
      host.options.set([]);
      host.value.set('x');
      render();
      host.options.set(['a', 'b']);
      render();
      expect(host.value()).toBeUndefined();
      expect(warnSpy).toHaveBeenCalledTimes(1);
    });
  });

  describe('selecting multiple options at once', () => {
    beforeEach(() => {
      host.multiselectable.set(true);
      host.value.set(['b']);
    });

    it('should select all of them without maxLength', () => {
      render();
      segment().selectItem(...segment().itemStorage.options());
      expect(host.value()).toEqual(['b', 'a', 'c', 'd']);
    });

    it('should respect maxLength', () => {
      host.maxLength.set(3);
      render();
      segment().selectItem(...segment().itemStorage.options());
      expect(host.value()).toEqual(['b', 'a', 'c']);
    });
  });

  describe('touch', () => {
    const wait = () => new Promise(resolve => setTimeout(resolve, 5));

    it('should be emitted once after losing focus', async () => {
      render();
      focus();
      container().dispatchEvent(new FocusEvent('blur'));
      expect(host.touchCount).toBe(0);
      await wait();
      expect(host.touchCount).toBe(1);
    });

    it('should not be emitted when focused back immediately', async () => {
      render();
      focus();
      container().dispatchEvent(new FocusEvent('blur'));
      container().dispatchEvent(new FocusEvent('focus'));
      await wait();
      expect(host.touchCount).toBe(0);
    });
  });

  it('should not warn when itemsPerRow is Infinity', () => {
    render();
    expect(warnSpy).not.toHaveBeenCalled();
  });

  it('should round itemsPerRow to the value given in the warning', () => {
    host.itemsPerRow.set(2.4);
    render();
    expect(fixture.nativeElement.querySelectorAll('.ard-segment-row').length).toBe(2);
    expect(String(warnSpy.calls.first().args[0])).toContain('rounded to "2"');
  });
});
