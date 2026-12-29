import { computed, Directive, HostAttributeToken, HostBinding, inject, input, model, output } from '@angular/core';
import { AbstractControl, RequiredValidator, ValidationErrors, Validators } from '@angular/forms';
import { BooleanLike, coerceBooleanProperty } from '@ardium-pl/devkit';
import { _NgModelComponentBase, _ngModelComponentDefaults, _NgModelComponentDefaults } from './ngmodel-component';
import { ArdFormValueControl } from './utils/signal-forms';

export interface _BooleanComponentDefaults extends _NgModelComponentDefaults {
  reverseSelected: boolean;
}
export const _booleanComponentDefaults: _BooleanComponentDefaults = { ..._ngModelComponentDefaults, reverseSelected: false };

/**
 * Common code for components, which only operate on the "selected" state.
 */
@Directive()
export abstract class _BooleanComponentBase
  extends _NgModelComponentBase
  implements Omit<ArdFormValueControl<boolean>, 'disabled' | 'readonly'>
{
  protected override readonly _DEFAULTS!: _BooleanComponentDefaults;

  protected abstract readonly _componentId: string;
  protected abstract readonly _componentName: string;

  //! events
  /**
   * The event emitter responsible for firing `select` events. Fired when the `selected` state is set to true.
   */
  readonly selectEvent = output<void>({ alias: 'select' });
  /**
   * The event emitter responsible for firing `unselect` events. Fired when the `selected` state is set to false.
   */
  readonly unselectEvent = output<void>({ alias: 'unselect' });

  //! [(value)] two-way binding
  // can be set using a no-value argument
  /**
   * The selection state of the component.
   */
  readonly value = model<boolean>(false);

  protected _setValue(newValue: boolean): void {
    if (this.disabled() || this.readonly()) return;
    this.value.set(newValue);

    if (newValue) this.selectEvent.emit();
    else this.unselectEvent.emit();
  }

  @HostBinding('attr.selected')
  @HostBinding('class.ard-selected')
  get _selectedHostAttribute(): boolean {
    return this.valueAccountingForReverse();
  }

  /**
   * Coercible into a boolean. Useful for cases where the "selected" state is semantically reversed, e.g. "disabled".
   */
  readonly reverseSelected = input<boolean, BooleanLike>(false, { transform: v => coerceBooleanProperty(v) });

  /**
   * The "selected" state, accounting for the `reverseSelected` input.
   */
  readonly valueAccountingForReverse = computed<boolean>(() => (this.reverseSelected() ? !this.value() : this.value()));

  //! validation
  private readonly _requiredValidator = inject(RequiredValidator, { self: true, optional: true });
  // in some Angular versions, the form directives overwrite the static attribute with `false` during the first render
  private readonly _hasRequiredAttribute = coerceBooleanProperty(inject(new HostAttributeToken('required'), { optional: true }));

  /**
   * Returns an error if the `[required]` attribute is set and the component is not selected.
   */
  protected _getRequiredTrueErrors(value: boolean | null, control: AbstractControl): ValidationErrors | null {
    // Angular sets the `[required]` input also when the control uses `Validators.required`, which accepts `false`.
    // Only the attribute set in the template should require the component to be selected.
    const isRequired =
      this._hasRequiredAttribute ||
      (this._requiredValidator
        ? coerceBooleanProperty(this._requiredValidator.required)
        : this.required() && !control.hasValidator(Validators.required));
    const isSelected = this.reverseSelected() ? !value : !!value;
    return isRequired && !isSelected ? { required: true } : null;
  }

  /**
   * Toggles the selected state. Emits all appropriate events.
   */
  toggleSelected() {
    if (this.disabled() || this.readonly()) return;
    this._setValue(!this.value());
  }

  /**
   * Sets the state to "selected". Emits all appropriate events only if the state changes.
   */
  select() {
    if (this.disabled() || this.readonly()) return;
    this._setValue(true);
  }
  /**
   * Sets the state to "unselected". Emits all appropriate events only if the state changes.
   */
  unselect() {
    if (this.disabled() || this.readonly()) return;
    this._setValue(false);
  }
}
