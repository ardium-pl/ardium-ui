import { ValidationErrors } from '@angular/forms';
import { isDefined } from 'simple-bool';
import { ArdCalendarFilterFn } from '../../calendar/calendar.types';
import { Nullable } from '../../types/utility.types';
import { createDate, getDateComponents, getUTCDate } from '../utils/date.utils';

/**
 * Merges the given validation errors into one object. Returns `null` if there are none.
 */
export function mergeErrors(...errors: (ValidationErrors | null)[]): ValidationErrors | null {
  const merged: ValidationErrors = Object.assign({}, ...errors);
  return Object.keys(merged).length > 0 ? merged : null;
}

/**
 * Checks if all values are between `min` and `max`. The error keys and shapes match Angular's `Validators.min` and `Validators.max`.
 */
export function getMinMaxErrors(values: number[], min: Nullable<number>, max: Nullable<number>): ValidationErrors | null {
  const tooLow = values.find(v => isDefined(min) && v < min);
  const tooHigh = values.find(v => isDefined(max) && v > max);
  return mergeErrors(
    tooLow !== undefined ? { min: { min, actual: tooLow } } : null,
    tooHigh !== undefined ? { max: { max, actual: tooHigh } } : null
  );
}

/**
 * Checks if all values can be reached from `base` using full steps.
 */
export function getStepErrors(values: number[], step: number, base: number = 0): ValidationErrors | null {
  const misaligned = values.find(v => {
    const steps = (v - base) / step;
    // a small tolerance is needed because of the floating point arithmetic errors
    return Math.abs(steps - Math.round(steps)) > 1e-6;
  });
  return misaligned !== undefined ? { step: { step, actual: misaligned } } : null;
}

/**
 * Checks the length of a string or array. The error key and shape match Angular's `Validators.maxLength`.
 */
export function getMaxLengthErrors(value: unknown, maxLength: Nullable<number>): ValidationErrors | null {
  if (!isDefined(maxLength)) return null;
  if (typeof value !== 'string' && !Array.isArray(value)) return null;
  if (value.length <= maxLength) return null;
  return { maxlength: { requiredLength: maxLength, actualLength: value.length } };
}

export interface DateConstraints {
  /** Must be a UTC date. */
  min: Date | null;
  /** Must be a UTC date. */
  max: Date | null;
  /** Returns `true` for dates that cannot be selected. */
  filter: ArdCalendarFilterFn | null;
  /** Whether the validated dates are UTC dates. */
  UTC: boolean;
}

/**
 * Checks if all dates are between `min` and `max` and are not blocked by the filter. Ignores the time part of the dates.
 */
export function getDateErrors(dates: Date[], { min, max, filter, UTC }: DateConstraints): ValidationErrors | null {
  const days = dates.map(date => {
    const parts = getDateComponents(date, UTC);
    return {
      actual: date,
      asUTC: getUTCDate(parts.year, parts.month, parts.date),
      asSelectable: createDate(parts.year, parts.month, parts.date, UTC),
    };
  });
  // min and max are always in UTC, so they have to be converted to match the validated dates
  const toValueDate = (date: Date) => createDate(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate(), UTC);

  const tooEarly = min && days.find(day => day.asUTC < min);
  const tooLate = max && days.find(day => day.asUTC > max);
  const blocked = filter && days.find(day => filter(day.asSelectable));
  return mergeErrors(
    tooEarly ? { min: { min: toValueDate(min), actual: tooEarly.actual } } : null,
    tooLate ? { max: { max: toValueDate(max), actual: tooLate.actual } } : null,
    blocked ? { dateNotAllowed: { actual: blocked.actual } } : null
  );
}

/**
 * Checks both ends of a date range, as well as their order. An unfinished range has `to` set to `null`.
 */
export function getDateRangeErrors(range: { from: Date; to: Date | null }, constraints: DateConstraints): ValidationErrors | null {
  const { from, to } = range;
  return mergeErrors(
    getDateErrors(to ? [from, to] : [from], constraints),
    to ? null : { dateRangeIncomplete: { from } },
    to && from > to ? { dateRangeOrder: { from, to } } : null
  );
}
