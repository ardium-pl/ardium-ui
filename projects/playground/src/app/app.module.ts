import { NgModule } from '@angular/core';
import { BrowserModule } from '@angular/platform-browser';

import { AppRoutingModule } from './app-routing.module';

import { AppComponent } from './app.component';
import { AutocompleteInputModule } from './pages/autocomplete-input/autocomplete-input.module';
import { BadgeModule } from './pages/badge/badge.module';
import { ButtonGroupModule } from './pages/button-group/button-group.module';
import { ButtonModule } from './pages/button/button.module';
import { RangeCalendarModule } from './pages/calendar-range/range-calendar.module';
import { CalendarModule } from './pages/calendar/calendar.module';
import { CardModule } from './pages/card/card.module';
import { CheckboxListModule } from './pages/checkbox-list/checkbox-list.module';
import { CheckboxModule } from './pages/checkbox/checkbox.module';
import { ChipsModule } from './pages/chips/chips.module';
import { ColorPickerModule } from './pages/color-picker/color-picker.module';
import { DateInputModule } from './pages/date-input/date-input.module';
import { DateRangeInputModule } from './pages/date-range-input/date-range-input.module';
import { DialogModule } from './pages/dialog/dialog.module';
import { DigitInputModule } from './pages/digit-input/digit-input.module';
import { DividerModule } from './pages/divider/divider.module';
import { FabModule } from './pages/fab/fab.module';
import { FileDropAreaModule } from './pages/file-drop-area/file-drop-area.module';
import { FileInputModule } from './pages/file-input/file-input.module';
import { FormFieldModule } from './pages/form-field/form-field.module';
import { GridModule } from './pages/grid/grid.module';
import { HexInputModule } from './pages/hex-input/hex-input.module';
import { HomeModule } from './pages/home/home.module';
import { IconButtonModule } from './pages/icon-button/icon-button.module';
import { IconModule } from './pages/icon/icon.module';
import { InputModule } from './pages/input/input.module';
import { KbdShortcutModule } from './pages/kbd-shortcut/kbd-shortcut.module';
import { KbdModule } from './pages/kbd/kbd.module';
import { ModalModule } from './pages/modal/modal.module';
import { MultipageDateRangeInputModule } from './pages/multipage-date-range-input/multipage-date-range-input.module';
import { NumberInputModule } from './pages/number-input/number-input.module';
import { PasswordInputModule } from './pages/password-input/password-input.module';
import { ProgressBarModule } from './pages/progress-bar/progress-bar.module';
import { ProgressCircleModule } from './pages/progress-circle/progress-circle.module';
import { RadioModule } from './pages/radio/radio.module';
import { RangeSliderModule } from './pages/range-slider/range-slider.module';
import { SegmentModule } from './pages/segment/segment.module';
import { SelectModule } from './pages/select/select.module';
import { SlideToggleModule } from './pages/slide-toggle/slide-toggle.module';
import { SliderModule } from './pages/slider/slider.module';
import { SnackbarModule } from './pages/snackbar/snackbar.module';
import { SpinnerModule } from './pages/spinner/spinner.module';
import { StarsModule } from './pages/stars/stars.module';
import { TabberModule } from './pages/tabber/tabber.module';
import { TableModule } from './pages/table/table.module';

@NgModule({
  declarations: [AppComponent],
  imports: [
    BrowserModule,
    AppRoutingModule,
    HomeModule,
    SelectModule,
    ButtonModule,
    IconButtonModule,
    FabModule,
    CheckboxModule,
    CheckboxListModule,
    SlideToggleModule,
    StarsModule,
    ChipsModule,
    InputModule,
    AutocompleteInputModule,
    NumberInputModule,
    HexInputModule,
    PasswordInputModule,
    DigitInputModule,
    DateInputModule,
    DateRangeInputModule,
    MultipageDateRangeInputModule,
    SegmentModule,
    SliderModule,
    RangeSliderModule,
    IconModule,
    // ColorDisplayModule,
    // ColorInputModule,
    ColorPickerModule,
    CalendarModule,
    RangeCalendarModule,
    ProgressCircleModule,
    KbdModule,
    KbdShortcutModule,
    CardModule,
    DividerModule,
    RadioModule,
    FileDropAreaModule,
    FileInputModule,
    ButtonGroupModule,
    TableModule,
    BadgeModule,
    ProgressBarModule,
    SpinnerModule,
    ModalModule,
    DialogModule,
    SnackbarModule,
    TabberModule,
    GridModule,
    FormFieldModule,
  ],
  providers: [],
  bootstrap: [AppComponent],
})
export class AppModule {}
