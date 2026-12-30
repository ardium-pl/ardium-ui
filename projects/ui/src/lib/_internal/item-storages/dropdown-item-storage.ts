import { afterRenderEffect, computed, Signal, signal, untracked, WritableSignal } from '@angular/core';
import { arraySignal } from '@ardium-pl/devkit';
import { isEqual } from 'lodash';
import { resolvePath } from 'resolve-object-path';
import { firstValueFrom, isObservable, Observable } from 'rxjs';
import { evaluate, isArray, isDefined, isObject, isPrimitive, isPromise } from 'simple-bool';
import { AddCustomFn } from '../../select/select.types';
import {
  ArdItemGroupMap,
  ArdOption,
  ArdOptionGroup,
  CompareWithFn,
  ForcedStructureOption,
  GroupByFn,
  SearchFn,
} from '../../types/item-storage.types';
import { Nullable } from '../../types/utility.types';

export interface ItemStorageHost {
  readonly value: WritableSignal<any[] | any>;
  readonly optionsFromInput: Signal<any[]>;
  readonly optionsFromComponents: Signal<ForcedStructureOption[]>;
  readonly valueFrom: Signal<string>;
  readonly labelFrom: Signal<string>;
  readonly disabledFrom: Signal<string>;
  readonly invertDisabled: Signal<boolean>;
  readonly groupLabelFrom: Signal<string | GroupByFn>;
  readonly groupDisabledFrom: Signal<string>;
  readonly hideSelected: Signal<boolean>;
  readonly searchCaseSensitive: Signal<boolean>;
  readonly searchTerm: WritableSignal<string>;
  readonly searchFn: Signal<SearchFn>;
  readonly compareWith: Signal<Nullable<CompareWithFn>>;
  readonly multiselectable: Signal<boolean>;
  readonly maxLength: Signal<Nullable<number>>;
  readonly sortMultipleValues: Signal<boolean>;
  readonly addCustom: Signal<boolean | AddCustomFn<any> | AddCustomFn<Promise<any>>>;
  readonly _componentId: string;
}

export class ItemStorage {
  constructor(private readonly _ardParentComp: ItemStorageHost) {
    // has to run after rendering, because inputs of new <ard-option> elements are not available earlier
    afterRenderEffect(() => {
      this._printValueValidityWarnings(this._valueAsArray());
    });
  }

  //! options
  private readonly _mappedOptionsFromInput = computed<ArdOption[]>(
    () => {
      const optionsFromInput = this._ardParentComp.optionsFromInput();
      return optionsFromInput.map(item => this._mapInputOptionsToArdOption(item));
    },
    { equal: arrayEqualityFn }
  );
  private readonly _mappedOptionsFromComponents = computed<ArdOption[]>(
    () => {
      const optionsFromComponents = this._ardParentComp.optionsFromComponents();
      return this._mapForcedStructureOptionsToArdOptions(optionsFromComponents);
    },
    { equal: arrayEqualityFn }
  );
  private readonly _customOptions = arraySignal<ArdOption>([]);
  private readonly _unpopulatedOptions = computed<ArdOption[]>(
    () => {
      const optionsFromInput = this._mappedOptionsFromInput();
      const optionsFromComponents = this._mappedOptionsFromComponents();
      return [...(optionsFromInput.length > 0 ? optionsFromInput : optionsFromComponents), ...this._customOptions()];
    },
    {
      equal: arrayEqualityFn,
    }
  );

