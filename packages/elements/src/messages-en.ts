/**
 * The English catalogue: every built-in string of the elements. Each group is its own module in
 * `messages/`, so an element loads only its own text (`common` is shared); this file gathers them
 * as `en`, the shape another language's catalogue has (`messages-ja.ts`). `{name}` placeholders are
 * filled by `format()`; pairs ending in `One` and `Other` are the singular and plural forms (`plural()`).
 * @module pf-elements/messages-en
 */
import { common } from './messages/common';
import { timeRange } from './messages/time-range';
import { avatar } from './messages/avatar';
import { breadcrumb } from './messages/breadcrumb';
import { buttonGroup } from './messages/button-group';
import { canvas } from './messages/canvas';
import { chart } from './messages/chart';
import { checkbox } from './messages/checkbox';
import { checkboxGroup } from './messages/checkbox-group';
import { chipList } from './messages/chip-list';
import { dashboard } from './messages/dashboard';
import { dialog } from './messages/dialog';
import { filterForm } from './messages/filter-form';
import { gauge } from './messages/gauge';
import { gridPicker } from './messages/grid-picker';
import { healthDot } from './messages/health-dot';
import { inlineEdit } from './messages/inline-edit';
import { input } from './messages/input';
import { inputColor } from './messages/input-color';
import { inputDate } from './messages/input-date';
import { inputNumber } from './messages/input-number';
import { inputTime } from './messages/input-time';
import { joystick } from './messages/joystick';
import { listSelector } from './messages/list-selector';
import { message } from './messages/message';
import { navList } from './messages/nav-list';
import { promptContainer } from './messages/prompt-container';
import { promptInput } from './messages/prompt-input';
import { promptMessage } from './messages/prompt-message';
import { promptThread } from './messages/prompt-thread';
import { reloadButton } from './messages/reload-button';
import { search } from './messages/search';
import { sectionNav } from './messages/section-nav';
import { select } from './messages/select';
import { sidebar } from './messages/sidebar';
import { signalStrength } from './messages/signal-strength';
import { srcDest } from './messages/src-dest';
import { stepper } from './messages/stepper';
import { table } from './messages/table';
import { ticker } from './messages/ticker';
import { timeRangePicker } from './messages/time-range-picker';
import { toaster } from './messages/toaster';
import { toggleSwitch } from './messages/toggle-switch';
import { tokenEditor } from './messages/token-editor';
import { trend } from './messages/trend';

export { common, timeRange, avatar, breadcrumb, buttonGroup, canvas, chart, checkbox, checkboxGroup, chipList, dashboard, dialog, filterForm, gauge, gridPicker, healthDot, inlineEdit, input, inputColor, inputDate, inputNumber, inputTime, joystick, listSelector, message, navList, promptContainer, promptInput, promptMessage, promptThread, reloadButton, search, sectionNav, select, sidebar, signalStrength, srcDest, stepper, table, ticker, timeRangePicker, toaster, toggleSwitch, tokenEditor, trend };

/** Every message, by key. */
export const en = { ...common, ...timeRange, ...avatar, ...breadcrumb, ...buttonGroup, ...canvas, ...chart, ...checkbox, ...checkboxGroup, ...chipList, ...dashboard, ...dialog, ...filterForm, ...gauge, ...gridPicker, ...healthDot, ...inlineEdit, ...input, ...inputColor, ...inputDate, ...inputNumber, ...inputTime, ...joystick, ...listSelector, ...message, ...navList, ...promptContainer, ...promptInput, ...promptMessage, ...promptThread, ...reloadButton, ...search, ...sectionNav, ...select, ...sidebar, ...signalStrength, ...srcDest, ...stepper, ...table, ...ticker, ...timeRangePicker, ...toaster, ...toggleSwitch, ...tokenEditor, ...trend };

/** The keys and their English text. */
export type Messages = Record<keyof typeof en, string>;
