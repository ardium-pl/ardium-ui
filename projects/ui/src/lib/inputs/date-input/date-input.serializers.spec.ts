import { DEFAULT_DATE_INPUT_DESERIALIZE_FN, DEFAULT_DATE_INPUT_SERIALIZE_FN } from './date-input.serializers';

describe('default date input parser', () => {
  const parse = (text: string) => DEFAULT_DATE_INPUT_DESERIALIZE_FN(text, new Date(2000, 0, 1));
  const currentYear = new Date().getFullYear();

  const valid: [string, Date][] = [
    ['12/06/2025', new Date(2025, 5, 12)],
    ['1/2/2025', new Date(2025, 1, 1)],
    ['12.06.2025', new Date(2025, 5, 12)],
    ['12-06-2025', new Date(2025, 5, 12)],
    [' 12 / 06 / 2025 ', new Date(2025, 5, 12)],
    ['2025-06-12', new Date(2025, 5, 12)],
    ['2025/6/12', new Date(2025, 5, 12)],
    ['2025-06-12T15:30:00', new Date(2025, 5, 12)],
    ['29/02/2024', new Date(2024, 1, 29)],
    ['12/06', new Date(currentYear, 5, 12)],
    ['2025', new Date(2025, 0, 1)],
  ];
  for (const [text, date] of valid) {
    it(`accepts "${text}"`, () => expect(parse(text)).toEqual(date));
  }

  const invalid = [
    '',
    'foo',
    'abc 12',
    '12abc/06/2025',
    '31/02/2025',
    '31.02.2025',
    '29/02/2025',
    '32/01/2025',
    '0/1/2025',
    '01/13/2025',
    '2025-13-45',
    '2025-02-31T10:00:00',
    '2025-06-12Tfoo',
    '12/06.2025',
    '12/06/25',
    '12/06/0025',
    '12/06/20255',
    '12',
    '1/2/3/4',
  ];
  for (const text of invalid) {
    it(`rejects "${text}"`, () => expect(parse(text)).toBeNull());
  }

  it('accepts text created by the default serializer', () => {
    const date = new Date(2025, 11, 31);
    expect(parse(DEFAULT_DATE_INPUT_SERIALIZE_FN(date))).toEqual(date);
  });
});
