import { Component, provideZoneChangeDetection, signal, VERSION } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl, FormGroup, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import 'first-last';
import { form, FormField } from '@angular/forms/signals';
import { By } from '@angular/platform-browser';
import { ArdiumCalendarModule, ArdiumRangeCalendarModule, DateRange, PartialDateRange } from '../../calendar';
import { ArdiumCheckboxModule } from '../../checkbox';
import { ArdiumCheckboxListModule } from '../../checkbox-list';
import { ArdiumFileDropAreaModule } from '../../file-inputs/file-drop-area';
import { ArdiumFileInputModule } from '../../file-inputs/file-input';
import { ArdiumAutocompleteInputModule } from '../../inputs/autocomplete-input';
import {
  ArdiumDateInputModule,
  ArdiumDateRangeInputModule,
  ArdiumMultipageDateRangeInputModule,
} from '../../inputs/date-input';
import { ArdiumDigitInputModule } from '../../inputs/digit-input';
import { ArdiumHexInputModule } from '../../inputs/hex-input';
import { ArdiumInputModule } from '../../inputs/input';
import { ArdiumNumberInputModule } from '../../inputs/number-input';
import { ArdiumSegmentModule } from '../../segment';
import { ArdiumSelectModule } from '../../select';
import { ArdiumSlideToggleModule } from '../../slide-toggle';
import { ArdiumRangeSliderModule, ArdiumSliderModule } from '../../slider';
import { ArdiumRatingInputModule } from '../../star/rating-input';

const MODULES = [
  ReactiveFormsModule,
  FormsModule,
  FormField,
  ArdiumCalendarModule,
  ArdiumRangeCalendarModule,
  ArdiumCheckboxModule,
  ArdiumCheckboxListModule,
  ArdiumFileDropAreaModule,
  ArdiumFileInputModule,
  ArdiumAutocompleteInputModule,
  ArdiumDateInputModule,
  ArdiumDateRangeInputModule,
  ArdiumMultipageDateRangeInputModule,
  ArdiumDigitInputModule,
  ArdiumHexInputModule,
  ArdiumInputModule,
  ArdiumNumberInputModule,
  ArdiumSegmentModule,
  ArdiumSelectModule,
  ArdiumSlideToggleModule,
  ArdiumRangeSliderModule,
  ArdiumSliderModule,
  ArdiumRatingInputModule,
];

@Component({ imports: MODULES, template: '' })
class HostComponent {
  control = new FormControl<any>(null);
  readonly form = new FormGroup<any>({});
  readonly a = signal<any>(undefined);
  readonly b = signal<any>(undefined);
  readonly visible = signal(true);
  model: any = null;
  readonly signalForm = form(signal<number | null>(5));
  readonly anyForm: any = form(signal<any>(null));
  readonly blockSundays = (date: Date) => date.getDay() === 0;
  readonly options = ['x', 'y', 'z'];
}

interface Setup {
  fixture: ComponentFixture<HostComponent>;
  host: HostComponent;
  control: FormControl<any>;
  cmp: any;
  el: HTMLElement;
}

async function setup(template: string, value: any = null, props: { a?: any; b?: any } = {}): Promise<Setup> {
  TestBed.configureTestingModule({ providers: [provideZoneChangeDetection()] });
  TestBed.overrideComponent(HostComponent, { set: { template } });
  const fixture = TestBed.createComponent(HostComponent);
  const host = fixture.componentInstance;
  host.control = new FormControl<any>(value);
  host.form.addControl('field', host.control);
  host.a.set(props.a);
  host.b.set(props.b);
  // autoDetect makes the tests go through the real change detection, including the "expression changed" check
  fixture.autoDetectChanges();
  await fixture.whenStable();
  const debugEl = fixture.debugElement.query(By.css('.field'));
  return { fixture, host, control: host.control, cmp: debugEl?.componentInstance, el: debugEl?.nativeElement };
}
async function set({ fixture, control }: Setup, value: any): Promise<void> {
  control.setValue(value);
  await fixture.whenStable();
}
/** Errors right after a programmatic change, before the component had a chance to react. */
function errorsFor(control: FormControl<any>, value: any) {
  control.setValue(value);
  return control.errors;
}
function file(name: string, size: number, type = 'text/plain'): File {
  return new File([new Uint8Array(size)], name, { type });
}
const day = (d: number) => new Date(2025, 5, d); // June 2025. The 1st, 8th, 15th, 22nd and 29th are Sundays

