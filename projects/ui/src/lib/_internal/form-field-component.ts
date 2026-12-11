import { Directive, input } from '@angular/core';

import { BooleanLike, coerceBooleanProperty } from '@ardium-pl/devkit';
import { ArdFormFieldControl } from '../form-field/form-field-child.token';
import { _NgModelComponentBase, _NgModelComponentDefaults, _ngModelComponentDefaults } from './ngmodel-component';
import { ArdFormUiControl } from './utils/signal-forms';

export interface _FormFieldComponentDefaults extends _NgModelComponentDefaults {
  required: boolean | undefined;
}

export const _formFieldComponentDefaults: _FormFieldComponentDefaults = {
  ..._ngModelComponentDefaults,
  required: undefined,
};

/**
 * Common code for components which implement the ControlValueAccessor.
 */
@Directive()
export abstract class _FormFieldComponentBase
  extends _NgModelComponentBase
  implements ArdFormFieldControl, Omit<ArdFormUiControl<any>, 'disabled' | 'readonly'>
{
  protected override readonly _DEFAULTS!: _FormFieldComponentDefaults;

  // @ts-expect-error to keep typed transform, but adhere to the ArdFormFieldControl interface
  readonly required = input<boolean, BooleanLike>(false, {
    transform: v => coerceBooleanProperty(v),
  });

  readonly isSuccess = input<boolean, BooleanLike>(false, { transform: v => coerceBooleanProperty(v) });
}
