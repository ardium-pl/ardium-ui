import { Component, provideZoneChangeDetection, signal, Type } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import 'first-last';
import { ArdiumOptionModule } from '../option/option.module';
import { searchFunctions } from '../search-functions';
import { ArdPanelPosition, CompareWithFn } from '../types/item-storage.types';
import { ArdiumSelectComponent } from './select.component';
import { ArdSelectDefaults, provideSelectDefaults } from './select.defaults';
import { ArdiumSelectModule } from './select.module';

@Component({
  imports: [ArdiumSelectModule],
  template: `
    <ard-select
      style="position: fixed; top: 200px; width: 200px"
      [options]="options()"
      [(value)]="value"
      [compareWith]="compareWith()"
      [multiselectable]="multiselectable()"
      [maxLength]="maxLength()"
      [noGroupActions]="noGroupActions()"
      [groupDisabledFrom]="groupDisabledFrom()"
      [dropdownPosition]="dropdownPosition()"
      [searchCaseSensitive]="searchCaseSensitive()"
      [addCustom]="true"
      searchable
      keepOpen
      (add)="added.push($event)"
      (remove)="removed.push($event)"
      (failedToAdd)="failedToAdd.push($event)"
    >
      <ng-template ard-item-limit-reached-tmp let-limit="itemLimit">
        <div class="limit-reached">{{ limit }}</div>
      </ng-template>
    </ard-select>
  `,
})
class HostComponent {
  readonly options = signal<any[]>([]);
  readonly value = signal<any>(undefined);
  readonly compareWith = signal<CompareWithFn | undefined>(undefined);
  readonly multiselectable = signal(false);
  readonly maxLength = signal(Infinity);
  readonly noGroupActions = signal(false);
  readonly groupDisabledFrom = signal('disabled');
  readonly dropdownPosition = signal<ArdPanelPosition>(ArdPanelPosition.Auto);
  readonly searchCaseSensitive = signal(false);

  readonly added: any[][] = [];
  readonly removed: any[][] = [];
  readonly failedToAdd: any[][] = [];
}

@Component({
  imports: [ArdiumSelectModule, ArdiumOptionModule],
  template: `
    <ard-select [(value)]="value">
      @for (option of options(); track option) {
        <ard-option [value]="option">{{ option }}</ard-option>
      }
    </ard-select>
  `,
})
class OptionComponentsHostComponent {
  readonly options = signal<string[]>([]);
  readonly value = signal<any>('B');
}

const compareById: CompareWithFn = (value, optionValue) => value.id === optionValue.id;