  private _mapForcedStructureOptionsToArdOptions(forcedStructureOptions: ForcedStructureOption[]): ArdOption[] {
    return forcedStructureOptions.map((item, index) => {
      return {
        itemData: item,
        index: -1, // set later when merging with other options
        value: item.value,
        label: item.label,
        disabled: item.disabled,
        selected: false,
        highlighted: false,
        group: undefined,
      };
    });
  }
  private _mapInputOptionsToArdOption(rawItemData: any): ArdOption {
    if (isPrimitive(rawItemData)) {
      return {
        itemData: { value: rawItemData },
        index: -1, // set later when merging with other options
        value: rawItemData,
        label: rawItemData?.toString?.() ?? String(rawItemData),
        disabled: false,
        selected: false,
        highlighted: false,
        group: undefined,
      };
    }
    //get value
    const valuePath = this._ardParentComp.valueFrom() ?? this._ardParentComp.labelFrom();
    const value = resolvePath(rawItemData, valuePath);

    //get label
    const labelPath = this._ardParentComp.labelFrom() ?? this._ardParentComp.valueFrom();
    const label = resolvePath(rawItemData, labelPath) ?? value;

    //get disabled
    const disabledPath = this._ardParentComp.disabledFrom();
    let disabled = evaluate(resolvePath(rawItemData, disabledPath));
    if (this._ardParentComp.invertDisabled()) {
      disabled = !disabled;
    }

    //get groups
    let group: any = undefined;
    const groupBy = this._ardParentComp.groupLabelFrom();
    if (groupBy) {
      if (rawItemData.$ardgroup) {
        group = rawItemData.$ardgroup;
      } else {
        if (typeof groupBy === 'string') {
          group = resolvePath(rawItemData, groupBy);
        } else {
          group = groupBy(rawItemData);
        }
      }
    }

    return {
      itemData: rawItemData,
      index: -1, // set later when merging with other options
      value: value,
      label: label?.toString?.() ?? String(label),
      disabled: disabled,
      group: group,
      selected: false,
      highlighted: false,
    };
  }
  /**
   * Groups in which every option has a truthy value under the `groupDisabledFrom` path.
   */
  private readonly _disabledGroups = computed<Set<any>>(() => {
    const path = this._ardParentComp.groupDisabledFrom();
    const disabledGroups = new Set<any>();
    const enabledGroups = new Set<any>();
    if (!path) return disabledGroups;

    for (const item of this._unpopulatedOptions()) {
      if (!isDefined(item.group) || enabledGroups.has(item.group)) continue;

      if (evaluate(resolvePath(item.itemData, path))) {
        disabledGroups.add(item.group);
      } else {
        enabledGroups.add(item.group);
        disabledGroups.delete(item.group);
      }
    }
    return disabledGroups;
  });
  /**
   * Gets all items.
   */
  readonly options = computed<ArdOption[]>(() =>
    this._unpopulatedOptions().map((item, index) => ({
      ...item,
      index,
      disabled: item.disabled || this._disabledGroups().has(item.group),
      selected: this._valueAsArray().some(v => this._itemHasValueOf(item, v)),
      highlighted: this._highlightedOptions().some(v => this._itemHasValueOf(item, v.value)),
    }))
  );
  private readonly _unpopulatedOptionValues = computed<Set<any>>(
    () => new Set(this._unpopulatedOptions().map(item => item.value))
  );
  /**
   * Whether there are any options other than the ones added by the user. If not, the options are most likely not loaded yet.
   */
  private readonly _areOptionsProvided = computed<boolean>(
    () => this._mappedOptionsFromInput().length > 0 || this._mappedOptionsFromComponents().length > 0
  );

  private _itemHasValueOf(option: ArdOption, valueToCompare: any): boolean {
    let findBy: (item: ArdOption) => boolean;
    const cmpFn = this._ardParentComp.compareWith();
    if (isDefined(cmpFn)) {
      findBy = item => cmpFn(valueToCompare, item.value);
    } else {
      findBy = item => item.value === valueToCompare;
    }
    return findBy(option);
  }
  private _valueExistsInOptions(value: any): boolean {
    if (this._unpopulatedOptionValues().has(value)) return true;
    // values equal according to [compareWith] do not have to be the same reference
    return (
      isDefined(this._ardParentComp.compareWith()) && this._unpopulatedOptions().some(item => this._itemHasValueOf(item, value))
    );
  }

  //! value
  private readonly _valueAsArray = computed<any[]>(() => {
    const value = this._ardParentComp.value();
    if (!isDefined(value)) return [];
    return isArray(value) ? value : [value];
  });