describe('component validators', () => {
  let consoleError: jasmine.Spy;
  beforeEach(() => {
    consoleError = spyOn(console, 'error').and.callThrough();
  });
  afterEach(() => {
    const messages = consoleError.calls.allArgs().map(args => String(args[0]));
    expect(messages.filter(m => m.includes('NG0'))).toEqual([]);
  });

  describe('attaching to controls', () => {
    const NUMBER = `<ard-number-input class="field" [min]="a()" [max]="b()"`;

    it('works with [formControl], with the errors visible in the parent template', async () => {
      const s = await setup(`<i>{{ control.valid }}</i>${NUMBER} [formControl]="control" /><b>{{ control.invalid }}</b>`, 20, { a: 1, b: 100 });
      expect(s.control.errors).toBeNull();
      await set(s, 200);
      expect(s.control.errors).toEqual({ max: { max: 100, actual: 200 } });
      expect(s.fixture.nativeElement.querySelector('b').textContent).toBe('true');
    });
    it('is already invalid after the first render', async () => {
      const s = await setup(`${NUMBER} [formControl]="control" /><b>{{ control.invalid }}</b>`, 200, { a: 1, b: 100 });
      expect(s.control.errors).toEqual({ max: { max: 100, actual: 200 } });
      expect(s.fixture.nativeElement.querySelector('b').textContent).toBe('true');
    });
    it('works with formControlName', async () => {
      const s = await setup(`<form [formGroup]="form">${NUMBER} formControlName="field" /><b>{{ form.invalid }}</b></form>`, 200, { b: 100 });
      expect(s.control.errors).toEqual({ max: { max: 100, actual: 200 } });
      expect(s.host.form.invalid).toBeTrue();
      expect(s.fixture.nativeElement.querySelector('b').textContent).toBe('true');
    });
    it('works with ngModel', async () => {
      const s = await setup(`${NUMBER} [(ngModel)]="model" #m="ngModel" /><b>{{ m.control.errors?.['max']?.actual }}</b>`, null, { b: 100 });
      s.host.model = 200;
      s.fixture.changeDetectorRef.markForCheck();
      await s.fixture.whenStable();
      expect(s.fixture.nativeElement.querySelector('b').textContent).toBe('200');
    });
    it('keeps the validators defined on the control', async () => {
      const s = await setup(`${NUMBER} [formControl]="control" />`, 20, { b: 100 });
      s.control.addValidators(Validators.required);
      expect(errorsFor(s.control, null)).toEqual({ required: true });
      expect(errorsFor(s.control, 101)).toEqual({ max: { max: 100, actual: 101 } });
    });
    it('revalidates when limits change, emitting only if the errors change', async () => {
      const s = await setup(`${NUMBER} [formControl]="control" />`, 20, { b: 100 });
      const emitted: any[] = [];
      s.control.valueChanges.subscribe(v => emitted.push(v));
      s.host.b.set(50);
      await s.fixture.whenStable();
      expect(emitted).toEqual([]);
      s.host.b.set(10);
      await s.fixture.whenStable();
      expect(s.control.errors).toEqual({ max: { max: 10, actual: 20 } });
      expect(emitted.length).toBe(1);
      await s.fixture.whenStable();
      s.host.b.set(100);
      await s.fixture.whenStable();
      expect(s.control.errors).toBeNull();
      expect(emitted.length).toBe(2);
    });
    it('emits one value change per change', async () => {
      const s = await setup(`${NUMBER} [formControl]="control" />`, 20, { b: 100 });
      let count = 0;
      s.control.valueChanges.subscribe(() => count++);
      await set(s, 200);
      expect(count).toBe(1);
    });
    it('does not touch disabled controls and validates them once enabled', async () => {
      const s = await setup(`${NUMBER} [formControl]="control" />`, 20, { b: 100 });
      s.control.disable();
      let count = 0;
      s.control.valueChanges.subscribe(() => count++);
      s.host.b.set(10);
      await s.fixture.whenStable();
      expect(count).toBe(0);
      expect(s.control.errors).toBeNull();
      s.control.enable();
      expect(s.control.errors).toEqual({ max: { max: 10, actual: 20 } });
    });
    it('follows the control when it is replaced', async () => {
      const s = await setup(`${NUMBER} [formControl]="control" />`, 200, { b: 100 });
      const old = s.control;
      s.host.control = new FormControl(300);
      s.fixture.changeDetectorRef.markForCheck();
      await s.fixture.whenStable();
      expect(old.errors).toBeNull();
      expect(s.host.control.errors).toEqual({ max: { max: 100, actual: 300 } });
      expect(errorsFor(old, 400)).toBeNull();
    });
    it('removes its errors when destroyed', async () => {
      const s = await setup(`@if (visible()) {${NUMBER} [formControl]="control" />}`, 200, { b: 100 });
      expect(s.control.invalid).toBeTrue();
      s.host.visible.set(false);
      await s.fixture.whenStable();
      expect(s.control.errors).toBeNull();
      expect(errorsFor(s.control, 400)).toBeNull();
    });
    it('does not interfere with Signal Forms', async () => {
      const s = await setup(`<ard-number-input class="field" [formField]="signalForm" /><b>{{ signalForm().value() }}</b>`);
      s.cmp.value.set(7);
      await s.fixture.whenStable();
      expect(s.host.signalForm().value()).toBe(7);
      expect(s.host.signalForm().valid()).toBeTrue();
    });
    it('works without a form', async () => {
      const s = await setup(`${NUMBER} [value]="200" />`, null, { b: 100 });
      expect(s.cmp.value()).toBe(200);
    });
  });

  describe('number input', () => {
    it('checks min and max', async () => {
      const s = await setup('<ard-number-input class="field" min="1" max="5" [formControl]="control" />', 3);
      expect(errorsFor(s.control, 0)).toEqual({ min: { min: 1, actual: 0 } });
      expect(errorsFor(s.control, 6)).toEqual({ max: { max: 5, actual: 6 } });
      expect(errorsFor(s.control, null)).toBeNull();
    });
    it('is valid without limits', async () => {
      const s = await setup('<ard-number-input class="field" [formControl]="control" />', -1e9);
      expect(s.control.errors).toBeNull();
    });
  });

  for (const tag of ['ard-checkbox', 'ard-slide-toggle']) {
    describe(tag, () => {
      it('must be selected when required', async () => {
        const s = await setup(`<${tag} class="field" required [formControl]="control" />`, false);
        expect(s.control.errors).toEqual({ required: true });
        await set(s, true);
        expect(s.control.errors).toBeNull();
      });
      it('must be selected when [required] is true from the start', async () => {
        if (Number(VERSION.major) === 22 && Number(VERSION.minor) < 3) {
          pending('Angular below 22.3 overwrites the initial value of [required] with false');
        }
        const s = await setup(`<${tag} class="field" [required]="a()" [formControl]="control" />`, false, { a: true });
        expect(s.control.errors).toEqual({ required: true });
      });
      it('reacts to [required]', async () => {
        const s = await setup(`<${tag} class="field" [required]="a()" [formControl]="control" />`, false, { a: false });
        expect(s.control.errors).toBeNull();
        s.host.a.set(true);
        await s.fixture.whenStable();
        expect(s.control.errors).toEqual({ required: true });
      });
      it('does not make Validators.required reject false', async () => {
        const s = await setup(`<${tag} class="field" [formControl]="control" />`, false);
        s.control.addValidators(Validators.required);
        await set(s, false);
        expect(s.control.errors).toBeNull();
      });
      it('accounts for [reverseSelected]', async () => {
        const s = await setup(`<${tag} class="field" required reverseSelected [formControl]="control" />`, true);
        expect(s.control.errors).toEqual({ required: true });
        expect(errorsFor(s.control, false)).toBeNull();
      });
    });
  }

  describe('text inputs', () => {
    for (const tag of ['ard-input', 'ard-autocomplete-input']) {
      it(`${tag} checks maxLength`, async () => {
        const s = await setup(`<${tag} class="field" [maxLength]="a()" [formControl]="control" />`, '', { a: 3 });
        expect(s.control.errors).toBeNull();
        expect(errorsFor(s.control, 'abcd')).toEqual({ maxlength: { requiredLength: 3, actualLength: 4 } });
        expect(errorsFor(s.control, 'abc')).toBeNull();
      });
    }
    it('hex input checks characters and maxDigits', async () => {
      const s = await setup('<ard-hex-input class="field" maxDigits="4" [formControl]="control" />');
      expect(errorsFor(s.control, 'aF09')).toBeNull();
      expect(errorsFor(s.control, 'xy')).toEqual({ hex: { actualValue: 'xy' } });
      expect(errorsFor(s.control, 'abcde')).toEqual({ maxlength: { requiredLength: 4, actualLength: 5 } });
      expect(errorsFor(s.control, null)).toBeNull();
    });
  });

  it('rating input checks the range and whole numbers', async () => {
    const s = await setup('<ard-rating-input class="field" max="5" [formControl]="control" />', 5);
    expect(s.control.errors).toBeNull();
    expect(errorsFor(s.control, 6)).toEqual({ max: { max: 5, actual: 6 } });
    expect(errorsFor(s.control, -1)).toEqual({ min: { min: 0, actual: -1 } });
    expect(errorsFor(s.control, 2.5)).toEqual({ step: { step: 1, actual: 2.5 } });
    expect(errorsFor(s.control, null)).toBeNull();
  });

  describe('selection lists', () => {
    const tags: Record<string, string> = {
      'ard-select': 'multiselectable',
      'ard-segment': 'multiselectable',
      'ard-checkbox-list': '',
    };
    for (const tag in tags) {
      it(`${tag} checks maxLength`, async () => {
        const s = await setup(
          `<${tag} class="field" ${tags[tag]} [options]="options" [maxLength]="a()" [formControl]="control" />`,
          ['x', 'y'],
          { a: 2 }
        );
        expect(s.control.errors).toBeNull();
        expect(errorsFor(s.control, ['x', 'y', 'z'])).toEqual({ maxlength: { requiredLength: 2, actualLength: 3 } });
        await set(s, ['x', 'y']);
        s.host.a.set(1);
        await s.fixture.whenStable();
        expect(s.control.errors).toEqual({ maxlength: { requiredLength: 1, actualLength: 2 } });
      });
    }
    it('single select has no limit', async () => {
      const s = await setup('<ard-select class="field" [options]="options" [maxLength]="1" [formControl]="control" />', 'x');
      expect(s.control.errors).toBeNull();
    });
  });

  describe('sliders', () => {
    it('slider checks min, max and step', async () => {
      const s = await setup('<ard-slider class="field" min="0" max="1" step="0.1" [formControl]="control" />', 0.5);
      for (let i = 0; i <= 10; i++) {
        expect(errorsFor(s.control, i * 0.1)).toBeNull();
      }
      expect(errorsFor(s.control, 2)).toEqual({ max: { max: 1, actual: 2 } });
      expect(errorsFor(s.control, -1)).toEqual({ min: { min: 0, actual: -1 } });
      expect(errorsFor(s.control, 0.25)).toEqual({ step: { step: 0.1, actual: 0.25 } });
    });
    it('slider counts steps from min', async () => {
      const s = await setup('<ard-slider class="field" min="1" max="10" step="3" [formControl]="control" />', 4);
      expect(errorsFor(s.control, 7)).toBeNull();
      expect(errorsFor(s.control, 6)).toEqual({ step: { step: 3, actual: 6 } });
    });
    it('slider never exceeds max by itself', async () => {
      const s = await setup('<ard-slider class="field" min="0" max="11" step="3" [formControl]="control" />', 11);
      expect(s.control.value).toBe(9);
      s.cmp.decrement();
      s.cmp.increment(5);
      await s.fixture.whenStable();
      expect(s.control.value).toBe(9);
      expect(s.control.errors).toBeNull();
    });
    it('slider is valid at every step it can reach', async () => {
      for (const [max, step] of [[0.3, 0.1], [1, 0.1], [0.7, 0.07], [100, 7]]) {
        const s = await setup('<ard-slider class="field" min="0" [max]="a()" [step]="b()" [formControl]="control" />', 0, {
          a: max,
          b: step,
        });
        for (let i = 0; i <= max / step + 1; i++) {
          expect(s.control.errors).toBeNull();
          s.cmp.increment();
          await s.fixture.whenStable();
        }
        expect(s.control.value).toBeLessThanOrEqual(max);
        expect(s.control.value).toBeGreaterThan(max - step);
        s.fixture.destroy();
        TestBed.resetTestingModule();
      }
    });
    it('range slider checks both ends and the distance', async () => {
      const s = await setup(
        '<ard-range-slider class="field" min="0" max="100" step="5" minimumDistance="2" [formControl]="control" />',
        { from: 10, to: 20 }
      );
      expect(s.control.errors).toBeNull();
      expect(errorsFor(s.control, { from: 10, to: 15 })).toEqual({ minimumDistance: { requiredDistance: 10, actualDistance: 5 } });
      expect(errorsFor(s.control, { from: -5, to: 105 })).toEqual({
        min: { min: 0, actual: -5 },
        max: { max: 100, actual: 105 },
      });
      expect(errorsFor(s.control, { from: 10, to: 42 })).toEqual({ step: { step: 5, actual: 42 } });
    });
  });

  describe('digit input', () => {
    const fields = (s: Setup) => Array.from(s.el.querySelectorAll<HTMLInputElement>('.ard-digit-input__input'));
    async function type(s: Setup, index: number, char: string) {
      const input = fields(s)[index];
      input.value = char;
      input.dispatchEvent(new Event('input', { bubbles: true }));
      await s.fixture.whenStable();
    }
    it('is valid when empty', async () => {
      const s = await setup('<ard-digit-input class="field" [config]="4" [formControl]="control" />');
      expect(s.control.errors).toBeNull();
    });
    it('checks if the code is complete', async () => {
      const s = await setup('<ard-digit-input class="field" [config]="4" [formControl]="control" />', '1234');
      expect(s.control.errors).toBeNull();
      await type(s, 1, '');
      expect(s.control.errors).toEqual({ incompleteCode: { requiredLength: 4, actualLength: 3 } });
      await type(s, 1, '7');
      expect(s.control.value).toBe('1734');
      expect(s.control.errors).toBeNull();
    });
    it('checks if the code is complete with outputOnFinish', async () => {
      const s = await setup('<ard-digit-input class="field" [config]="2" outputOnFinish [formControl]="control" />');
      await type(s, 0, '1');
      expect(s.control.value).toBeNull();
      expect(s.control.errors).toEqual({ incompleteCode: { requiredLength: 2, actualLength: 1 } });
      await type(s, 1, '2');
      expect(s.control.value).toBe('12');
      expect(s.control.errors).toBeNull();
      await type(s, 1, '');
      expect(s.control.value).toBe('12');
      expect(s.control.errors).toEqual({ incompleteCode: { requiredLength: 2, actualLength: 1 } });
      expect(errorsFor(s.control, '34')).toBeNull();
      await s.fixture.whenStable();
      expect(s.control.errors).toBeNull();
    });
    it('checks if the characters are allowed', async () => {
      const s = await setup('<ard-digit-input class="field" [config]="a()" [formControl]="control" />', '1-2', {
        a: ['number', { static: '-' }, 'number'],
      });
      expect(s.control.errors).toBeNull();
      expect(errorsFor(s.control, '1-a')).toEqual({ invalidCharacters: { actualValue: '1-a', invalidIndexes: [2] } });
    });
  });

  describe('file inputs', () => {
    async function select(s: Setup, ...files: File[]) {
      const input: HTMLInputElement = s.el.querySelector('input[type=file]')!;
      const data = new DataTransfer();
      files.forEach(f => data.items.add(f));
      input.files = data.files;
      input.dispatchEvent(new Event('change', { bubbles: true }));
      await s.fixture.whenStable();
    }
    for (const tag of ['ard-file-input', 'ard-file-drop-area']) {
      const TEMPLATE = `<${tag} class="field" multiple maxLength="2" maxFileSizeBytes="10" accept=".txt" [formControl]="control" />`;
      it(`${tag} reports rejected files`, async () => {
        const s = await setup(TEMPLATE);
        expect(s.control.errors).toBeNull();
        await select(s, file('a.txt', 11));
        expect(s.control.value).toBeNull();
        expect(s.control.errors).toEqual({ fileMaxSize: { requiredMaxSize: 10, actualSizes: [11] } });
        await select(s, file('a.png', 1));
        expect(s.control.errors).toEqual({ fileType: { accept: '.txt', invalidFiles: ['a.png'] } });
        await select(s, file('a.txt', 1), file('b.txt', 1), file('c.txt', 1));
        expect(s.control.value.length).toBe(2);
        expect(s.control.errors).toEqual({ maxlength: { requiredLength: 2, actualLength: 3 } });
        await select(s, file('a.txt', 1));
        expect(s.control.errors).toBeNull();
      });
      it(`${tag} checks files set programmatically`, async () => {
        const s = await setup(TEMPLATE);
        expect(errorsFor(s.control, [file('a.txt', 1)])).toBeNull();
        expect(errorsFor(s.control, [file('a.txt', 50)])).toEqual({ fileMaxSize: { requiredMaxSize: 10, actualSizes: [50] } });
      });
      it(`${tag} forgets rejected files after a reset, a cancel or a new value`, async () => {
        const s = await setup(TEMPLATE);
        await select(s, file('a.png', 1));
        expect(s.control.invalid).toBeTrue();
        s.control.reset();
        expect(s.control.errors).toBeNull();

        await select(s, file('a.png', 1));
        expect(s.control.invalid).toBeTrue();
        s.el.querySelector('input[type=file]')!.dispatchEvent(new Event('cancel', { bubbles: true }));
        await s.fixture.whenStable();
        expect(s.control.errors).toBeNull();

        await select(s, file('a.png', 1));
        expect(s.control.invalid).toBeTrue();
        expect(errorsFor(s.control, [file('a.txt', 1)])).toBeNull();
        await s.fixture.whenStable();
        await set(s, null);
        expect(s.control.errors).toBeNull();
      });
    }
    it('ard-file-input accepts MIME types in [accept]', async () => {
      const s = await setup('<ard-file-input class="field" accept="image/*" [formControl]="control" />');
      await select(s, file('a.png', 1, 'image/png'));
      expect(s.control.value.name).toBe('a.png');
      expect(s.control.errors).toBeNull();
      await select(s, file('a.txt', 1));
      expect(s.control.errors).toEqual({ fileType: { accept: 'image/*', invalidFiles: ['a.txt'] } });
    });
    it('ard-file-input can be cleared after rejecting a file', async () => {
      const s = await setup('<ard-file-input class="field" clearable accept=".txt" [formControl]="control" />');
      await select(s, file('a.png', 1));
      expect(s.cmp.shouldShowClearButton()).toBeTrue();
      s.cmp.clear();
      expect(s.control.errors).toBeNull();
    });
  });

  describe('date input', () => {
    const TEMPLATE = '<ard-date-input class="field" [min]="a()" [max]="b()" [filter]="blockSundays" [formControl]="control" />';
    async function type(s: Setup, text: string) {
      s.cmp.onDateInputFocus(new FocusEvent('focus'));
      await s.fixture.whenStable();
      const input: HTMLInputElement = s.el.querySelector('input')!;
      input.value = text;
      input.dispatchEvent(new Event('input', { bubbles: true }));
      input.dispatchEvent(new FocusEvent('blur'));
      await s.fixture.whenStable();
    }
    it('checks min, max and filter', async () => {
      const s = await setup(TEMPLATE, day(12), { a: day(10), b: day(20) });
      expect(s.control.errors).toBeNull();
      expect(errorsFor(s.control, day(10))).toBeNull();
      expect(errorsFor(s.control, new Date(2025, 5, 20, 23, 59))).toBeNull();
      expect(errorsFor(s.control, day(9))).toEqual({ min: { min: day(10), actual: day(9) } });
      expect(errorsFor(s.control, day(21))).toEqual({ max: { max: day(20), actual: day(21) } });
      expect(errorsFor(s.control, day(15))).toEqual({ dateNotAllowed: { actual: day(15) } });
      expect(errorsFor(s.control, null)).toBeNull();
    });
    it('checks UTC dates', async () => {
      const s = await setup(TEMPLATE.replace('class', 'UTC class'), null, { a: day(10), b: day(20) });
      expect(errorsFor(s.control, new Date(Date.UTC(2025, 5, 10)))).toBeNull();
      const actual = new Date(Date.UTC(2025, 5, 9));
      expect(errorsFor(s.control, actual)).toEqual({ min: { min: new Date(Date.UTC(2025, 5, 10)), actual } });
    });
    it('reports text that is not a date', async () => {
      const s = await setup(TEMPLATE);
      await type(s, 'foo');
      expect(s.control.value).toBeNull();
      expect(s.control.errors).toEqual({ invalidDate: { actualText: 'foo' } });
      await type(s, '');
      expect(s.control.errors).toBeNull();
    });
    it('reports text that is not a date when it replaces a date', async () => {
      const s = await setup(TEMPLATE, day(12));
      await type(s, 'foo');
      expect(s.control.value).toBeNull();
      expect(s.control.errors).toEqual({ invalidDate: { actualText: 'foo' } });
    });
    it('forgets the text after a reset or a new value', async () => {
      const s = await setup(TEMPLATE);
      await type(s, 'foo');
      s.control.reset();
      expect(s.control.errors).toBeNull();
      await s.fixture.whenStable();
      expect(s.cmp.dateInputValue()).toBe('');

      await type(s, 'foo');
      await set(s, day(12));
      expect(s.control.errors).toBeNull();
      await set(s, null);
      expect(s.control.errors).toBeNull();
    });
    it('checks typed dates against the filter', async () => {
      const s = await setup(TEMPLATE);
      s.cmp.partialValue.set(day(15));
      await s.fixture.whenStable();
      expect(s.control.errors).toEqual({ dateNotAllowed: { actual: day(15) } });
    });
  });

  for (const tag of ['ard-date-range-input', 'ard-multipage-date-range-input']) {
    describe(tag, () => {
      const TEMPLATE = `<${tag} class="field" [min]="a()" [max]="b()" [filter]="blockSundays" [formControl]="control" />`;
      it('checks both ends and their order', async () => {
        const s = await setup(TEMPLATE, new DateRange(day(10), day(20)), { a: day(10), b: day(20) });
        expect(s.control.errors).toBeNull();
        expect(errorsFor(s.control, new DateRange(day(9), day(21)))).toEqual({
          min: { min: day(10), actual: day(9) },
          max: { max: day(20), actual: day(21) },
        });
        expect(errorsFor(s.control, new DateRange(day(12), day(15)))).toEqual({ dateNotAllowed: { actual: day(15) } });
        expect(errorsFor(s.control, new DateRange(day(13), day(12)))).toEqual({ dateRangeOrder: { from: day(13), to: day(12) } });
        expect(errorsFor(s.control, null)).toBeNull();
      });
      it('reports a range with only the start selected', async () => {
        const s = await setup(TEMPLATE);
        s.cmp.onCalendarSelectedChange(new PartialDateRange(day(12), null));
        await s.fixture.whenStable();
        expect(s.control.value).toBeNull();
        expect(s.control.errors).toEqual({ dateRangeIncomplete: { from: day(12) } });
        s.cmp.onCalendarSelectedChange(new PartialDateRange(day(12), day(13)));
        await s.fixture.whenStable();
        expect(s.control.value).toEqual(new DateRange(day(12), day(13)));
        expect(s.control.errors).toBeNull();
      });
      it('discards an unfinished range after a reset', async () => {
        const s = await setup(TEMPLATE);
        s.cmp.onCalendarSelectedChange(new PartialDateRange(day(12), null));
        await s.fixture.whenStable();
        expect(s.control.invalid).toBeTrue();
        s.control.reset();
        await s.fixture.whenStable();
        expect(s.control.errors).toBeNull();
      });
    });
  }

  it('calendar checks min, max and filter', async () => {
    const s = await setup(
      '<ard-calendar class="field" [min]="a()" [max]="b()" [filter]="blockSundays" [formControl]="control" />',
      day(12),
      { a: day(10), b: day(20) }
    );
    expect(s.control.errors).toBeNull();
    expect(errorsFor(s.control, day(9))).toEqual({ min: { min: day(10), actual: day(9) } });
    expect(errorsFor(s.control, day(21))).toEqual({ max: { max: day(20), actual: day(21) } });
    expect(errorsFor(s.control, day(15))).toEqual({ dateNotAllowed: { actual: day(15) } });
  });
  it('range calendar checks both ends and a missing end', async () => {
    const s = await setup('<ard-range-calendar class="field" [min]="a()" [formControl]="control" />', new DateRange(day(11), day(12)), {
      a: day(10),
    });
    expect(s.control.errors).toBeNull();
    expect(errorsFor(s.control, new DateRange(day(9), day(12)))).toEqual({ min: { min: day(10), actual: day(9) } });
    await set(s, null);
    s.cmp.selectionStart.set(day(12));
    await s.fixture.whenStable();
    expect(s.control.errors).toEqual({ dateRangeIncomplete: { from: day(12) } });
    s.cmp.selectionEnd.set(day(13));
    await s.fixture.whenStable();
    expect(s.control.errors).toBeNull();
  });

  describe('parse errors in Signal Forms', () => {
    // names of the errors in the field, together with their data
    const errors = (s: Setup) =>
      s.host.anyForm().errors().map(({ fieldTree, formField, ...error }: any) => error);

    async function selectFiles(s: Setup, ...files: File[]) {
      const input: HTMLInputElement = s.el.querySelector('input[type=file]')!;
      const data = new DataTransfer();
      files.forEach(f => data.items.add(f));
      input.files = data.files;
      input.dispatchEvent(new Event('change', { bubbles: true }));
      await s.fixture.whenStable();
    }
    async function typeDate(s: Setup, text: string) {
      s.cmp.onDateInputFocus(new FocusEvent('focus'));
      await s.fixture.whenStable();
      const input: HTMLInputElement = s.el.querySelector('input')!;
      input.value = text;
      input.dispatchEvent(new Event('input', { bubbles: true }));
      input.dispatchEvent(new FocusEvent('blur'));
      await s.fixture.whenStable();
    }
    async function typeDigit(s: Setup, index: number, char: string) {
      const input = s.el.querySelectorAll<HTMLInputElement>('.ard-digit-input__input')[index];
      input.value = char;
      input.dispatchEvent(new Event('input', { bubbles: true }));
      await s.fixture.whenStable();
    }

    it('date input reports text that is not a date', async () => {
      const s = await setup('<ard-date-input class="field" [formField]="anyForm" /><b>{{ anyForm().valid() }}</b>');
      expect(errors(s)).toEqual([]);
      await typeDate(s, 'foo');
      expect(errors(s)).toEqual([{ kind: 'invalidDate', actualText: 'foo' }]);
      expect(s.fixture.nativeElement.querySelector('b').textContent).toBe('false');
      s.host.anyForm().value.set(day(12));
      await s.fixture.whenStable();
      expect(errors(s)).toEqual([]);
      // also when the invalid text replaces a date
      await typeDate(s, 'bar');
      expect(s.host.anyForm().value()).toBeNull();
      expect(errors(s)).toEqual([{ kind: 'invalidDate', actualText: 'bar' }]);
      s.host.anyForm().reset();
      await s.fixture.whenStable();
      expect(errors(s)).toEqual([]);
      expect(s.cmp.dateInputValue()).toBe('');
      await typeDate(s, 'bar');
      expect(errors(s).length).toBe(1);
    });
    it('does not report limits, which belong to the schema', async () => {
      const s = await setup('<ard-calendar class="field" [formField]="anyForm" [filter]="blockSundays" />');
      s.host.anyForm().value.set(day(15));
      await s.fixture.whenStable();
      expect(errors(s)).toEqual([]);
    });
    for (const tag of ['ard-file-input', 'ard-file-drop-area']) {
      it(`${tag} reports rejected files`, async () => {
        const s = await setup(`<${tag} class="field" multiple accept=".txt" maxFileSizeBytes="10" [formField]="anyForm" />`);
        await selectFiles(s, file('a.png', 1), file('b.txt', 11));
        expect(s.host.anyForm().value()).toBeNull();
        expect(errors(s)).toEqual([
          { kind: 'fileMaxSize', requiredMaxSize: 10, actualSizes: [11] },
          { kind: 'fileType', accept: '.txt', invalidFiles: ['a.png'] },
        ]);
        // a valid file does not hide the rejected one
        await selectFiles(s, file('a.txt', 1), file('a.png', 1));
        expect(s.host.anyForm().value().length).toBe(1);
        expect(errors(s)).toEqual([{ kind: 'fileType', accept: '.txt', invalidFiles: ['a.png'] }]);
        await selectFiles(s, file('a.txt', 1));
        expect(errors(s)).toEqual([]);
        await selectFiles(s, file('a.png', 1));
        s.host.anyForm().reset();
        await s.fixture.whenStable();
        expect(errors(s)).toEqual([]);
      });
    }
    for (const tag of ['ard-date-range-input', 'ard-multipage-date-range-input']) {
      it(`${tag} reports a range with only the start selected`, async () => {
        const s = await setup(`<${tag} class="field" [formField]="anyForm" />`);
        s.cmp.onCalendarSelectedChange(new PartialDateRange(day(12), null));
        await s.fixture.whenStable();
        expect(errors(s)).toEqual([{ kind: 'dateRangeIncomplete', from: day(12) }]);
        s.cmp.onCalendarSelectedChange(new PartialDateRange(day(12), day(13)));
        await s.fixture.whenStable();
        expect(s.host.anyForm().value()).toEqual(new DateRange(day(12), day(13)));
        expect(errors(s)).toEqual([]);
        s.host.anyForm().value.set(null);
        await s.fixture.whenStable();
        s.cmp.onCalendarSelectedChange(new PartialDateRange(day(12), null));
        await s.fixture.whenStable();
        expect(errors(s).length).toBe(1);
        s.host.anyForm().reset();
        await s.fixture.whenStable();
        expect(errors(s)).toEqual([]);
      });
    }
    it('digit input reports an unfinished code', async () => {
      const s = await setup('<ard-digit-input class="field" [config]="2" outputOnFinish [formField]="anyForm" />');
      expect(errors(s)).toEqual([]);
      const unfinished = [{ kind: 'incompleteCode', requiredLength: 2, actualLength: 1 }];
      await typeDigit(s, 0, '1');
      expect(errors(s)).toEqual(unfinished);
      await typeDigit(s, 1, '2');
      expect(s.host.anyForm().value()).toBe('12');
      expect(errors(s)).toEqual([]);
      await typeDigit(s, 1, '');
      expect(s.host.anyForm().value()).toBe('12');
      expect(errors(s)).toEqual(unfinished);
      s.host.anyForm().reset();
      await s.fixture.whenStable();
      expect(errors(s)).toEqual([]);
      expect(s.cmp.stringValue()).toBe('12');
    });
  });

  it('digit input discards an unfinished code after a reset', async () => {
    const s = await setup('<ard-digit-input class="field" [config]="2" outputOnFinish [formControl]="control" />');
    const input = s.el.querySelector<HTMLInputElement>('.ard-digit-input__input')!;
    input.value = '1';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    await s.fixture.whenStable();
    expect(s.control.invalid).toBeTrue();
    s.control.reset();
    await s.fixture.whenStable();
    expect(s.control.errors).toBeNull();
    expect(input.value).toBe('');
  });
});