describe('ArdiumSelectComponent', () => {
  let warnSpy: jasmine.Spy;
  beforeEach(() => {
    warnSpy = spyOn(console, 'warn');
  });

  function getWarnings(): string[] {
    return warnSpy.calls.allArgs().map(args => String(args[0]).slice(0, 10));
  }

  function create<T>(type: Type<T>, defaults: Partial<ArdSelectDefaults> = {}) {
    TestBed.configureTestingModule({ providers: [provideZoneChangeDetection(), provideSelectDefaults(defaults)] });
    const fixture = TestBed.createComponent(type);
    const select: ArdiumSelectComponent = fixture.debugElement.query(By.directive(ArdiumSelectComponent)).componentInstance;
    return { fixture, host: fixture.componentInstance, select };
  }
  function createHost(state: Record<string, any> = {}, defaults?: Partial<ArdSelectDefaults>) {
    const created = create(HostComponent, defaults);
    for (const [key, value] of Object.entries(state)) {
      (created.host as any)[key].set(value);
    }
    created.fixture.detectChanges();
    return created;
  }
  function query<T extends HTMLElement>(selector: string): T[] {
    return Array.from(document.querySelectorAll<T>(selector));
  }
  function open(fixture: ComponentFixture<unknown>, select: ArdiumSelectComponent): void {
    select.open();
    fixture.detectChanges();
  }
  function click(fixture: ComponentFixture<unknown>, element: HTMLElement): void {
    element.click();
    fixture.detectChanges();
  }

  describe('values not available in options', () => {
    it('should keep a value set before the options are available', () => {
      const { fixture, host, select } = createHost({ value: 'B' });
      expect(host.value()).toBe('B');
      expect(getWarnings()).toEqual([]);

      host.options.set(['A', 'B']);
      fixture.detectChanges();

      expect(host.value()).toBe('B');
      expect(select.itemStorage.selectedItems().map(item => item.label)).toEqual(['B']);
      expect(host.removed).toEqual([]);
      expect(getWarnings()).toEqual([]);
    });
    it('should keep multiple values set before the options are available', () => {
      const { fixture, host } = createHost({ value: ['B', 'A'], multiselectable: true });
      host.options.set(['A', 'B', 'C']);
      fixture.detectChanges();

      expect(host.value()).toEqual(['B', 'A']);
    });
    it('should keep a value set before <ard-option> elements are available', () => {
      const { fixture, host } = create(OptionComponentsHostComponent);
      fixture.detectChanges();
      expect(host.value()).toBe('B');

      host.options.set(['A', 'B']);
      fixture.detectChanges();
      expect(host.value()).toBe('B');
    });
    it('should allow adding more <ard-option> elements together with a new value', () => {
      const { fixture, host, select } = create(OptionComponentsHostComponent);
      host.options.set(['A', 'B']);
      fixture.detectChanges();

      host.options.set(['A', 'B', 'C']);
      host.value.set('C');
      fixture.detectChanges();
      expect(host.value()).toBe('C');
      expect(select.itemStorage.selectedItems().length).toBe(1);

      host.options.set(['A', 'B']);
      fixture.detectChanges();
      expect(host.value()).toBeUndefined();
    });
    it('should keep the value while the options are being reloaded', () => {
      const { fixture, host } = createHost({ options: ['A', 'B'], value: 'B' });
      host.options.set([]);
      fixture.detectChanges();
      expect(host.value()).toBe('B');

      host.options.set(['B', 'C']);
      fixture.detectChanges();
      expect(host.value()).toBe('B');
    });
    it('should unselect a value missing from the loaded options', () => {
      const { fixture, host } = createHost({ value: 'X' });
      host.options.set(['A', 'B']);
      fixture.detectChanges();

      expect(host.value()).toBeUndefined();
      expect(host.removed).toEqual([['X']]);
      expect(getWarnings()).toContain('ARD-WA0003');
    });
    it('should unselect only the values that are no longer available', () => {
      const { fixture, host } = createHost({ options: ['A', 'B', 'C'], value: ['A', 'B', 'C'], multiselectable: true });
      host.options.set(['A']);
      fixture.detectChanges();

      expect(host.value()).toEqual(['A']);
      expect(host.removed).toEqual([['B', 'C']]);
    });
    it('should keep custom options after the options change', async () => {
      const { fixture, host, select } = createHost({ options: ['A'] });
      await select.addCustomOption('new');
      fixture.detectChanges();
      host.options.set(['B']);
      fixture.detectChanges();

      expect(host.value()).toBe('new');
    });
  });

  describe('compareWith', () => {
    const options = [1, 2, 3].map(id => ({ value: { id }, label: `Item ${id}` }));

    it('should keep a value equal to an option, but being a different object', () => {
      const value = { id: 2 };
      const { host, select } = createHost({ options, value, compareWith: compareById });

      expect(host.value()).toBe(value);
      expect(select.itemStorage.selectedItems().map(item => item.label)).toEqual(['Item 2']);
      expect(getWarnings()).toEqual([]);
    });
    it('should unselect a value not equal to any option', () => {
      const { host } = createHost({ options, value: { id: 4 }, compareWith: compareById });
      expect(host.value()).toBeUndefined();
    });
    it('should unselect a different object when clicking the option', () => {
      const { fixture, host, select } = createHost({
        options,
        value: [{ id: 1 }, { id: 2 }],
        compareWith: compareById,
        multiselectable: true,
      });
      open(fixture, select);
      click(fixture, query('.ard-option')[0]);

      expect(host.value()).toEqual([{ id: 2 }]);
    });
    it('should unselect different objects if [compareWith] is not used', () => {
      const { host } = createHost({ options, value: { id: 2 } });
      expect(host.value()).toBeUndefined();
    });
  });

  describe('groups', () => {
    const options = [
      { value: 'a1', label: 'a1', group: 'A', disabled: true },
      { value: 'a2', label: 'a2', group: 'A' },
      { value: 'a3', label: 'a3', group: 'A' },
      { value: 'b1', label: 'b1', group: 'B', locked: true },
      { value: 'b2', label: 'b2', group: 'B', locked: true },
      { value: 'c1', label: 'c1', group: 'C', locked: true },
      { value: 'c2', label: 'c2', group: 'C', locked: false },
    ];

    it('should not select disabled options when clicking a group', () => {
      const { fixture, host, select } = createHost({ options, value: [], multiselectable: true });
      open(fixture, select);

      click(fixture, query('.ard-optgroup-label')[0]);
      expect(host.value()).toEqual(['a2', 'a3']);

      click(fixture, query('.ard-optgroup-label')[0]);
      expect(host.value()).toEqual([]);
    });
    it('should not unselect disabled options when clicking a group', () => {
      const { fixture, host, select } = createHost({ options, value: ['a1', 'a2', 'a3'], multiselectable: true });
      open(fixture, select);
      click(fixture, query('.ard-optgroup-label')[0]);

      expect(host.value()).toEqual(['a1']);
    });
    it('should disable only the groups in which all options have the [groupDisabledFrom] property', () => {
      const { fixture, host, select } = createHost({
        options,
        value: [],
        multiselectable: true,
        groupDisabledFrom: 'locked',
      });
      open(fixture, select);

      expect(query('.ard-optgroup').map(el => el.classList.contains('ard-group-disabled'))).toEqual([false, true, false]);
      expect(query('.ard-option-disabled').map(el => el.innerText.trim())).toEqual(['a1', 'b1', 'b2']);

      click(fixture, query('.ard-optgroup-label')[1]);
      expect(host.value()).toEqual([]);
    });
    it('should keep a group disabled after some of its options are filtered out', () => {
      const { fixture, select } = createHost({ options, multiselectable: true, groupDisabledFrom: 'locked' });
      select.filter('1', true);
      fixture.detectChanges();

      // only "c1" matches, but the group also contains an unlocked option
      expect(select.itemStorage.groups().map(group => group.disabled)).toEqual([false, true, false]);
    });
    it('should not disable a group because of a single disabled option', () => {
      const { select } = createHost({ options });
      expect(select.itemStorage.groups().map(group => group.disabled)).toEqual([false, false, false]);
    });
  });

  describe('selection events and limits', () => {
    const options = ['A', 'B', 'C'].map(value => ({ value, label: value, group: 'Group' }));

    it('should emit (failedToAdd) if only some of the options can be added', () => {
      const { fixture, host, select } = createHost({ options, value: ['B'], multiselectable: true, maxLength: 2 });
      open(fixture, select);
      click(fixture, query('.ard-optgroup-label')[0]);

      expect(host.value()).toEqual(['B', 'A']);
      expect(host.added).toEqual([['A']]);
      expect(host.failedToAdd).toEqual([['C']]);
    });
    it('should emit (failedToAdd) only with unselected options if the limit is already reached', () => {
      const { host, select } = createHost({ options, value: ['A'], multiselectable: true, maxLength: 1 });
      select.selectItem(...select.itemStorage.options());

      expect(host.value()).toEqual(['A']);
      expect(host.failedToAdd).toEqual([['B', 'C']]);
    });
    it('should not emit any events when selecting an already selected option', () => {
      const { fixture, host, select } = createHost({ options, value: 'A' });
      open(fixture, select);
      click(fixture, query('.ard-option')[0]);

      expect(host.value()).toBe('A');
      expect([host.added, host.removed, host.failedToAdd]).toEqual([[], [], []]);
    });
    it('should replace the value in single select mode', () => {
      const { fixture, host, select } = createHost({ options, value: 'A' });
      open(fixture, select);
      click(fixture, query('.ard-option')[1]);

      expect(host.value()).toBe('B');
      expect([host.added, host.removed, host.failedToAdd]).toEqual([[['B']], [['A']], []]);
    });
    it('should display the limit reached template only after reaching the limit', () => {
      const { fixture, host, select } = createHost({ options, value: ['A'], multiselectable: true, maxLength: 2 });
      open(fixture, select);
      expect(query('.limit-reached').length).toBe(0);

      host.value.set(['A', 'B']);
      fixture.detectChanges();
      expect(query('.limit-reached').map(el => el.innerText)).toEqual(['2']);
    });
  });

  describe('sortMultipleValues', () => {
    const state = { options: ['A', 'B', 'C'], value: ['C'], multiselectable: true };

    it('should keep the order of selection by default', () => {
      const { host, select } = createHost(state);
      select.selectItem(select.itemStorage.options()[0]);
      expect(host.value()).toEqual(['C', 'A']);
    });
    it('should sort the values in the order of options if enabled', () => {
      const { host, select } = createHost(state, { sortMultipleValues: true });
      select.selectItem(select.itemStorage.options()[0]);
      expect(host.value()).toEqual(['A', 'C']);
    });
  });

  describe('dropdownPosition', () => {
    function getPosition(dropdownPosition: ArdPanelPosition): 'above' | 'below' {
      const { fixture, select } = createHost({ options: ['A', 'B'], dropdownPosition });
      open(fixture, select);
      const selectRect = fixture.nativeElement.querySelector('ard-select').getBoundingClientRect();
      const panelRect = query('.cdk-overlay-pane')[0].getBoundingClientRect();
      return panelRect.top < selectRect.top ? 'above' : 'below';
    }

    it('should open below by default', () => expect(getPosition(ArdPanelPosition.Auto)).toBe('below'));
    it('should open above', () => expect(getPosition(ArdPanelPosition.Top)).toBe('above'));
    it('should open below', () => expect(getPosition(ArdPanelPosition.Bottom)).toBe('below'));
  });

  describe('searchCaseSensitive', () => {
    function search(term: string, searchCaseSensitive: boolean): string[] {
      const { fixture, select } = createHost({ options: ['Warsaw', 'warsaw', 'Berlin'], searchCaseSensitive });
      select.filter(term, true);
      fixture.detectChanges();
      return select.itemStorage.filteredItems().map(item => item.label);
    }

    it('should ignore the case by default', () => expect(search('WAR', false)).toEqual(['Warsaw', 'warsaw']));
    it('should match the case of uppercase letters', () => expect(search('War', true)).toEqual(['Warsaw']));
    it('should match the case of lowercase letters', () => expect(search('war', true)).toEqual(['warsaw']));

    it('should be supported by all built-in search functions', () => {
      const item: any = { label: 'Label', value: 'Value', group: 'Group' };
      const terms: Record<keyof typeof searchFunctions, string> = {
        byLabel: 'Label',
        byValue: 'Value',
        byGroup: 'Group',
        byLabelAndGroup: 'Group',
        byLabelAndValue: 'Value',
        byLabelAndGroupAndValue: 'Group',
      };
      for (const [name, term] of Object.entries(terms)) {
        const fn = searchFunctions[name as keyof typeof searchFunctions];
        expect(fn(term, item, true)).withContext(name).toEqual([true, true]);
        expect(fn(term.toLowerCase(), item, true)).withContext(name).toEqual([false, false]);
        expect(fn(term.toLowerCase(), item)).withContext(name).toEqual([true, true]);
      }
    });
  });
});
