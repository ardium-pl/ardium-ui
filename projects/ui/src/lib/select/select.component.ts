import { ConnectedPosition, Overlay, OverlayConfig, OverlayRef, ScrollStrategyOptions } from '@angular/cdk/overlay';
import { TemplatePortal } from '@angular/cdk/portal';
import { isPlatformBrowser } from '@angular/common';
import {
  AfterViewInit,
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  ElementRef,
  HostBinding,
  HostListener,
  Inject,
  OnChanges,
  OnDestroy,
  OnInit,
  PLATFORM_ID,
  SimpleChanges,
  TemplateRef,
  ViewContainerRef,
  ViewEncapsulation,
  afterRenderEffect,
  computed,
  contentChild,
  contentChildren,
  inject,
  input,
  model,
  output,
  signal,
  viewChild,
} from '@angular/core';

import { ValidationErrors } from '@angular/forms';
import { BooleanLike, NumberLike, coerceBooleanProperty, coerceNumberProperty } from '@ardium-pl/devkit';
import { Observable, Subject } from 'rxjs';
import { isFunction } from 'simple-bool';
import { _FormFieldComponentBase } from '../_internal/form-field-component';
import { ItemStorage, ItemStorageHost } from '../_internal/item-storages/dropdown-item-storage';
import { contextToInputs } from '../_internal/utils/context-to-inputs';
import { ArdFormValueControl } from '../_internal/utils/signal-forms';
import { getMaxLengthErrors } from '../_internal/validation/validation-errors';
import { ArdiumDropdownPanelComponent } from '../dropdown-panel/dropdown-panel.component';
import { DropdownPanelAppearance, DropdownPanelVariant } from '../dropdown-panel/dropdown-panel.types';
import { ARD_FORM_FIELD_CONTROL } from '../form-field/form-field-child.token';
import { ArdiumOptionComponent } from '../option/option.component';
import {
  ArdOption,
  ArdOptionGroup,
  ArdPanelPosition,
  CompareWithFn,
  ForcedStructureOption,
  GroupByFn,
  OptionContext,
  SearchFn,
} from '../types/item-storage.types';
import { FormElementAppearance } from '../types/theming.types';
import { Nullable } from '../types/utility.types';
import { FormElementVariant } from './../types/theming.types';
import { ARD_SELECT_DEFAULTS, ArdSelectDefaults } from './select.defaults';
import {
  ArdAddCustomTemplateDirective,
  ArdDropdownFooterTemplateDirective,
  ArdDropdownHeaderTemplateDirective,
  ArdItemDisplayLimitTemplateDirective,
  ArdItemLimitReachedTemplateDirective,
  ArdLoadingPlaceholderTemplateDirective,
  ArdLoadingSpinnerTemplateDirective,
  ArdNoItemsFoundTemplateDirective,
  ArdOptgroupTemplateDirective,
  ArdOptionTemplateDirective,
  ArdSelectDropdownArrowTemplateDirective,
  ArdSelectPlaceholderTemplateDirective,
  ArdSelectPrefixTemplateDirective,
  ArdSelectSuffixTemplateDirective,
  ArdValueTemplateDirective,
} from './select.directive';
import {
  AddCustomFn,
  CustomOptionContext,
  GroupContext,
  ItemDisplayLimitContext,
  ItemLimitContext,
  PlaceholderContext,
  SearchContext,
  StatsContext,
  ValueContext,
} from './select.types';
import { transformDropdownPanelSize } from './select.utils';

