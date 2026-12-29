import {
  computed,
  Directive,
  DoCheck,
  effect,
  inject,
  Injector,
  input,
  ModelSignal,
  OnDestroy,
  OnInit,
  output,
  runInInjectionContext,
  Signal,
  untracked,
} from '@angular/core';
import {
  AbstractControl,
  FormControlName,
  FormResetEvent,
  NgControl,
  ValidationErrors,
  Validator,
  ValidatorFn,
} from '@angular/forms';
import { FORM_FIELD, transformedValue } from '@angular/forms/signals';

import { BooleanLike, coerceBooleanProperty, trackBoundControl } from '@ardium-pl/devkit';
import { isEqual } from 'lodash';
import { Subscription } from 'rxjs';
import { TakeChance as Random } from 'take-chance';
import { _FocusableComponentBase, _focusableComponentDefaults, _FocusableComponentDefaults } from './focusable-component';
import { ArdFormUiControl } from './utils/signal-forms';

export interface _NgModelComponentDefaults extends _FocusableComponentDefaults {}

export const _ngModelComponentDefaults: _NgModelComponentDefaults = {
  ..._focusableComponentDefaults,
};

/**
 * Common code for components which implement the ControlValueAccessor.
 */
@Directive()
export abstract class _NgModelComponentBase
  extends _FocusableComponentBase
  implements OnInit, DoCheck, OnDestroy, Validator, Omit<ArdFormUiControl<unknown>, 'disabled' | 'readonly'>
{
  protected override readonly _DEFAULTS!: _NgModelComponentDefaults;

  private _destroyed = false;

  /**
   * @deprecated Use `[valueChange]` instead.
   */
  readonly change = output<never>();

  //! event handlers
  override onFocus(event: FocusEvent): void {
    this._shouldEmitTouched = false;
    super.onFocus(event);
  }

  protected _shouldEmitTouched = false;
  override onBlur(event: FocusEvent) {
    this._shouldEmitTouched = true;
    super.onBlur(event);

    setTimeout(() => {
      // if the component is immediately focused back (i.e. when changing focus between elements within the component)
      // the touched event will not be fired
      if (!this._shouldEmitTouched) return;
      this._emitTouched();
    }, 0);
  }

  protected _emitTouched(): void {
    if (this._destroyed) return;
    this.touch.emit();
  }

  readonly touch = output<void>();

  //! control value accessor functions for peace of mind
  registerOnChange() {}
  registerOnTouched() {}
  writeValue(v: any) {}

  //! form field related
  readonly invalid = input<boolean>(false);
  readonly touched = input<boolean>(false);
  readonly required = input<boolean, BooleanLike>(false, {
    transform: v => coerceBooleanProperty(v),
  });

  readonly control = trackBoundControl(this);

  ngOnInit(): void {
    // must be done before initializing the control tracker, so that it starts with the correct errors
    this._syncValidation();
    this.control.init();
    this._reportParseErrors();
  }
  ngDoCheck(): void {
    this._syncValidation();
  }

  //! validation
  abstract readonly value: Signal<unknown>;

  private readonly _injector = inject(Injector);
  private _validatedControl: AbstractControl | null = null;
  private _resetSub?: Subscription;
  private _lastErrors: ValidationErrors | null = null;

  /**
   * Validates the value of the given control against the current settings of the component.
   *
   * The component adds this validator to the bound form control by itself. It is not provided through `NG_VALIDATORS`,
   * because not all supported Angular versions use these validators for components bound through `[(value)]`.
   */
  validate(control: AbstractControl): ValidationErrors | null {
    return untracked(() => this._getValidationErrors(control.value, control));
  }
  /**
   * Override to define the validation rules of the component. Empty values should be considered valid.
   */
  protected _getValidationErrors(value: any, control: AbstractControl): ValidationErrors | null {
    return null;
  }
  /**
   * Override to clear the internal state of the component when the form control is reset.
   */
  protected _onControlReset(): void {}

  /**
   * Whether the component currently displays the given form control value.
   * It does not right after the control's value is changed programmatically.
   */
  protected _isShowingValue(controlValue: unknown): boolean {
    return Object.is(controlValue ?? null, this.value() ?? null);
  }

  /**
   * Override to return errors which cannot be deduced from the value, such as typed text that is not a date.
   * These are the only errors reported to Signal Forms, where all other rules should be defined in the form schema.
   */
  protected _getParseErrors?(): ValidationErrors | null;

  private _reportParseErrors(): void {
    if (!this._getParseErrors) return;
    // `transformedValue` would also report to other kinds of forms, which already get these errors from `validate`
    if (!this._injector.get(FORM_FIELD, null, { self: true, optional: true })) return;

    runInInjectionContext(this._injector, () => {
      const reportedErrors = transformedValue<unknown, ValidationErrors | null>(this.value as ModelSignal<unknown>, {
        parse: errors => ({ error: Object.entries(errors ?? {}).map(([kind, data]) => ({ ...data, kind })) }),
        format: () => null,
      });
      effect(() => {
        // reported errors are discarded when the value changes, so they have to be set again
        this.value();
        const errors = this._getParseErrors!();
        untracked(() => reportedErrors.set(errors));
      });
    });
  }

  private readonly _validatorFn: ValidatorFn = control => {
    this._lastErrors = this.validate(control);
    return this._lastErrors;
  };

  /** Validates the bound control again, but only if the errors reported by the component have changed. */
  protected _revalidate(options?: { emitEvent: boolean }): void {
    const control = this._validatedControl;
    // disabled controls do not have errors. They are validated by Angular when they get enabled
    if (!control || control.disabled) return;
    if (isEqual(this.validate(control), this._lastErrors)) return;
    control.updateValueAndValidity(options);
  }

  private _syncValidation(): void {
    const control = this._getBoundControl();
    if (control === this._validatedControl) {
      this._revalidate();
      return;
    }
    this._detachValidator();
    if (!control) return;

    this._validatedControl = control;
    control.addValidators(this._validatorFn);
    this._resetSub = control.events.subscribe(event => {
      if (!(event instanceof FormResetEvent) || event.source !== control) return;
      this._onControlReset();
      this._revalidate();
    });
    this._revalidate({ emitEvent: false });
  }
  private _detachValidator(): void {
    this._resetSub?.unsubscribe();
    const control = this._validatedControl;
    this._validatedControl = null;
    control?.removeValidators(this._validatorFn);
    if (this._lastErrors) {
      this._lastErrors = null;
      control?.updateValueAndValidity({ emitEvent: false });
    }
  }
  private _getBoundControl(): AbstractControl | null {
    // `self` prevents components used internally by other components from picking up the control of their parent
    const ngControl = this._injector.get(NgControl, null, { self: true, optional: true });
    let control: unknown = ngControl?.control;
    // on the first check, `formControlName` has not looked up its control yet
    if (!control && ngControl instanceof FormControlName) {
      control = ngControl.formDirective?.form?.get(ngControl.path);
    }
    // Signal Forms use an object which only pretends to be a control
    return control instanceof AbstractControl ? control : null;
  }

  readonly htmlId = input<string>(Random.id());
  readonly name = input<string>('');

  readonly _hasError = input<boolean | undefined, any>(undefined, {
    transform: v => coerceBooleanProperty(v),
    alias: 'hasError',
  });
  readonly hasError = computed<boolean>(
    () => this._hasError() ?? ((this.touched() || this.control.touched()) && (this.invalid() || this.control.invalid()))
  );

  ngOnDestroy(): void {
    this._destroyed = true;
    this._detachValidator();
    this.control.destroy();
  }
}
