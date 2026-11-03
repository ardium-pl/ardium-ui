import { computed, Directive, input } from '@angular/core';
import { FormElementAppearance } from './../types/theming.types';

@Directive({
  standalone: false,
  selector: '[ardKbd]',
  host: {
    '[class]': 'ngClasses()',
  },
})
export class ArdiumKbdDirective {
  //! appearance
  readonly appearance = input<FormElementAppearance>(FormElementAppearance.Filled, { alias: 'ardKbdAppearance' });

  readonly ngClasses = computed<string>(() => ['ard-kbd', `ard-appearance-${this.appearance()}`].join(' '));
}