  private _setValue(newValue: any[]): void {
    if (this._ardParentComp.multiselectable()) {
      this._ardParentComp.value.set(newValue);
    } else {
      this._ardParentComp.value.set(newValue[0]);
    }
  }
  private _addItemsToValue(items: any[]): void {
    if (!this._ardParentComp.multiselectable()) {
      this._setValue(items);
      return;
    }
    const newValue = [...this._valueAsArray(), ...items];
    this._setValue(this._ardParentComp.sortMultipleValues() ? this._sortByOptionOrder(newValue) : newValue);
  }
  private _sortByOptionOrder(values: any[]): any[] {
    const options = this.options();
    const getOrder = (value: any) => {
      const index = options.findIndex(item => this._itemHasValueOf(item, value));
      return index === -1 ? options.length : index;
    };
    return values
      .map(value => ({ value, order: getOrder(value) }))
      .sort((a, b) => a.order - b.order)
      .map(({ value }) => value);
  }

  private _itemsToValue(items: ArdOption[]): any[] {
    return items.map(item => item.value);
  }

  private readonly _highlightedOptions = arraySignal<ArdOption>([]);

  /**
   * Gets all currently selected items.
   */
  readonly selectedItems = computed<ArdOption[]>(
    () =>
      this.options()
        .filter(item => item.selected)
        .slice(0, this._ardParentComp.multiselectable() ? undefined : 1),
    {
      equal: (a, b) => arrayEqualityFn(a, b, (a, b) => this._itemHasValueOf(a, b.value)),
    }
  );
  /**
   * Gets all currently highlighted items.
   */
  readonly highlightedItems = computed<ArdOption[]>(() => this.options().filter(item => item.highlighted), {
    equal: (a, b) => arrayEqualityFn(a, b, (a, b) => this._itemHasValueOf(a, b.value)),
  });
  private readonly _lastHighlightedOption = signal<Nullable<ArdOption>>(undefined);
  private readonly _recentlyHighlightedOption = signal<Nullable<ArdOption>>(undefined);
  readonly recentlyHighlightedOption = this._recentlyHighlightedOption.asReadonly();

  readonly isNoItemsToSelect = computed(() => this.options().length === this.selectedItems().length);
  readonly isAnyItemSelected = computed(() => this.selectedItems().length > 0);
  readonly isAnyItemHighlighted = computed(() => this.highlightedItems().length > 0);

  readonly itemsLeftUntilLimit = computed(() =>
    this._ardParentComp.multiselectable() && isDefined(this._ardParentComp.maxLength())
      ? this._ardParentComp.maxLength()! - this.selectedItems().length
      : 1
  );
  readonly isItemLimitReached = computed(() => this.itemsLeftUntilLimit() <= 0);
  private readonly _highlightableItems = computed(() =>
    this.filteredItems().filter(
      item =>
        !item.disabled && (this._ardParentComp.hideSelected() ? !item.selected : this.isItemLimitReached() ? item.selected : true)
    )
  );

  private _printValueValidityWarnings(value: any[]): boolean {
    return value.every(v => {
      if (!isDefined(this._ardParentComp.compareWith) && isObject(v)) {
        console.warn(
          `ARD-WA${this._ardParentComp._componentId}0: [valueFrom] can only point to a property of a primitive type. Define [compareWith] if using objects as a value is needed.`
        );
        return;
      }
      if (this._areOptionsProvided() && !this._valueExistsInOptions(v)) {
        console.warn(`ARD-WA${this._ardParentComp._componentId}1: The value "${v}" does not match any of the available options.`);
        return;
      }
    });
  }

  //! filter
  readonly searchTerm = computed(() => {
    const term = this._ardParentComp.searchTerm().trim();
    return this._ardParentComp.searchCaseSensitive() ? term : term.toLowerCase();
  });
  private readonly _searchResults = computed(() => {
    const searchTerm = this.searchTerm();
    if (!searchTerm) return null;

    const searchFn = this._ardParentComp.searchFn();
    const isCaseSensitive = this._ardParentComp.searchCaseSensitive();

    const results = this.options().map(item => {
      const searchResult = searchFn(searchTerm, item, isCaseSensitive);
      return {
        item,
        matches: searchResult[0],
        isExactMatch: searchResult[1],
      };
    });
    return {
      results,
      isExactMatchFound: results.some(result => result.isExactMatch),
    };
  });
  readonly filteredItems = computed<ArdOption[]>(
    () =>
      this._searchResults()
        ?.results.filter(result => result.matches)
        .map(result => result.item) ?? this.options()
  );
  readonly isNoItemsFound = computed(() => this.filteredItems().length === 0);
  readonly isAnyItemExactMatch = computed(() => this._searchResults()?.isExactMatchFound ?? false);

