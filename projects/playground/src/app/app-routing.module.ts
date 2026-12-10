import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { AutocompleteInputPage } from './pages/autocomplete-input/autocomplete-input.page';
import { BadgePage } from './pages/badge/badge.page';
import { ButtonGroupPage } from './pages/button-group/button-group.page';
import { ButtonPage } from './pages/button/button.page';
import { RangeCalendarPage } from './pages/calendar-range/range-calendar.page';
import { CalendarPage } from './pages/calendar/calendar.page';
import { CardPage } from './pages/card/card.page';
import { CheckboxListPage } from './pages/checkbox-list/checkbox-list.page';
import { CheckboxPage } from './pages/checkbox/checkbox.page';
import { ChipsPage } from './pages/chips/chips.page';
import { ColorInputPage } from './pages/color-input/color-input.page';
import { ColorPickerPage } from './pages/color-picker/color-picker.page';
import { DateInputPage } from './pages/date-input/date-input.page';
import { DateRangeInputPage } from './pages/date-range-input/date-range-input.page';
import { DialogPage } from './pages/dialog/dialog.page';
import { DigitInputPage } from './pages/digit-input/digit-input.page';
import { DividerPage } from './pages/divider/divider.page';
import { FabPage } from './pages/fab/fab.page';
import { FileDropAreaPage } from './pages/file-drop-area/file-drop-area.page';
import { FileInputPage } from './pages/file-input/file-input.page';
import { FormFieldPage } from './pages/form-field/form-field.page';
import { GridPage } from './pages/grid/grid.page';
import { HexInputPage } from './pages/hex-input/hex-input.page';
import { HomePage } from './pages/home/home.page';
import { IconButtonPage } from './pages/icon-button/icon-button.page';
import { IconPage } from './pages/icon/icon.page';
import { InputPage } from './pages/input/input.page';
import { KbdShortcutPage } from './pages/kbd-shortcut/kbd-shortcut.page';
import { KbdPage } from './pages/kbd/kbd.page';
import { ModalPage } from './pages/modal/modal.page';
import { MultipageDateRangeInputPage } from './pages/multipage-date-range-input/multipage-date-range-input.page';
import { NumberInputPage } from './pages/number-input/number-input.page';
import { PasswordInputPage } from './pages/password-input/password-input.page';
import { ProgressBarPage } from './pages/progress-bar/progress-bar.page';
import { ProgressCirclePage } from './pages/progress-circle/progress-circle.page';
import { RadioPage } from './pages/radio/radio.page';
import { RangeSliderPage } from './pages/range-slider/range-slider.page';
import { SegmentPage } from './pages/segment/segment.page';
import { SelectPage } from './pages/select/select.page';
import { SlideTogglePage } from './pages/slide-toggle/slide-toggle.page';
import { SliderPage } from './pages/slider/slider.page';
import { SnackbarPage } from './pages/snackbar/snackbar.page';
import { SpinnerPage } from './pages/spinner/spinner.page';
import { StarsPage } from './pages/stars/stars.page';
import { TabberPage } from './pages/tabber/tabber.page';
import { TablePage } from './pages/table/table.page';

const routes: Routes = [
  { path: '', component: HomePage },
  { path: 'segment', component: SegmentPage },
  { path: 'select', component: SelectPage },
  { path: 'input', component: InputPage },
  { path: 'autocomplete-input', component: AutocompleteInputPage },
  { path: 'number-input', component: NumberInputPage },
  { path: 'hex-input', component: HexInputPage },
  { path: 'color-input', component: ColorInputPage },
  { path: 'password-input', component: PasswordInputPage },
  { path: 'file-input', component: FileInputPage },
  { path: 'digit-input', component: DigitInputPage },
  { path: 'date-input', component: DateInputPage },
  { path: 'date-range-input', component: DateRangeInputPage },
  { path: 'multipage-date-range-input', component: MultipageDateRangeInputPage },
  { path: 'icon-button', component: IconButtonPage },
  { path: 'button', component: ButtonPage },
  { path: 'button-group', component: ButtonGroupPage },
  { path: 'fab', component: FabPage },
  { path: 'checkbox', component: CheckboxPage },
  { path: 'checkbox-list', component: CheckboxListPage },
  { path: 'slide-toggle', component: SlideTogglePage },
  { path: 'stars', component: StarsPage },
  { path: 'chips', component: ChipsPage },
  { path: 'icon', component: IconPage },
  { path: 'table', component: TablePage },
  // { path: 'color-display', component: ColorDisplayPage },
  { path: 'color-picker', component: ColorPickerPage },
  { path: 'calendar', component: CalendarPage },
  { path: 'range-calendar', component: RangeCalendarPage },
  { path: 'progress-circle', component: ProgressCirclePage },
  { path: 'kbd', component: KbdPage },
  { path: 'kbd-shortcut', component: KbdShortcutPage },
  { path: 'card', component: CardPage },
  { path: 'divider', component: DividerPage },
  { path: 'radio', component: RadioPage },
  { path: 'badge', component: BadgePage },
  { path: 'file-drop-area', component: FileDropAreaPage },
  { path: 'progress-bar', component: ProgressBarPage },
  { path: 'spinner', component: SpinnerPage },
  { path: 'modal', component: ModalPage },
  { path: 'dialog', component: DialogPage },
  { path: 'snackbar', component: SnackbarPage },
  { path: 'grid', component: GridPage },
  { path: 'tabber', component: TabberPage },
  { path: 'form-field', component: FormFieldPage },
  { path: 'slider', component: SliderPage },
  { path: 'range-slider', component: RangeSliderPage },
  //redirects
  { path: '**', redirectTo: '/' },
];

@NgModule({
  imports: [RouterModule.forRoot(routes)],
  exports: [RouterModule],
})
export class AppRoutingModule {}
