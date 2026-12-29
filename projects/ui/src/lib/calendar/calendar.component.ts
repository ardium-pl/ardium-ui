import { ChangeDetectionStrategy, Component, computed, effect, Inject, model, untracked, ViewEncapsulation } from '@angular/core';
import { ValidationErrors } from '@angular/forms';
import { isDate, isDefined } from 'simple-bool';
import { getDateErrors } from '../_internal/validation/validation-errors';
import { ARD_FORM_FIELD_CONTROL } from '../form-field/form-field-child.token';
import { _AbstractCalendar } from './abstract-calendar';
import { ARD_CALENDAR_DEFAULTS, ArdCalendarDefaults } from './calendar.defaults';

@Component({
  standalone: false,
  selector: 'ard-calendar',
  templateUrl: './calendar.component.html',
  styleUrls: ['./calendar.component.scss'],
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [
    {
      provide: ARD_FORM_FIELD_CONTROL,
      useExisting: ArdiumCalendarComponent,
    },
  ],
})
export class ArdiumCalendarComponent extends _AbstractCalendar<Date> {
  readonly componentId = '200';
  readonly componentName = 'calendar';
  readonly isRangeSelector = false;

  constructor(@Inject(ARD_CALENDAR_DEFAULTS) defaults: ArdCalendarDefaults) {
    super(defaults);

    effect(() => {
      const v = this.selectionStart();
      if (!isDefined(v)) {
        return;
      }
      const currentValue = untracked(() => this.value());
      if (currentValue?.valueOf() === v.valueOf()) {
        return;
      }

      this.value.set(v);
    });
    effect(() => {
      const v = this.value();
      if (isDefined(v) && !(v instanceof Date)) {
        console.error(new Error(`ARD-NF2003: <ard-calendar> [value] expected a Date or null, got "${v}".`));
      }
    });
    effect(() => {
      const v = this.value();

      if (v?.valueOf() !== this.selectionStart()?.valueOf()) {
        //mutate value to fix hours
        if (this.UTC()) {
          v?.setUTCHours(0, 0, 0, 0);
        } else {
          v?.setHours(0, 0, 0, 0);
        }
        this.selectionStart.set(v);
      }
    });
  }

  readonly value = model<Date | null>(null);

  readonly endDate = computed<null>(() => null);

  //! validation
  protected override _getValidationErrors(value: any): ValidationErrors | null {
    return isDate(value) ? getDateErrors([value], this._getDateConstraints()) : null;
  }

  protected getValueForEmit(): Date | null {
    return this.value();
  }
}