  //! groups
  private readonly _groups = computed<ArdItemGroupMap>(() => {
    const groupMap: ArdItemGroupMap = this._createEmptyGroupMap();
    for (const item of this.filteredItems()) {
      if (this._ardParentComp.hideSelected() && item.selected) continue;

      let group = groupMap.get(item.group);
      if (!group) {
        group = {
          label: item.group?.toString?.() ?? String(item.group),
          children: [],
          disabled: this._disabledGroups().has(item.group),
        };
        groupMap.set(item.group, group);
      }
      group.children.push(item);
    }
    return groupMap;
  });
  private _createEmptyGroupMap(): ArdItemGroupMap {
    return new Map([
      [
        undefined,
        {
          label: '',
          children: [],
          disabled: false,
          selected: false,
          highlighted: false,
        },
      ],
    ]) as ArdItemGroupMap;
  }

  readonly groups = computed(() =>
    Array.from(this._groups().entries())
      .map(([, group]) => group)
      .filter(group => group.children.length)
  );

  //! custom options
  async addCustomOption(
    rawValue: string,
    fn: AddCustomFn<any> | AddCustomFn<Promise<any>> | AddCustomFn<Observable<any>>
  ): Promise<ArdOption | null> {
    let itemData = fn(rawValue);

    if (isObservable(itemData)) {
      itemData = await firstValueFrom(itemData);
    } else if (isPromise(itemData)) {
      try {
        itemData = await itemData;
      } catch (error) {
        console.error(
          `ARD-NF${this._ardParentComp._componentId}2: Failed to add a custom option. The promise was rejected with the following error:`,
          error
        );
        return null;
      }
    }

    const newOptionObj = this._mapInputOptionsToArdOption(itemData);
    this._customOptions.push(newOptionObj);

    return newOptionObj;
  }

  //! selection
  clearAllSelected(): any[] {
    const removedItemValues = this._ardParentComp.value();
    this._setValue([]);
    return removedItemValues;
  }
  clearLastSelected(): ArdOption {
    const item = this.selectedItems().last();
    if (!item) return item;
    this.unselectItem(item);
    return item;
  }

  selectItem(...items: ArdOption[]): [any[], any[], any[]] {
    const itemsToSelect = items.filter(item => !item.selected);
    const itemsLeftUntilLimit = Math.max(this.itemsLeftUntilLimit(), 0);

    const itemsSelected = this._itemsToValue(itemsToSelect.slice(0, itemsLeftUntilLimit));
    const itemsFailedToSelect = this._itemsToValue(itemsToSelect.slice(itemsLeftUntilLimit));

    if (itemsSelected.length === 0) {
      return [[], [], itemsFailedToSelect];
    }

    const itemsUnselected = this._ardParentComp.multiselectable() ? [] : this._valueAsArray();
    this._addItemsToValue(itemsSelected);

    return [itemsSelected, itemsUnselected, itemsFailedToSelect];
  }
  unselectItem(...items: ArdOption[]): any[] {
    this._setValue(this._valueAsArray().filter(value => !items.some(item => this._itemHasValueOf(item, value))));

    if (!this._lastHighlightedOption()) {
      this._lastHighlightedOption.set(items.last());
    }

    return this._itemsToValue(items);
  }
  toggleItem(item: ArdOption): void {
    if (item.selected) {
      this.unselectItem(item);
      return;
    }
    this.selectItem(item);
  }
  unselectItemsNotInOptions(): any[] {
    // run again only when the options change
    this._unpopulatedOptions();
    // an empty list usually means that the options are still being loaded, so the value needs to be kept
    if (!this._areOptionsProvided()) return [];

    return untracked(() => {
      const value = this._valueAsArray();
      const valuesToUnselect = value.filter(item => !this._valueExistsInOptions(item));
      if (valuesToUnselect.length === 0) return [];

      console.warn(
        `ARD-WA${this._ardParentComp._componentId}3: Available options have changed and the following selected values are no longer available and have been unselected: ${valuesToUnselect.join(', ')}`
      );
      const itemsToRemove = new Set(valuesToUnselect);
      this._setValue(value.filter(item => !itemsToRemove.has(item)));

      return valuesToUnselect;
    });
  }

