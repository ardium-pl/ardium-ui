import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import 'first-last';
import { ArdiumCheckboxListModule } from './checkbox-list.module';

@Component({
  imports: [ArdiumCheckboxListModule],
  template: `
    <ard-checkbox-list
      [options]="options()"
      [(value)]="value"
      [maxLength]="maxLength()"
      [readonly]="readonly()"
      [disabled]="disabled()"
    />
  `,
})
class HostComponent {
  readonly options = signal<any[]>([
    { value: 'a', label: 'A' },
    { value: 'b', label: 'B' },
    { value: 'c', label: 'C', disabled: true },
  ]);
  readonly value = signal<any[]>([]);
  readonly maxLength = signal<any>(undefined);
  readonly readonly = signal(false);
  readonly disabled = signal(false);
}

describe('ArdiumCheckboxListComponent', () => {
  let fixture: ComponentFixture<HostComponent>;
  let host: HostComponent;

  const all = (selector: string): HTMLElement[] => Array.from(fixture.nativeElement.querySelectorAll(selector));
  const items = () => all('.ard-checkbox-list__item');
  const highlighted = () => items().map(item => item.classList.contains('ard-item-highlighted'));
  const checked = () => all('button.ard-checkbox').map(checkbox => checkbox.getAttribute('aria-checked') === 'true');

  function click(selector: string, index: number): void {
    all(selector)[index].click();
    fixture.detectChanges();
  }

  beforeEach(() => {
    fixture = TestBed.createComponent(HostComponent);
    host = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should highlight only the hovered item', () => {
    items()[1].dispatchEvent(new MouseEvent('mouseover', { bubbles: true }));
    fixture.detectChanges();
    expect(highlighted()).toEqual([false, true, false]);

    items()[1].dispatchEvent(new MouseEvent('mouseleave'));
    fixture.detectChanges();
    expect(highlighted()).toEqual([false, false, false]);
  });

  const targets = {
    row: '.ard-checkbox-list__item',
    checkbox: 'button.ard-checkbox',
    label: '.ard-checkbox-list__item label',
  };
  for (const [name, selector] of Object.entries(targets)) {
    describe(`clicking the ${name}`, () => {
      it('should select and unselect the item', () => {
        click(selector, 0);
        expect(host.value()).toEqual(['a']);
        expect(checked()).toEqual([true, false, false]);

        click(selector, 1);
        expect(host.value()).toEqual(['a', 'b']);
        expect(checked()).toEqual([true, true, false]);

        click(selector, 0);
        expect(host.value()).toEqual(['b']);
        expect(checked()).toEqual([false, true, false]);
      });

      it('should not select a disabled item', () => {
        click(selector, 2);
        expect(host.value()).toEqual([]);
        expect(checked()).toEqual([false, false, false]);
      });

      it('should not select more items than maxLength', () => {
        host.maxLength.set(1);
        host.value.set(['a']);
        fixture.detectChanges();
        click(selector, 1);
        expect(host.value()).toEqual(['a']);
        expect(checked()).toEqual([true, false, false]);

        click(selector, 0);
        click(selector, 1);
        expect(host.value()).toEqual(['b']);
        expect(checked()).toEqual([false, true, false]);
      });

      for (const state of ['readonly', 'disabled'] as const) {
        it(`should do nothing when ${state}`, () => {
          host[state].set(true);
          fixture.detectChanges();
          click(selector, 0);
          expect(host.value()).toEqual([]);
          expect(checked()).toEqual([false, false, false]);
        });
      }
    });
  }

  it('should update the checkboxes when the value is changed from the outside', () => {
    click(targets.checkbox, 0);
    host.value.set(['b']);
    fixture.detectChanges();
    expect(checked()).toEqual([false, true, false]);
  });
});
