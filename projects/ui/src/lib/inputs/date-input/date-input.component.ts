import { isPlatformBrowser } from '@angular/common';
import {
  AfterViewInit,
  ChangeDetectionStrategy,
  Component,
  computed,
  contentChild,
  effect,
  ElementRef,
  Inject,
  input,
  model,
  signal,
  SimpleChanges,
  viewChild,
  ViewEncapsulation,
} from '@angular/core';
import { ValidationErrors } from '@angular/forms';
import { BooleanLike, coerceBooleanProperty } from '@ardium-pl/devkit';
import { isNull } from 'simple-bool';
import { getUTCDate } from '../../_internal/utils/date.utils';
import { getDateErrors } from '../../_internal/validation/validation-errors';
import { ARD_FORM_FIELD_CONTROL } from '../../form-field/form-field-child.token';
import { _AbstractDateInput } from './abstract-date-input';
import { ARD_DATE_INPUT_DEFAULTS, ArdDateInputDefaults } from './date-input.defaults';
import {
  ArdDateInputDaysViewHeaderTemplateDirective,
  ArdDateInputDayTemplateDirective,
  ArdDateInputFloatingMonthTemplateDirective,
  ArdDateInputMonthsViewHeaderTemplateDirective,
  ArdDateInputMonthTemplateDirective,
  ArdDateInputPrefixTemplateDirective,
  ArdDateInputSuffixTemplateDirective,
  ArdDateInputWeekdayTemplateDirective,
  ArdDateInputYearsViewHeaderTemplateDirective,
  ArdDateInputYearTemplateDirective,
} from './date-input.directives';
import { ArdDateInputDeserializeFn, ArdDateInputMinMaxStrategy, ArdDateInputSerializeFn } from './date-input.types';

function isValidDate(value: unknown): value is Date {
  return value instanceof Date && !isNaN(value.valueOf());
}

@Component({
  standalone: false,
  selector: 'ard-date-input',
  templateUrl: './date-input.component.html',
  styleUrls: ['./date-input.component.scss'],
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [
    {
      provide: ARD_FORM_FIELD_CONTROL,
      useExisting: ArdiumDateInputComponent,
    },
  ],
})
export class ArdiumDateInputComponent extends _AbstractDateInput<Date> implements AfterViewInit {
  readonly componentId = '008';
  readonly componentName = 'date-input';
  readonly isRangeSelector = false;

  protected override readonly _DEFAULTS!: ArdDateInputDefaults;
  constructor(@Inject(ARD_DATE_INPUT_DEFAULTS) defaults: ArdDateInputDefaults) {
    super(defaults);

    effect(() => {
      const value = this.partialValue();
      if (value) this._invalidText.set(null);
      const serializer = this.serializeFn();
      this._serializeValueIntoDateInput(value, serializer);
    });
  }

  readonly dateInputValue = model<string>('');

  override ngOnChanges(changes: SimpleChanges): void {
    super.ngOnChanges(changes);
    if (changes['value']) {
      const value = changes['value'].currentValue;
      if (!(value instanceof Date) && value !== null) {
        console.error(new Error(`ARD-NF0083: <ard-date-input> [value] expected a Date or null, got "${value}".`));
      }
    }
  }
  protected _isFullValue(_: Date | null): _ is Date {
    return true;
  }
  protected getValueForEmit(): Date | null {
    return this.partialValue();
  }
  protected isPartialValueEqual(a: Date | null, b: Date | null): boolean {
    if (a === b) return true;
    if (a === null || b === null) return false;
    return a.getTime() === b.getTime();
  }
  protected isValueEqual(a: Date | null, b: Date | null): boolean {
    if (a === b) return true;
    if (a === null || b === null) return false;
    return a.getTime() === b.getTime();
  }

  //! validation
  /** The last text typed in by the user, if it could not be converted into a date. */
  private readonly _invalidText = signal<string | null>(null);

  protected override _onControlReset(): void {
    this._invalidText.set(null);
    this._serializeValueIntoDateInput(this.partialValue(), this.serializeFn());
  }
  protected override _getParseErrors(): ValidationErrors | null {
    const invalidText = this._invalidText();
    return invalidText !== null && isNull(this.value()) ? { invalidDate: { actualText: invalidText } } : null;
  }
  protected override _getValidationErrors(value: any): ValidationErrors | null {
    const parseErrors = this._getParseErrors();
    if (parseErrors && this._isShowingValue(value)) return parseErrors;
    return isValidDate(value) ? getDateErrors([value], this._getDateConstraints()) : null;
  }

  //! date input event handlers
  readonly dateInput = viewChild<ElementRef<HTMLInputElement>>('dateInput');

  readonly inputAttrs = input<Record<string, any>>(this._DEFAULTS.inputAttrs);

  readonly inputReadOnly = input<boolean, BooleanLike>(this._DEFAULTS.inputReadOnly, {
    transform: v => coerceBooleanProperty(v),
  });

