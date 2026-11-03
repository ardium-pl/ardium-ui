import {
  ChangeDetectionStrategy,
  Component,
  Directive,
  ViewEncapsulation,
  computed,
  inject,
  input
} from '@angular/core';
import { OneAxisAlignment } from '../types/alignment.types';
import { ARD_CARD_DEFAULTS } from './card.defaults';

@Component({
  standalone: false,
  selector: 'ard-card-header',
  templateUrl: 'card-header.template.html',
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ArdiumCardHeaderComponent {}

@Directive({
  standalone: false,
  selector: 'ard-card-subtitle, [ard-card-subtitle]',
  host: {
    class: 'ard-card-subtitle',
  },
})
export class ArdiumCardSubtitleDirective {}

@Directive({
  standalone: false,
  selector: 'ard-card-title, [ard-card-title]',
  host: {
    class: 'ard-card-title',
  },
})
export class ArdiumCardTitleDirective {}

@Directive({
  standalone: false,
  selector: '[ard-card-avatar]',
  host: {
    class: 'ard-card-avatar',
  },
})
export class ArdiumCardAvatarDirective {}

@Directive({
  standalone: false,
  selector: 'ard-card-content, [ard-card-content]',
  host: {
    class: 'ard-card-content',
  },
})
export class ArdiumCardContentDirective {}

@Directive({
  standalone: false,
  selector: '[ard-card-image]',
  host: {
    class: 'ard-card-image',
  },
})
export class ArdiumCardImageDirective {}

@Directive({
  standalone: false,
  selector: 'ard-card-action-buttons, [ard-card-action-buttons]',
  host: {
    '[class]': 'alignClass()',
  },
})
export class ArdiumCardActionButtonsDirective {
  private readonly _DEFAULTS = inject(ARD_CARD_DEFAULTS);

  readonly align = input<OneAxisAlignment>(this._DEFAULTS.actionButtonsAlign);

  readonly alignClass = computed(() => `ard-card-action-buttons ard-align-${this.align()}`);
}

@Directive({
  standalone: false,
  selector: 'ard-card-footer, [ard-card-footer]',
  host: {
    class: 'ard-card-footer',
  },
})
export class ArdiumCardFooterDirective {}