@Component({
  standalone: false,
  selector: 'ard-select',
  templateUrl: './select.component.html',
  styleUrls: ['./select.component.scss'],
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [
    {
      provide: ARD_FORM_FIELD_CONTROL,
      useExisting: ArdiumSelectComponent,
    },
  ],
})
export class ArdiumSelectComponent
  extends _FormFieldComponentBase
  implements
    OnChanges,
    AfterViewInit,
    OnInit,
    OnDestroy,
    ItemStorageHost,
    Omit<ArdFormValueControl<unknown[] | null>, 'readonly' | 'disabled' | 'required'>
{
  private readonly _platformId = inject(PLATFORM_ID);

  protected override readonly _DEFAULTS!: ArdSelectDefaults;
  constructor(@Inject(ARD_SELECT_DEFAULTS) defaults: ArdSelectDefaults) {
    super(defaults);

    // has to run after rendering, because inputs of new <ard-option> elements are not available earlier
    afterRenderEffect(() => {
      this.unselectItemsNotInOptions();
    });
  }

  readonly _componentId: string = '000';
  readonly itemStorage = new ItemStorage(this);

  //! removed bindings
  /**
   * @deprecated Use `[maxLength]` instead.
   */
  readonly maxSelectedItems = input<undefined, never>(undefined, { transform: () => undefined });
  /**
   * @deprecated Use `[options]` instead.
   */
  readonly items = input<undefined, never>(undefined, { transform: () => undefined });
  /**
   * @deprecated Use `[value]` instead.
   */
  readonly selected = input<undefined, never>(undefined, { transform: () => undefined });
  /**
   * @deprecated Use `(valueChange)` instead.
   */
  readonly selectedChange = output<never>();

  //! privates
  private readonly _isMouseBeingUsed = signal<boolean>(false);
  private readonly _searchBarFocused = signal<boolean>(false);
  private readonly _destroy$ = new Subject<void>();

  //! publics
  readonly searchTerm = model<string>('');

  //! binding-related inputs
  //value/label/disabled/group/pre-grouped children paths
  readonly valueFrom = input<string>(this._DEFAULTS.valueFrom);
  readonly labelFrom = input<string>(this._DEFAULTS.labelFrom);
  readonly disabledFrom = input<string>(this._DEFAULTS.disabledFrom);
  //! group-related inputs
  readonly groupLabelFrom = input<string | GroupByFn>(this._DEFAULTS.groupLabelFrom);
  readonly groupDisabledFrom = input<string>(this._DEFAULTS.groupDisabledFrom);
  //! settings
  readonly placeholder = input<string>(this._DEFAULTS.placeholder);
  readonly searchPlaceholder = input<string>(this._DEFAULTS.searchPlaceholder);
  readonly clearButtonTitle = input<string>(this._DEFAULTS.clearButtonTitle);

  readonly dropdownPosition = input<ArdPanelPosition>(this._DEFAULTS.dropdownPosition);
  //! template-related settings
  readonly noItemsFoundText = input<string>(this._DEFAULTS.noItemsFoundText);
  readonly addCustomOptionText = input<string>(this._DEFAULTS.addCustomOptionText);
  readonly loadingPlaceholderText = input<string>(this._DEFAULTS.loadingPlaceholderText);
  //! search-related options
  readonly searchInputId = input<Nullable<string>>(undefined);
  readonly inputAttrs = input<Record<string, any>>(this._DEFAULTS.inputAttrs);
  //! other inputs
  readonly isLoading = input<boolean, BooleanLike>(this._DEFAULTS.isLoading, { transform: v => coerceBooleanProperty(v) });

  //! boolean settings
  readonly invertDisabled = input<boolean, BooleanLike>(this._DEFAULTS.invertDisabled, {
    transform: v => coerceBooleanProperty(v),
  });

  readonly noGroupActions = input<boolean, BooleanLike>(this._DEFAULTS.noGroupActions, {
    transform: v => coerceBooleanProperty(v),
  });
  readonly autoHighlightFirst = input<boolean, BooleanLike>(this._DEFAULTS.autoHighlightFirst, {
    transform: v => coerceBooleanProperty(v),
  });
  readonly autoFocus = input<boolean, BooleanLike>(this._DEFAULTS.autoFocus, { transform: v => coerceBooleanProperty(v) });
  readonly keepOpen = input<boolean, BooleanLike>(this._DEFAULTS.keepOpen, { transform: v => coerceBooleanProperty(v) });
  readonly hideSelected = input<boolean, BooleanLike>(this._DEFAULTS.hideSelected, { transform: v => coerceBooleanProperty(v) });
  readonly noBackspaceClear = input<boolean, BooleanLike>(this._DEFAULTS.noBackspaceClear, {
    transform: v => coerceBooleanProperty(v),
  });
  readonly searchCaseSensitive = input<boolean, BooleanLike>(this._DEFAULTS.searchCaseSensitive, {
    transform: v => coerceBooleanProperty(v),
  });
  readonly keepSearchAfterSelect = input<boolean, BooleanLike>(this._DEFAULTS.keepSearchAfterSelect, {
    transform: v => coerceBooleanProperty(v),
  });

  //! number inputs
  readonly maxLength = input<number | undefined, NumberLike>(this._DEFAULTS.maxLength, {
    transform: v => coerceNumberProperty(v, this._DEFAULTS.maxLength),
  });
  readonly itemDisplayLimit = input<number, NumberLike>(this._DEFAULTS.itemDisplayLimit, {
    transform: v => coerceNumberProperty(v, this._DEFAULTS.itemDisplayLimit),
  });

  readonly sortMultipleValues = input<boolean, BooleanLike>(this._DEFAULTS.sortMultipleValues, {
    transform: v => coerceBooleanProperty(v),
  });

  //! function inputs
  /**
   * The function used to search for matching items based on the search term.
   */
  readonly searchFn = input<SearchFn>(this._DEFAULTS.searchFn);
  readonly compareWith = input<Nullable<CompareWithFn>>(this._DEFAULTS.compareWith);

  //! appearance
  readonly appearance = input<FormElementAppearance>(this._DEFAULTS.appearance);
  readonly variant = input<FormElementVariant>(this._DEFAULTS.variant);

  readonly compact = input<boolean, BooleanLike>(this._DEFAULTS.compact, { transform: v => coerceBooleanProperty(v) });

  readonly ngClasses = computed(() =>
    [
      //appearance and variant handled in ard-form-field-frame component
      this.compact() ? 'ard-compact' : '',
      this.multiselectable() ? 'ard-multiselect' : 'ard-singleselect',
      this.clearable() ? 'ard-clearable' : '',
      this.searchable() ? 'ard-searchable' : '',
      this.filtered() ? 'ard-filtered' : '',
      this.touched() ? 'ard-touched' : '',
      this.isOpen() ? 'ard-dropdown-open' : '',
      this._searchBarFocused() ? 'ard-select-focused' : '',
      this.disabled() || this.readonly() ? 'ard-touch-disabled' : 'ard-touch-enabled',
    ].join(' ')
  );

  readonly dropdownAppearance = input<Nullable<DropdownPanelAppearance>>(this._DEFAULTS.dropdownAppearance);
  readonly dropdownAppearanceOrDefault = computed(() => {
    if (this.dropdownAppearance()) return this.dropdownAppearance()!;
    if (this.appearance() === FormElementAppearance.Outlined) return DropdownPanelAppearance.Outlined;
    return DropdownPanelAppearance.Raised;
  });
  readonly dropdownVariant = input<Nullable<DropdownPanelVariant>>(this._DEFAULTS.dropdownVariant);
  readonly dropdownVariantOrDefault = computed(() => {
    if (this.dropdownVariant()) return this.dropdownVariant()!;
    const variant = this.variant();
    if (variant === FormElementVariant.Pill) return DropdownPanelVariant.Rounded;
    return variant;
  });

  @HostBinding('class.ard-group-items')
  get _groupItemsHostAttribute() {
    return this.groupLabelFrom();
  }

  //! options
  readonly optionsFromInput = input<any[]>([], { alias: 'options' });

  readonly optionComponents = contentChildren(ArdiumOptionComponent);
  readonly optionsFromComponents = computed<ForcedStructureOption[]>(() =>
    this.optionComponents().map(option => ({
      value: option.value(),
      oldValue: option.oldValue(),
      label: option.labelOrInnerHtml(),
      disabled: option.disabled(),
    }))
  );

  readonly isOptionsInputUsed = computed<boolean>(() => this.optionsFromInput().length > 0);

  readonly recentlyHighlightedOption = this.itemStorage.recentlyHighlightedOption;

  //! attribute and/or class setters/getters
  readonly multiselectable = input<boolean, BooleanLike>(this._DEFAULTS.multiselectable, {
    transform: v => coerceBooleanProperty(v),
  });
  readonly clearable = input<boolean, BooleanLike>(this._DEFAULTS.clearable, { transform: v => coerceBooleanProperty(v) });
  readonly searchable = input<boolean, BooleanLike>(this._DEFAULTS.searchable, { transform: v => coerceBooleanProperty(v) });

  readonly filtered = computed<boolean>(() => this.searchable() && this.searchTerm() !== '');

  //! custom options
  private readonly _defaultAddCustomFn: AddCustomFn<any> = (value: string) => value;

  readonly addCustom = input<
    false | AddCustomFn<any> | AddCustomFn<Promise<any>> | AddCustomFn<Observable<any>>,
    string | boolean | AddCustomFn<any> | AddCustomFn<Promise<any>> | AddCustomFn<Observable<any>>
  >(this._DEFAULTS.addCustom === true ? this._defaultAddCustomFn : this._DEFAULTS.addCustom, {
    transform: v => {
      if (isFunction(v)) {
        return v;
      }
      //coerce the value into a boolean
      //if "true", use the default function. Otherwise, just set to "false".
      return coerceBooleanProperty(v) && this._defaultAddCustomFn;
    },
  });
  readonly shouldShowAddCustom = computed<boolean>(
    () => this.addCustom() !== false && this.searchTerm().length > 0 && !this.itemStorage.isAnyItemExactMatch()
  );

  async addCustomOption(value: string) {
    const ac = this.addCustom();
    if (!ac) return;

    const newOptionObj = await this.itemStorage.addCustomOption(value, ac);
    if (!newOptionObj) return;

    this.selectItem(newOptionObj);
  }

  //! value
  readonly value = model<any[] | any>();

  //! validation
  protected override _getValidationErrors(value: any): ValidationErrors | null {
    return this.multiselectable() ? getMaxLengthErrors(value, this.maxLength()) : null;
  }

  //! output events
  readonly addEvent = output<any[]>({ alias: 'add' });
  readonly failedToAddEvent = output<any[]>({ alias: 'failedToAdd' });
  readonly removeEvent = output<any[]>({ alias: 'remove' });
  readonly clearEvent = output<void>({ alias: 'clear' });
  readonly openEvent = output<void>({ alias: 'open' });
  readonly closeEvent = output<void>({ alias: 'close' });
  readonly scrollEvent = output<{
    start: number;
    end: number;
  }>({ alias: 'scroll' });
  readonly scrollToEndEvent = output({ alias: 'scrollToEnd' });

  readonly isOpen = model<boolean>(false);

  //! view children
  readonly searchInput = viewChild<ElementRef<HTMLInputElement>>('searchInput');
  readonly dropdownPanel = viewChild<ArdiumDropdownPanelComponent>(ArdiumDropdownPanelComponent);

  //! templates
  readonly optionTemplate = contentChild(ArdOptionTemplateDirective);
  readonly optgroupTemplate = contentChild(ArdOptgroupTemplateDirective);
  readonly valueTemplate = contentChild(ArdValueTemplateDirective);
  readonly placeholderTemplate = contentChild(ArdSelectPlaceholderTemplateDirective);
  readonly dropdownArrowTemplate = contentChild(ArdSelectDropdownArrowTemplateDirective);
  readonly loadingSpinnerTemplate = contentChild(ArdLoadingSpinnerTemplateDirective);
  readonly loadingPlaceholderTemplate = contentChild(ArdLoadingPlaceholderTemplateDirective);
  readonly dropdownHeaderTemplate = contentChild(ArdDropdownHeaderTemplateDirective);
  readonly dropdownFooterTemplate = contentChild(ArdDropdownFooterTemplateDirective);
  readonly noItemsFoundTemplate = contentChild(ArdNoItemsFoundTemplateDirective);
  readonly addCustomTemplate = contentChild(ArdAddCustomTemplateDirective);
  readonly itemLimitReachedTemplate = contentChild(ArdItemLimitReachedTemplateDirective);
  readonly itemDisplayLimitTemplate = contentChild(ArdItemDisplayLimitTemplateDirective);

  readonly prefixTemplate = contentChild(ArdSelectPrefixTemplateDirective);
  readonly suffixTemplate = contentChild(ArdSelectSuffixTemplateDirective);

  readonly prefixComponent = this._DEFAULTS.PrefixComponent;
  readonly suffixComponent = this._DEFAULTS.SuffixComponent;

  readonly optionComponent = this._DEFAULTS.OptionComponent;
  readonly optgroupComponent = this._DEFAULTS.OptgroupComponent;
  readonly valueComponent = this._DEFAULTS.ValueComponent;
  readonly placeholderComponent = this._DEFAULTS.PlaceholderComponent;
  readonly dropdownArrowComponent = this._DEFAULTS.DropdownArrowComponent;
  readonly loadingSpinnerComponent = this._DEFAULTS.LoadingSpinnerComponent;
  readonly loadingPlaceholderComponent = this._DEFAULTS.LoadingPlaceholderComponent;
  readonly noItemsFoundComponent = this._DEFAULTS.NoItemsFoundComponent;
  readonly addCustomComponent = this._DEFAULTS.AddCustomComponent;
  readonly itemDisplayLimitComponent = this._DEFAULTS.ItemDisplayLimitComponent;

  //! context providers
  readonly optionContextGenerator = computed<(itemIndex: number) => OptionContext<ArdOption>>(() => {
    const options = this.itemStorage.options();
    const optionContexts: OptionContext<ArdOption>[] = options.map(item => ({
      $implicit: item,
      item,
      index: item.index,
      value: item.value,
      label: item.label,
      selected: item.selected,
      highlighted: item.highlighted,
      itemData: item.itemData,
      group: item.group,
      disabled: item.disabled,
    }));
    return (itemIndex: number) => optionContexts[itemIndex];
  });
  readonly valueContextGenerator = computed<(itemIndex: number) => ValueContext>(() => {
    const options = this.itemStorage.options();
    const optionContexts: ValueContext[] = options.map(item => ({
      $implicit: item,
      item,
      index: item.index,
      value: item.value,
      label: item.label,
      selected: item.selected,
      highlighted: item.highlighted,
      itemData: item.itemData,
      group: item.group,
      disabled: item.disabled,
      unselect: () => {
        this.unselectItem(item);
      },
      itemsSelectedCount: this.itemStorage.selectedItems().length,
      totalItemsCount: this.itemStorage.options().length,
    }));
    return (itemIndex: number) => optionContexts[itemIndex];
  });
  readonly groupContextGenerator = computed<(groupIndex: number) => GroupContext>(() => {
    const groups = this.itemStorage.groups();
    const groupContexts: GroupContext[] = groups.map(group => ({
      $implicit: group,
      group,
      label: group.label,
      disabled: group.disabled,
      selectedChildrenCount: group.children.filter(v => v.selected).length,
      totalChildrenCount: group.children.length,
    }));
    return (groupIndex: number) => groupContexts[groupIndex];
  });
  readonly getStatsContext = computed<StatsContext>(() => ({
    totalItems: this.totalItems(),
    foundItems: this.foundItems(),
  }));
  readonly getSearchContext = computed<SearchContext>(() => ({
    $implicit: this.searchTerm(),
    searchTerm: this.searchTerm(),
    totalItems: this.totalItems(),
    foundItems: this.foundItems(),
  }));
  readonly getPlaceholderContext = computed<PlaceholderContext>(() => {
    const placeholder = this.placeholderForCurrentContext();
    return {
      placeholder,
      $implicit: placeholder,
    };
  });
  readonly getCustomOptionContext = computed<CustomOptionContext>(() => ({
    $implicit: this.searchTerm(),
    searchTerm: this.searchTerm(),
  }));
  readonly getItemLimitContext = computed<ItemLimitContext>(() => ({
    totalItems: this.totalItems(),
    selectedItems: this.itemStorage.selectedItems().length,
    itemLimit: this.maxLength(),
  }));
  readonly getItemDisplayLimitContext = computed<ItemDisplayLimitContext>(() => {
    const selectedItems = this.itemStorage.selectedItems().length;
    return {
      totalItems: this.totalItems(),
      selectedItems,
      itemLimit: this.maxLength(),
      overflowCount: selectedItems - (this.itemDisplayLimit() ?? 0),
    };
  });

  //! default component input generators
  readonly optionComponentInputsGenerator = contextToInputs(this.optionContextGenerator, this.optionComponent);
  readonly optgroupComponentInputsGenerator = contextToInputs(this.groupContextGenerator, this.optgroupComponent);
  readonly valueComponentInputsGenerator = contextToInputs(this.valueContextGenerator, this.valueComponent);

  readonly placeholderComponentInputs = contextToInputs(this.getPlaceholderContext, this.placeholderComponent);
  readonly loadingPlaceholderComponentInputs = contextToInputs(this.getSearchContext, this.loadingPlaceholderComponent);
  readonly noItemsFoundComponentInputs = contextToInputs(this.getSearchContext, this.noItemsFoundComponent);
  readonly addCustomComponentInputs = contextToInputs(this.getCustomOptionContext, this.addCustomComponent);
  readonly itemDisplayLimitComponentInputs = contextToInputs(this.getItemDisplayLimitContext, this.itemDisplayLimitComponent);

  private readonly elementRef = inject(ElementRef<HTMLElement>);
  private readonly _cd = inject(ChangeDetectorRef);
  private readonly overlay = inject(Overlay);
  private readonly viewContainerRef = inject(ViewContainerRef);
  private readonly scrollStrategyOpts = inject(ScrollStrategyOptions);

  //! dropdown overlay
  readonly dropdownHost = viewChild.required<ElementRef<HTMLDivElement>>('dropdownHost');
  readonly dropdownTemplate = viewChild.required<TemplateRef<any>>('dropdownTemplate');

  readonly dropdownPanelWidth = input<Nullable<number | string>, Nullable<number | string>>(this._DEFAULTS.dropdownPanelWidth, {
    transform: transformDropdownPanelSize,
  });
  readonly dropdownPanelHeight = input<Nullable<number | string>, Nullable<number | string>>(this._DEFAULTS.dropdownPanelHeight, {
    transform: transformDropdownPanelSize,
  });
  readonly dropdownPanelMinWidth = input<Nullable<number | string>, Nullable<number | string>>(
    this._DEFAULTS.dropdownPanelMinWidth,
    { transform: transformDropdownPanelSize }
  );
  readonly dropdownPanelMinHeight = input<Nullable<number | string>, Nullable<number | string>>(
    this._DEFAULTS.dropdownPanelMinHeight,
    { transform: transformDropdownPanelSize }
  );
  readonly dropdownPanelMaxWidth = input<Nullable<number | string>, Nullable<number | string>>(
    this._DEFAULTS.dropdownPanelMaxWidth,
    { transform: transformDropdownPanelSize }
  );
  readonly dropdownPanelMaxHeight = input<Nullable<number | string>, Nullable<number | string>>(
    this._DEFAULTS.dropdownPanelMaxHeight,
    { transform: transformDropdownPanelSize }
  );

  private dropdownOverlay?: OverlayRef;

  private _getOverlayPositions(): ConnectedPosition[] {
    const below: ConnectedPosition[] = [
      { originX: 'start', originY: 'bottom', overlayX: 'start', overlayY: 'top' },
      { originX: 'end', originY: 'bottom', overlayX: 'end', overlayY: 'top' },
    ];
    const above: ConnectedPosition[] = [
      { originX: 'start', originY: 'top', overlayX: 'start', overlayY: 'bottom' },
      { originX: 'end', originY: 'top', overlayX: 'end', overlayY: 'bottom' },
    ];
    switch (this.dropdownPosition()) {
      case ArdPanelPosition.Top:
        return above;
      case ArdPanelPosition.Bottom:
        return below;
      default:
        return [below[0], above[0], below[1], above[1]];
    }
  }
  private _createOverlay(): void {
    const strategy = this.overlay
      .position()
      .flexibleConnectedTo(this.dropdownHost())
      .withFlexibleDimensions(false)
      .withPositions(this._getOverlayPositions());

    const config = new OverlayConfig({
      positionStrategy: strategy,
      scrollStrategy: this.scrollStrategyOpts.block(),
      hasBackdrop: false,
      width: this.dropdownPanelWidth() ?? undefined,
      height: this.dropdownPanelHeight() ?? undefined,
      minWidth: this.dropdownPanelMinWidth() ?? undefined,
      minHeight: this.dropdownPanelMinHeight() ?? undefined,
      maxWidth: this.dropdownPanelMaxWidth() ?? undefined,
      maxHeight: this.dropdownPanelMaxHeight() ?? undefined,
    });

    this.dropdownOverlay = this.overlay.create(config);

    const portal = new TemplatePortal(this.dropdownTemplate(), this.viewContainerRef);
    this.dropdownOverlay.attach(portal);
    this.setOverlaySize();
  }
  private _destroyOverlay(): void {
    if (!this.dropdownOverlay) return;

    this.dropdownOverlay.dispose();
    delete this.dropdownOverlay;
  }

  setOverlaySize(): void {
    if (!isPlatformBrowser(this._platformId)) return;
    if (!this.dropdownOverlay) return;

    const rect = this.dropdownHost().nativeElement.getBoundingClientRect();
    this.dropdownOverlay.updateSize({ width: rect.width });
  }

  @HostListener('window:resize')
  onWindowResize(): void {
    this.setOverlaySize();
  }

  //! hooks
  override ngOnInit(): void {
    super.ngOnInit();
    this._setSearchInputAttributes();
  }
  override ngOnDestroy() {
    super.ngOnDestroy();
    this._destroy$.next();
    this._destroy$.complete();
  }
  ngAfterViewInit(): void {
    if (this.autoFocus()) {
      this.focus();
    }
  }
  ngOnChanges(changes: SimpleChanges): void {
    //fire items load handler when loading is set to false
    if (changes['loading']) {
      if (changes['loading'].currentValue === false) {
        this._onItemsLoad();
      }
    }
    // re-apply filter when search term changes
    if (changes['searchTerm'] && (changes['searchable'] ? changes['searchable'].currentValue : this.searchable())) {
      this.filter(changes['searchTerm'].currentValue, false);
    }
  }
  private _onItemsLoad() {
    if (!this._searchBarFocused) return;
    this.open();
  }

  //! getters
  readonly firstHighlightedItem = computed<ArdOption | undefined>(() => this.itemStorage.highlightedItems()?.first());
  readonly shouldDisplayPlaceholder = computed<boolean>(() => !this.itemStorage.isAnyItemSelected() && !this.searchTerm());
  readonly shouldDisplayValue = computed<boolean>(
    () => this.itemStorage.isAnyItemSelected() && (!this.searchTerm() || this.multiselectable())
  );
  readonly shouldShowClearButton = computed<boolean>(
    () =>
      this.clearable() &&
      !this.disabled() &&
      !this.readonly() &&
      (this.itemStorage.isAnyItemSelected() || this.searchTerm() !== '')
  );
  readonly itemsToDisplay = computed<IterableIterator<ArdOptionGroup>>(() => this.itemStorage.groups().values());
  readonly shouldShowNoItemsFound = computed<boolean>(
    () => this.itemStorage.isNoItemsFound() && !this.isLoading() && !this.shouldShowAddCustom()
  );
  readonly totalItems = computed<number>(() => this.itemStorage.options().length);
  readonly foundItems = computed<number | undefined>(() =>
    this.searchable() ? this.itemStorage.filteredItems().length : undefined
  );
  readonly shouldShowItemDisplayLimit = computed<boolean>(
    () =>
      this.multiselectable() &&
      this.itemDisplayLimit() !== Infinity &&
      this.itemStorage.selectedItems().length > this.itemDisplayLimit()
  );
  readonly isInputElementReadonly = computed<boolean>(
    () => !this.addCustom() && (!this.searchable() || this.itemStorage.isItemLimitReached())
  );

  isValueWithinDisplayLimit(i: number): boolean {
    return !this.multiselectable() || this.itemDisplayLimit() === Infinity || i < this.itemDisplayLimit();
  }
  readonly placeholderForCurrentContext = computed<string>(() => {
    if (this.searchPlaceholder() && this.searchable() && (this._searchBarFocused() || this._isClickedWithin()))
      return this.searchPlaceholder();
    return this.placeholder();
  });

  //! search input event handlers
  filter(filterTerm: string, shouldAutoOpen: boolean): void {
    this.searchTerm.set(filterTerm);
    if (shouldAutoOpen) {
      this.open();
    }
  }
  onSearchInputFocus(): void {
    this._searchBarFocused.set(true);
  }
  override onBlur(event: FocusEvent): void {
    super.onBlur(event);

    if (this.isOpen()) {
      this.focus();
      this._shouldEmitTouched = false;
      return;
    }

    this._searchBarFocused.set(false);
  }
  //! item selection handlers
  toggleItem(item: ArdOption): void {
    // don't use itemStorage.toggleItem() - we need to emit different events for select/unselect
    if (item.selected) {
      this.unselectItem(item);
      return;
    }
    this.selectItem(item);
  }
  selectItem(...items: ArdOption[]): void {
    const [selected, unselected, failedToSelect] = this.itemStorage.selectItem(...items);

    if (unselected.length > 0) {
      this.removeEvent.emit(unselected);
    }
    if (failedToSelect.length > 0) {
      this.failedToAddEvent.emit(failedToSelect);
    }
    if (selected.length > 0) {
      this.addEvent.emit(selected);

      this.focus();
      if (!this.keepSearchAfterSelect()) this._clearSearch();

      if (!this.keepOpen() || this.itemStorage.isNoItemsToSelect()) {
        this.close();
      }
    }
  }
  unselectItem(...items: ArdOption[]): void {
    const unselected = this.itemStorage.unselectItem(...items);

    this.removeEvent.emit(unselected);
    if (!this.keepSearchAfterSelect()) this._clearSearch();

    this.focus();

    if (!this.keepOpen() || this.itemStorage.isNoItemsToSelect()) {
      this.close();
    }
  }
  unselectItemsNotInOptions(): void {
    const unselected = this.itemStorage.unselectItemsNotInOptions();

    if (unselected.length > 0) {
      this.removeEvent.emit(unselected);
    }
  }
  private _clearAllItems(): void {
    const cleared = this.itemStorage.clearAllSelected();

    this.focus();

    this.clearEvent.emit();
    this.removeEvent.emit(cleared);
    this._emitTouched();
  }
  private _clearLastItem(): void {
    const clearedValue = this.itemStorage.clearLastSelected().value;

    this.focus();

    this.removeEvent.emit([clearedValue]);
  }
  //! highligh-related
  onMouseMove() {
    this._isMouseBeingUsed.set(true);
  }
  onGroupMouseover(group: ArdOptionGroup): void {
    if (!this.multiselectable() || this.noGroupActions() || group.disabled) return;
    this.itemStorage.highlightGroup(group);
  }
  onItemMouseOver(event: MouseEvent): void {
    event.stopPropagation();
  }
  onItemMouseEnter(option: ArdOption, event: MouseEvent): void {
    if (!this._isMouseBeingUsed()) return;
    this.itemStorage.highlightSingleItem(option);
    event.stopPropagation();
  }
  onItemMouseLeave(option: ArdOption, event: MouseEvent): void {
    if (!this._isMouseBeingUsed()) return;
    this.itemStorage.unhighlightItem(option);
    event.stopPropagation();
  }
  //! click handlers
  private readonly _isClickedWithin = signal<boolean>(false);
  onItemClick(option: ArdOption, event: MouseEvent): void {
    event.stopPropagation();
    if (this.clearable() || this.multiselectable()) this.toggleItem(option);
    else this.selectItem(option);

    this._isClickedWithin.set(true);
  }
  onGroupClick(group: ArdOptionGroup): void {
    if (!this.multiselectable() || this.noGroupActions() || group.disabled) return;

    const enabledOptions = group.children.filter(option => !option.disabled);
    if (enabledOptions.length === 0) return;

    if (enabledOptions.every(option => option.selected)) {
      this.unselectItem(...enabledOptions);
      return;
    }
    this.selectItem(...enabledOptions);

    this._isClickedWithin.set(true);
  }
  handleClearButtonClick(event: MouseEvent): void {
    event.stopPropagation();
    if (this.searchTerm()) {
      this._clearSearch();
      return;
    }
    this._clearAllItems();
  }
  handleDropdownArrowClick(event: MouseEvent): void {
    event.stopPropagation();

    this._isClickedWithin.set(true);

    this.toggle();
  }
  handleOutsideClick(event: MouseEvent): void {
    if (!isPlatformBrowser(this._platformId)) return;
    if (!this.isOpen()) return;
    const target = event.target as HTMLElement;
    if (this.elementRef.nativeElement.contains(target)) return;

    this.close();
  }
  handleAnywhereClick(event: MouseEvent): void {
    if (!isPlatformBrowser(this._platformId)) return;
    const target = event.target as HTMLElement;
    if (target.tagName !== 'INPUT') {
      event.preventDefault();
    }

    this._isClickedWithin.set(true);

    if (!this._searchBarFocused() && !this.readonly()) {
      this.focus();
    }

    if (this.searchable()) {
      this.open();
    } else {
      this.toggle();
    }
  }
  @HostListener('mouseup')
  onMouseup(): void {
    this._isClickedWithin.set(false);
  }
  //! dropdown state handlers
  toggle(): void {
    if (this.isOpen()) {
      this.close();
      return;
    }
    this.open();
  }
  open(): void {
    if (this.disabled() || this.readonly() || this.isOpen()) return;

    this.isOpen.set(true);
    if (this.autoHighlightFirst()) this.itemStorage.highlightFirstItem();

    this._createOverlay();
    this.focus();

    this.openEvent.emit();
    this.detectChanges();
  }
  close(): void {
    if (!this.isOpen()) return;

    this.isOpen.set(false);

    this._destroyOverlay();

    this._emitTouched();
    this.closeEvent.emit();
    this._cd.markForCheck();
  }
  //! ChangeDetectorRef
  detectChanges(): void {
    if (!(this._cd as any).destroyed) {
      this._cd.detectChanges();
    }
  }
  //! search
  private _clearSearch(): void {
    this._setSearch('');
  }
  private _setSearch(searchTerm: string): void {
    this.searchTerm.set(searchTerm);
    this.filter(searchTerm, true);
  }
  private _setSearchInputAttributes() {
    if (!isPlatformBrowser(this._platformId)) return;
    const input = this.searchInput()?.nativeElement;
    if (!input) return;
    const attributes: Record<string, string> = {
      type: 'text',
      autocorrect: 'off',
      autocapitalize: 'off',
      autocomplete: 'off',
      ...this.inputAttrs(),
    };

    for (const key of Object.keys(attributes)) {
      input.setAttribute(key, attributes[key]);
    }
  }

  //! key press handlers
  @HostListener('keydown', ['$event'])
  onKeyPress(event: KeyboardEvent): void {
    switch (event.code) {
      case 'Enter': {
        this._onEnterPress(event);
        return;
      }
      case 'Space': {
        this._onSpacePress(event);
        return;
      }
      case 'ArrowDown': {
        this._onArrowDownPress(event);
        return;
      }
      case 'ArrowUp': {
        this._onArrowUpPress(event);
        return;
      }
      case 'Escape': {
        this._onEscapePress(event);
        return;
      }
      case 'Home': {
        this._onHomePress(event);
        return;
      }
      case 'End': {
        this._onEndPress(event);
        return;
      }
      case 'Backspace':
      case 'Delete': {
        this._onBackspaceOrDeletePress(event);
        return;
      }
      case 'KeyA': {
        if (event.ctrlKey) {
          this._onCtrlAPress();
          return;
        }
      }
    }
  }
  private async _onEnterPress(event: KeyboardEvent) {
    event.preventDefault();
    let shouldClose = !this.keepOpen();

    //select the currently highlighted option
    if (this.isOpen() && this.firstHighlightedItem()) {
      if ((this.clearable() || this.multiselectable()) && this.itemStorage.highlightedItems().every(item => item.selected)) {
        this.unselectItem(...this.itemStorage.highlightedItems());
      } else {
        this.selectItem(...this.itemStorage.highlightedItems());
      }
    }
    //add a custom option
    else if (this.isOpen() && this.shouldShowAddCustom()) {
      await this.addCustomOption(this.searchTerm());
    }
    //in case of no action, open the dropdown (or keep it open)
    else {
      shouldClose = false;
    }

    if (shouldClose) {
      this.itemStorage.clearAllHighlights();
      this.close();
    }
  }
  private _onSpacePress(event: KeyboardEvent): void {
    if (this.isOpen()) return;

    event.preventDefault();
    this.open();
  }
  private _onArrowDownPress(event: KeyboardEvent): void {
    event.preventDefault();
    this.open();

    this._isMouseBeingUsed.set(false);

    const recentlyHighlighted = this.itemStorage.highlightNextItem(+1, event.shiftKey);
    if (recentlyHighlighted) {
      this.itemStorage.setRecentlyHighlighted(recentlyHighlighted);
    }

    this.dropdownPanel()?.scrollToRecentlyHighlighted('bottom');
  }
  private _onArrowUpPress(event: KeyboardEvent): void {
    if (!this.isOpen()) return;
    event.preventDefault();

    this._isMouseBeingUsed.set(false);

    const recentlyHighlighted = this.itemStorage.highlightNextItem(-1, event.shiftKey);
    if (recentlyHighlighted) {
      this.itemStorage.setRecentlyHighlighted(recentlyHighlighted);
    }

    this.dropdownPanel()?.scrollToRecentlyHighlighted('top');
  }
  private _onEscapePress(event: KeyboardEvent): void {
    if (!this.isOpen()) return;
    event.preventDefault();

    this.itemStorage.clearAllHighlights();
    this.close();
  }
  private _onHomePress(event: KeyboardEvent): void {
    if (!isPlatformBrowser(this._platformId)) return;
    if (
      !this.isOpen() ||
      (this.searchInput()?.nativeElement.selectionEnd !== 0 && this.searchInput()?.nativeElement.selectionStart !== 0)
    )
      return;
    event.preventDefault();

    this._isMouseBeingUsed.set(false);

    const recentlyHighlighted = this.itemStorage.highlightFirstItem();
    if (!recentlyHighlighted) return;

    this.itemStorage.setRecentlyHighlighted(recentlyHighlighted);
    this.dropdownPanel()?.scrollToRecentlyHighlighted('top');
  }
  private _onEndPress(event: KeyboardEvent): void {
    if (!isPlatformBrowser(this._platformId)) return;
    if (
      !this.isOpen() ||
      (this.searchInput()?.nativeElement.selectionEnd !== this.searchTerm().length &&
        this.searchInput()?.nativeElement.selectionStart !== this.searchTerm().length)
    )
      return;
    event.preventDefault();

    this._isMouseBeingUsed.set(false);

    const recentlyHighlighted = this.itemStorage.highlightLastItem();
    if (!recentlyHighlighted) return;

    this.itemStorage.setRecentlyHighlighted(recentlyHighlighted);
    this.dropdownPanel()?.scrollToRecentlyHighlighted('bottom');
  }
  private _onBackspaceOrDeletePress(event: KeyboardEvent): void {
    if (this.searchTerm() || !this.clearable() || this.noBackspaceClear() || !this.itemStorage.isAnyItemSelected()) return;

    event.preventDefault();
    if (this.multiselectable() && this.itemStorage.selectedItems().length > 1) {
      this._clearLastItem();
      return;
    }
    this._clearAllItems();
  }
  private _onCtrlAPress(): void {
    this.itemStorage.highlightAllItems();
  }
}