  readonly minMaxStrategy = input<ArdDateInputMinMaxStrategy>(this._DEFAULTS.minMaxStrategy);
  readonly serializeFn = input<ArdDateInputSerializeFn<Date>>(this._DEFAULTS.serializeFn);
  readonly deserializeFn = input<ArdDateInputDeserializeFn<Date>>(this._DEFAULTS.deserializeFn);

  readonly isDateInputFocused = signal<boolean>(false);
  private readonly _wasDateInputChanged = signal<boolean>(false);

  onDateInputFocus(event: FocusEvent): void {
    this.onFocus(event);

    if (this.disabled() || this.readonly()) return;

    this.isDateInputFocused.set(true);
    this._wasDateInputChanged.set(false);
  }
  onDateInputBlur(event: FocusEvent): void {
    this.onBlur(event);

    if (this.disabled() || this.readonly()) return;

    this._processDateInputText(this.dateInputValue());

    if (!this.isDateInputFocused()) return;

    this.isDateInputFocused.set(false);
  }
  onDateInputEnter(event: KeyboardEvent): void {
    if (this.disabled() || this.readonly()) return;
    if (event.key !== 'Enter') return;
    event.preventDefault();
    this.close();
    this.blur();
    this.focus();
  }
  private _processDateInputText(value: string): void {
    let date = this.deserializeFn()(value, this.partialValue());
    if (date && !isValidDate(date)) date = null;

    this._invalidText.set(!date && value.trim() ? value : null);
    this._revalidate();

    if (this.minMaxStrategy() === ArdDateInputMinMaxStrategy.Adjust && date) {
      const min = this._min();
      const max = this._max();

      // min and max are always in UTC when they are set, so we need to convert the date to UTC for comparison
      date = getUTCDate(date.getFullYear(), date.getMonth(), date.getDate());

      if (min && date < min) {
        date = min;
      } else if (max && date > max) {
        date = max;
      }
      // convert the date back to local time if the UTC mode is off
      if (!this._UTCAfterInit()) {
        date = new Date(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate());
      }

      if (date.toISOString() !== this.partialValue()?.toISOString()) {
        this.partialValue.set(date);
      }
      return;
    }

    // deserialized date should always be in local time, so we need to convert it to UTC if the UTC mode is on
    if (date && this._UTCAfterInit()) {
      date = getUTCDate(date.getFullYear(), date.getMonth(), date.getDate());
    }

    if (date?.toISOString() !== this.partialValue()?.toISOString()) {
      this.partialValue.set(date);
    }
  }
  private _setDateInputAttributes() {
    if (!isPlatformBrowser(this._platformId)) return;

    const input = this.dateInput()?.nativeElement;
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

  onDateInputInput(event: Event): void {
    const v = (event.target as HTMLInputElement).value;
    this.dateInputValue.set(v);
  }
  private _serializeValueIntoDateInput(value: Date | null, serializer: ArdDateInputSerializeFn<Date>): void {
    this.dateInputValue.set(serializer(value));
  }

  readonly shouldDisplayPlaceholder = computed(() => {
    if (this.isDateInputFocused() && this.dateInputValue()) return false;
    return isNull(this.partialValue());
  });
  readonly shouldDisplayValue = computed(() => {
    if (this.isDateInputFocused()) return false;
    return this.partialValue() instanceof Date;
  });
  readonly shouldDisplayDateInput = computed(() => {
    return !this.inputReadOnly() && !this.shouldDisplayValue() && this.isDateInputFocused();
  });

  //! hooks
  ngAfterViewInit(): void {
    this._setDateInputAttributes();
  }

  override onGeneralClick(event: MouseEvent): void {
    if (this.disabled() || this.readonly()) return;

    super.onGeneralClick(event);
    this.dateInput()?.nativeElement.focus();

    if (this.isOpen()) {
      this.close();
    }
  }

  readonly prefixTemplate = contentChild(ArdDateInputPrefixTemplateDirective);
  readonly suffixTemplate = contentChild(ArdDateInputSuffixTemplateDirective);

  readonly prefixComponent = this._DEFAULTS.PrefixComponent;
  readonly suffixComponent = this._DEFAULTS.SuffixComponent;

  readonly calendarDaysViewHeaderTemplate = contentChild(ArdDateInputDaysViewHeaderTemplateDirective);
  readonly calendarYearsViewHeaderTemplate = contentChild(ArdDateInputYearsViewHeaderTemplateDirective);
  readonly calendarMonthsViewHeaderTemplate = contentChild(ArdDateInputMonthsViewHeaderTemplateDirective);
  readonly calendarWeekdayTemplate = contentChild(ArdDateInputWeekdayTemplateDirective);
  readonly calendarFloatingMonthTemplate = contentChild(ArdDateInputFloatingMonthTemplateDirective);
  readonly calendarYearTemplate = contentChild(ArdDateInputYearTemplateDirective);
  readonly calendarMonthTemplate = contentChild(ArdDateInputMonthTemplateDirective);
  readonly calendarDayTemplate = contentChild(ArdDateInputDayTemplateDirective);
}