  //! highlighting
  clearAllHighlights(): void {
    this._highlightedOptions.set([]);
    this._lastHighlightedOption.set(undefined);
  }
  highlightGroup(group: ArdOptionGroup): ArdOption {
    const childrenIndexes = new Set(group.children.map(item => item.index));

    const itemsToHighlight = this._highlightableItems().filter(item => childrenIndexes.has(item.index));
    this._highlightedOptions.push(...itemsToHighlight);
    this._lastHighlightedOption.set(itemsToHighlight.last());

    return itemsToHighlight[0];
  }
  highlightSingleItem(item: ArdOption): ArdOption | null {
    if (!item || item.disabled) return null;
    this._highlightedOptions.set([item]);
    this._lastHighlightedOption.set(item);
    return item;
  }
  highlightItem(...items: ArdOption[]): ArdOption {
    this._highlightedOptions.push(...items.filter(item => !item.disabled));
    this._lastHighlightedOption.set(items.last());
    return items.last();
  }
  unhighlightItem(...items: ArdOption[]): void {
    this._highlightedOptions.filter(item => !items.some(i => i.index === item.index));
    this._lastHighlightedOption.set(this._highlightedOptions().last());
  }
  highlightFirstItem(): ArdOption | null {
    const itemToHighlight = this._highlightableItems().first();

    this._highlightedOptions.set(itemToHighlight ? [itemToHighlight] : []);
    this._lastHighlightedOption.set(itemToHighlight);
    return itemToHighlight;
  }
  highlightLastItem(): ArdOption | null {
    const itemToHighlight = this._highlightableItems().last();

    this._highlightedOptions.set(itemToHighlight ? [itemToHighlight] : []);
    this._lastHighlightedOption.set(itemToHighlight);
    return itemToHighlight;
  }
  highlightAllItems(): void {
    this._highlightedOptions.set(this._highlightableItems());
    this._lastHighlightedOption.set(this._highlightedOptions().last());
  }
  setRecentlyHighlighted(itemToSet: ArdOption): void {
    this._recentlyHighlightedOption.set(itemToSet);
  }
  highlightNextItem(offset: number, hasShift?: boolean): ArdOption | null {
    if (!this.isAnyItemHighlighted()) {
      return this.highlightFirstItem();
    }
    const currentItem = this._lastHighlightedOption() ?? this._highlightableItems().first();
    const highlightableItems = this._highlightableItems();
    const currentIndexInFiltered = highlightableItems.findIndex(item => item.index === currentItem.index);

    let nextItemIndex = currentIndexInFiltered + offset;
    if (nextItemIndex >= highlightableItems.length) {
      nextItemIndex -= highlightableItems.length;
    }
    if (nextItemIndex < 0) {
      nextItemIndex += highlightableItems.length;
    }
    const itemToHighlight = highlightableItems[nextItemIndex];

    if (hasShift && this._ardParentComp.multiselectable()) {
      if (itemToHighlight.highlighted) {
        this.unhighlightItem(currentItem);
      }
      return this.highlightItem(itemToHighlight);
    }
    return this.highlightSingleItem(itemToHighlight);
  }
}

function arrayEqualityFn<T>(a: T[], b: T[], equality: (a: T, b: T) => boolean = isEqual): boolean {
  return a === b || (a.length === 0 && b.length === 0) || (a.length === b.length && a.every((v, i) => equality(v, b[i])));
}
