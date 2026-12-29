import { isDateRange, PartialDateRange } from '../../calendar';
import { ArdDateInputDeserializeFn, ArdDateInputSerializeFn } from './date-input.types';

export const DEFAULT_DATE_INPUT_SERIALIZE_FN: ArdDateInputSerializeFn<Date> = (value: Date | null) => {
  if (value instanceof Date) {
    return `${value.getDate().toString().padStart(2, '0')}/${(value.getMonth() + 1)
      .toString()
      .padStart(2, '0')}/${value.getFullYear()}`;
  }
  return '';
};

export const DEFAULT_DATE_RANGE_INPUT_SERIALIZE_FN: ArdDateInputSerializeFn<PartialDateRange> = (value: PartialDateRange | null) => {
  if (isDateRange(value)) {
    const from = `${value.from.getDate().toString().padStart(2, '0')}/${(value.from.getMonth() + 1)
      .toString()
      .padStart(2, '0')}/${value.from.getFullYear()}`;
    const to = value.to
      ? `${value.to.getDate().toString().padStart(2, '0')}/${(value.to.getMonth() + 1)
          .toString()
          .padStart(2, '0')}/${value.to.getFullYear()}`
      : '';
    return `${from} – ${to}`;
  }
  return '';
};

/** Returns `null` if the given day does not exist, instead of moving to another date like the `Date` constructor does. */
function createExistingDate(year: number, month: number, day: number): Date | null {
  const date = new Date(year, month - 1, day);
  return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day ? date : null;
}

/**
 * Accepts the following formats, where the separator can be `/`, `.` or `-`:
 * - day/month/year, e.g. `31/12/2025`
 * - year/month/day, e.g. `2025-12-31`, also followed by the time part of an ISO string
 * - day/month, using the current year
 * - year, using January 1st
 *
 * Years must have 4 digits. Returns `null` for any other text and for dates that do not exist, e.g. `31/02/2025`.
 */
export const DEFAULT_DATE_INPUT_DESERIALIZE_FN: ArdDateInputDeserializeFn<Date> = (value: string): Date | null => {
  const text = value.trim();

  // case: ISO string with time
  if (/^\d{4}-\d{2}-\d{2}T/.test(text)) {
    const [year, month, day] = text.substring(0, 10).split('-').map(Number);
    const date = new Date(text);
    if (isNaN(date.getTime()) || !createExistingDate(year, month, day)) return null;
    date.setHours(0, 0, 0, 0);
    return date;
  }

  // case: only year provided
  if (/^\d{4}$/.test(text)) {
    return createExistingDate(Number(text), 1, 1);
  }

  // `\2` makes sure that both separators are the same
  const dayFirst = text.match(/^(\d{1,2})\s*([/.-])\s*(\d{1,2})(?:\s*\2\s*(\d{4}))?$/);
  if (dayFirst) {
    const [, day, , month, year] = dayFirst;
    return createExistingDate(year ? Number(year) : new Date().getFullYear(), Number(month), Number(day));
  }

  const yearFirst = text.match(/^(\d{4})\s*([/.-])\s*(\d{1,2})\s*\2\s*(\d{1,2})$/);
  if (yearFirst) {
    const [, year, , month, day] = yearFirst;
    return createExistingDate(Number(year), Number(month), Number(day));
  }

  // invalid format
  return null;
};
