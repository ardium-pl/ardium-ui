import { CommonModule } from '@angular/common';
import { NgModule } from '@angular/core';
import { ArdiumSliderModule } from '../slider.module';
import { ArdiumRangeSliderComponent } from './range-slider.component';

@NgModule({
  declarations: [ArdiumRangeSliderComponent],
  imports: [CommonModule, ArdiumSliderModule],
  exports: [ArdiumRangeSliderComponent, ArdiumSliderModule],
})
export class ArdiumRangeSliderModule {}
