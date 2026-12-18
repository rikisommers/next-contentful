/** JSX types for the pf-* elements React renders on the server (React 19 sets their properties). */
import type { DetailedHTMLProps, HTMLAttributes } from 'react';
import type { NavListItem } from '../elements/components/pf-nav-list';
import type { StepItem } from '../elements/components/pf-stepper';

type ElementProps<P> = DetailedHTMLProps<HTMLAttributes<HTMLElement>, HTMLElement> & P;

/** React 19 binds `on<event>` props on custom elements to that event. */
type Handler<D> = (event: CustomEvent<D>) => void;

/** What <pf-dialog> and <pf-side-panel> share. */
interface DialogProps {
  open?: boolean;
  heading?: string;
  subheading?: string;
  label?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  persistent?: boolean;
  'hide-close'?: boolean;
  flush?: boolean;
  'onpf-toggle'?: Handler<{ open: boolean }>;
  'onpf-close'?: Handler<{ reason: 'escape' | 'backdrop' | 'button' | 'method' | 'form' }>;
}

declare module 'react' {
  namespace JSX {
    interface IntrinsicElements {
      'pf-button': ElementProps<{
        mode?: 'button' | 'link';
        href?: string;
        target?: string;
        rel?: string;
        navigation?: 'browser' | 'router';
        variant?: 'default' | 'primary' | 'secondary' | 'destructive' | 'transparent';
        appearance?: 'solid' | 'outline' | 'text';
        'in-progress'?: boolean;
        'spinner-delay'?: number;
        size?: 'sm' | 'md' | 'lg';
        effect?: 'wipe';
        type?: 'button' | 'submit' | 'reset';
        disabled?: boolean;
        label?: string;
        sound?: string;
        'onpf-navigate'?: Handler<{ href: string; url: URL }>;
      }>;
      'pf-slider': ElementProps<{
        label?: string;
        'hide-label'?: boolean;
        value?: number;
        min?: number;
        max?: number;
        step?: number;
        disabled?: boolean;
        name?: string;
        suffix?: string;
        'hide-value'?: boolean;
        'decimal-places'?: number;
        'show-minmax'?: boolean;
        ticks?: boolean;
        'number-input'?: boolean;
        'input-position'?: 'before' | 'after';
        readonly?: boolean;
        required?: boolean;
        invalid?: boolean;
        'hint-text'?: string;
        'info-text'?: string;
        'warning-text'?: string;
        'error-text'?: string;
        'info-label'?: string;
        'onpf-change'?: Handler<{ value: number }>;
      }>;
      'pf-tabs': ElementProps<{
        label?: string;
        value?: string;
        layout?: 'horizontal' | 'vertical';
        size?: 'sm' | 'md' | 'lg';
        fill?: boolean;
        variant?: 'segmented' | 'line';
        'hide-nav'?: boolean;
        /** The tabs as data instead of from the panels (a property; React 19 sets it). */
        tabs?: { value: string; label: string; disabled?: boolean }[];
        'onpf-change'?: Handler<{ value: string }>;
        'onpf-activate'?: Handler<{ value: string }>;
      }>;
      'pf-tab-panel': ElementProps<{
        value?: string;
        label?: string;
        disabled?: boolean;
        active?: boolean;
        activated?: boolean;
        'onpf-activate'?: Handler<{ value: string }>;
      }>;
      'pf-grid-picker': ElementProps<{
        label?: string;
        'hide-label'?: boolean;
        value?: string;
        cols?: number;
        rows?: number;
        /** "row-col" cells, separated by spaces (a string, so React can set it before the element loads). */
        options?: string;
        /** JSON of `GridHighlight[]` (a string, so React can set it before the element loads). */
        highlights?: string;
        disabled?: boolean;
        name?: string;
        'onpf-change'?: Handler<{ value: string }>;
      }>;
      'pf-joystick': ElementProps<{
        label?: string;
        'hide-label'?: boolean;
        x?: number;
        y?: number;
        disabled?: boolean;
        name?: string;
        'hide-value'?: boolean;
        'onpf-change'?: Handler<{ x: number; y: number }>;
      }>;
      'pf-dialog': ElementProps<DialogProps & { alert?: boolean; modeless?: boolean }>;
      'pf-side-panel': ElementProps<DialogProps & { side?: 'left' | 'right'; backdrop?: boolean; contained?: boolean }>;
      'pf-toaster': ElementProps<{ position?: 'top-left' | 'top-center' | 'top-right' | 'bottom-left' | 'bottom-center' | 'bottom-right' }>;
      'pf-ticker': ElementProps<{ speed?: number; repetitions?: number; paused?: boolean; 'onpf-toggle'?: Handler<{ paused: boolean }> }>;
      'pf-tile': ElementProps<{ threshold?: number; 'in-view'?: boolean; 'onpf-in-view'?: Handler<null> }>;
      'pf-message': ElementProps<{
        type?: 'default' | 'info' | 'success' | 'warning' | 'error';
        impact?: 'low' | 'high';
        heading?: string;
        dismissible?: boolean;
        'close-label'?: string;
        'onpf-close'?: Handler<null>;
      }>;
      'pf-tooltip': ElementProps<{
        position?: 'top' | 'right' | 'bottom' | 'left';
        align?: 'start' | 'center' | 'end';
        delay?: number;
        disabled?: boolean;
        open?: boolean;
        offset?: number;
        'persist-on-click'?: boolean;
        'onpf-toggle'?: Handler<{ open: boolean }>;
      }>;
      'pf-relative-time': ElementProps<{ datetime?: string | number | Date; format?: 'auto' | 'relative' | 'date'; threshold?: number; 'update-interval'?: number }>;
      'pf-section-nav': ElementProps<{
        label?: string;
        side?: 'left' | 'right';
        open?: boolean;
        offset?: number;
        'onpf-change'?: Handler<{ id: string }>;
      }>;
      'pf-menu': ElementProps<{
        label?: string;
        placement?: 'top' | 'right' | 'bottom' | 'left';
        align?: 'start' | 'end';
        'offset-x'?: number;
        'offset-y'?: number;
        width?: string;
        'max-height'?: string;
        trigger?: 'click' | 'hover';
        'trigger-id'?: string;
        'menu-role'?: 'menu' | 'listbox' | 'presentation';
        'keep-open'?: boolean;
        persistent?: boolean;
        disabled?: boolean;
        open?: boolean;
        'onpf-select'?: Handler<{ value: string; item: HTMLElement }>;
        'onpf-toggle'?: Handler<{ open: boolean }>;
      }>;
      'pf-menu-item': ElementProps<{ value?: string; label?: string; disabled?: boolean; active?: boolean }>;
      'pf-removable-chip': ElementProps<{
        value?: string;
        'remove-label'?: string;
        disabled?: boolean;
        'onpf-remove'?: Handler<{ value: string }>;
      }>;
      'pf-reload-button': ElementProps<{
        label?: string;
        action?: () => Promise<unknown>;
        'busy-label'?: string;
        'done-label'?: string;
        'error-label'?: string;
        disabled?: boolean;
        'has-updates'?: boolean;
        'updates-severity'?: 'info' | 'warning' | 'error';
        'updates-label'?: string;
        'onpf-reload'?: Handler<{ waitUntil(work: Promise<unknown>): void }>;
        'onpf-reloaded'?: Handler<{ error?: unknown }>;
      }>;
      'pf-select': ElementProps<{
        label?: string;
        'hide-label'?: boolean;
        placeholder?: string;
        typeahead?: boolean;
        multiple?: boolean;
        'selection-display'?: 'chips' | 'count';
        value?: string;
        values?: string[];
        options?: import('../elements/components/pf-select').PfISelectOptionInput[];
        name?: string;
        disabled?: boolean;
        required?: boolean;
        readonly?: boolean;
        invalid?: boolean;
        'hint-text'?: string;
        'error-text'?: string;
        'info-text'?: string;
        clearable?: boolean;
        'keep-open'?: boolean;
        'allow-custom'?: boolean;
        'max-rendered-options'?: number;
        'menu-max-height'?: string;
        'search-debounce-ms'?: number;
        'empty-label'?: string;
        'no-options-label'?: string;
        'more-label'?: string;
        'custom-label'?: string;
        'remove-label'?: string;
        'clear-label'?: string;
        'info-label'?: string;
        'onpf-change'?: Handler<{ value: string; values: string[] }>;
        'onpf-search-change'?: Handler<{ query: string }>;
      }>;
      'pf-table': ElementProps<{
        caption?: string;
        'hide-caption'?: boolean;
        selection?: 'none' | 'single' | 'multiple';
        selected?: string[];
        columns?: import('../elements/components/table-data').TableColumn[];
        rows?: import('../elements/components/table-data').TableRow[];
        'sort-key'?: string;
        'sort-direction'?: 'ascending' | 'descending';
        filter?: string;
        filters?: import('../elements/components/filter-tree').FilterGroup | null;
        searchable?: boolean;
        'search-label'?: string;
        'page-size'?: number;
        page?: number;
        total?: number;
        manual?: boolean;
        density?: 'comfortable' | 'compact';
        striped?: boolean;
        'empty-label'?: string;
        'hidden-columns'?: string;
        'column-order'?: string;
        'column-manager'?: boolean;
        'page-sizes'?: string;
        export?: string;
        'export-filename'?: string;
        resizable?: boolean;
        columnWidths?: Record<string, number>;
        'pinned-columns'?: number;
        'onpf-sort'?: Handler<{ key: string; direction: 'ascending' | 'descending' | null }>;
        'onpf-filter'?: Handler<{ filter: string }>;
        'onpf-page'?: Handler<{ page: number }>;
        'onpf-selection-change'?: Handler<import('../elements/components/pf-table').TableSelectionState>;
        rowSelectable?: (row: import('../elements/components/table-data').TableRow) => boolean;
        'row-noun'?: string;
        'row-noun-plural'?: string;
        'onpf-columns-change'?: Handler<{ hidden: string[]; order: string[] }>;
        'onpf-page-size'?: Handler<{ pageSize: number }>;
        'onpf-column-resize'?: Handler<{ key: string; width: number | null }>;
        'onpf-export'?: Handler<{
          format: 'csv' | 'pdf';
          columns: import('../elements/components/table-data').TableColumn[];
          rows: import('../elements/components/table-data').TableRow[];
        }>;
      }>;
      'pf-token-editor': ElementProps<{
        target?: string;
        'storage-key'?: string;
        label?: string;
        overrides?: import('../elements/components/token-overrides').TokenOverrides;
        'onpf-change'?: Handler<{ overrides: import('../elements/components/token-overrides').TokenOverrides }>;
      }>;
      'pf-filter-form': ElementProps<{
        value?: import('../elements/components/filter-tree').FilterGroup;
        fields?: import('../elements/components/filter-tree').FilterField[];
        label?: string;
        'max-depth'?: number;
        'submit-label'?: string;
        'cancel-label'?: string;
        'clear-label'?: string;
        'no-cancel'?: boolean;
        'onpf-submit'?: Handler<{ filters: import('../elements/components/filter-tree').FilterGroup }>;
        'onpf-change'?: Handler<{ filters: import('../elements/components/filter-tree').FilterGroup }>;
        'onpf-cancel'?: Handler<undefined>;
      }>;
      'pf-chart': ElementProps<{
        type?: 'line' | 'area' | 'bar' | 'pie' | 'donut';
        data?: import('../elements/components/chart-math').ChartData;
        label?: string;
        stacked?: boolean;
        horizontal?: boolean;
        legend?: 'auto' | 'top' | 'bottom' | 'left' | 'right' | 'none';
        palette?: import('../elements/components/chart-palette').ChartPalette;
        sparkline?: boolean;
        thresholds?: import('../elements/components/pf-chart').ChartThreshold[] | string;
        height?: 'xs' | 'sm' | 'md' | 'lg' | 'xl' | 'auto';
        status?: 'good' | 'warning' | 'bad' | 'unreachable';
        'label-format'?: 'date' | 'time' | 'datetime' | 'month';
        'x-min'?: string;
        'x-max'?: string;
        points?: 'auto' | 'always' | 'none';
        'center-value'?: string;
        'center-text'?: string;
        cutout?: number;
        'segment-gap'?: number;
        'hide-grid'?: boolean;
        'y-min'?: number;
        'y-max'?: number;
        currency?: string;
        unit?: string;
        decimals?: number;
        'onpf-select-point'?: Handler<{ index: number; label: string; values: { series: string; value: number | null }[] }>;
        'onpf-toggle-series'?: Handler<{ series: string; visible: boolean }>;
      }>;
      'pf-button-group': ElementProps<{
        value?: string;
        multiple?: boolean;
        label?: string;
        'hint-text'?: string;
        'info-text'?: string;
        'info-label'?: string;
        'error-text'?: string;
        invalid?: boolean;
        disabled?: boolean;
        name?: string;
        options?: import('../elements/components/pf-button-group').ButtonGroupOption[];
        values?: string[];
        'onpf-change'?: Handler<import('../elements/components/pf-button-group').ButtonGroupChangeDetail>;
      }>;
      'pf-button-switch': ElementProps<{
        checked?: boolean;
        'on-label'?: string;
        'off-label'?: string;
        label?: string;
        'hint-text'?: string;
        'info-text'?: string;
        'info-label'?: string;
        'error-text'?: string;
        invalid?: boolean;
        disabled?: boolean;
        name?: string;
        'onpf-change'?: Handler<{ checked: boolean }>;
      }>;
      'pf-gauge': ElementProps<{
        value?: number;
        min?: number;
        max?: number;
        thresholds?: number[] | string;
        status?: 'good' | 'warning' | 'bad' | 'unreachable';
        'center-value'?: string;
        'center-text'?: string;
        unit?: string;
        label?: string;
        cutout?: number;
        height?: 'xs' | 'sm' | 'md' | 'lg' | 'xl' | 'auto';
      }>;
      'pf-trend': ElementProps<{
        value?: string;
        unit?: string;
        data?: number[] | string;
        delta?: number;
        'delta-direction'?: 'up-is-bad' | 'up-is-good';
        label?: string;
        mode?: 'line' | 'area';
        status?: 'good' | 'warning' | 'bad' | 'unreachable';
        height?: 'xs' | 'sm' | 'md' | 'lg' | 'xl' | 'auto';
      }>;
      'pf-health-dot': ElementProps<{ status?: 'good' | 'warning' | 'warn' | 'bad'; size?: 'sm' | 'md' | 'lg'; label?: string }>;
      'pf-signal-strength': ElementProps<{
        rssi?: number | string;
        thresholds?: number[] | string;
        variant?: 'status' | 'mono';
        size?: 'sm' | 'md' | 'lg';
        'show-value'?: boolean;
      }>;
      'pf-status-bar': ElementProps<{
        segments?: import('../elements/components/pf-status-bar').StatusBarSegment[];
        size?: 'sm' | 'md' | 'lg';
        'tooltip-mode'?: 'segment' | 'summary';
        'no-tooltip'?: boolean;
        'show-values'?: boolean;
        'segment-gap'?: number;
        label?: string;
      }>;
      'pf-icon': ElementProps<{ name?: string; size?: number | string; label?: string }>;
      'pf-dashboard': ElementProps<{
        items?: import('../elements/components/dashboard-layout').DashboardItem[];
        readonly?: boolean;
        'drag-handle'?: string;
        'no-animation'?: boolean;
        'fixed-columns'?: boolean;
        'row-height'?: number;
        gap?: number;
        label?: string;
        'edit-label'?: string;
        'remove-label'?: string;
        'actions-label'?: string;
        'keys-hint'?: string;
        'onpf-layout-change'?: (event: CustomEvent<{ items: import('../elements/components/dashboard-layout').DashboardItem[]; item: import('../elements/components/dashboard-layout').DashboardItem }>) => void;
        'onpf-item-change'?: (event: CustomEvent<{ item: import('../elements/components/dashboard-layout').DashboardItem }>) => void;
        'onpf-edit'?: (event: CustomEvent<{ item: import('../elements/components/dashboard-layout').DashboardItem }>) => void;
        'onpf-remove'?: (event: CustomEvent<{ item: import('../elements/components/dashboard-layout').DashboardItem }>) => void;
      }>;
      'pf-chip-list': ElementProps<{
        chips?: string[];
        size?: 'sm' | 'lg';
        overflow?: boolean;
        'no-clear-all'?: boolean;
        readonly?: boolean;
        disabled?: boolean;
        label?: string;
        'remove-label'?: string;
        'clear-label'?: string;
        'onpf-remove'?: (event: CustomEvent<{ values: string[] }>) => void;
      }>;
      'pf-tree': ElementProps<{
        label?: string;
        selection?: 'none' | 'single' | 'multiple';
        size?: 'sm' | 'md' | 'lg';
        items?: import('../elements/components/tree-data').TreeNode[];
        value?: string;
        'onpf-change'?: Handler<{ value: string; values: string[] }>;
        'onpf-expand'?: Handler<{ value: string; expanded: boolean }>;
      }>;
      'pf-list-selector': ElementProps<{
        label?: string;
        'available-label'?: string;
        'chosen-label'?: string;
        values?: string[];
        searchable?: boolean;
        reorder?: boolean;
        max?: number;
        name?: string;
        disabled?: boolean;
        required?: boolean;
        'onpf-change'?: Handler<{ values: string[] }>;
      }>;
      'pf-nav-list': ElementProps<{
        options?: NavListItem[];
        value?: string;
        label?: string;
        bordered?: boolean;
        'info-label'?: string;
        'onpf-change'?: Handler<{ value: string; item: NavListItem }>;
        'onpf-info'?: Handler<{ value: string; item: NavListItem }>;
      }>;
      'pf-time-range-picker': ElementProps<{
        label?: string;
        'hide-label'?: boolean;
        value?: string;
        min?: string;
        max?: string;
        'no-custom'?: boolean;
        'no-relative-input'?: boolean;
        'range-limit'?: number;
        'min-seconds'?: number;
        'show-all-time'?: boolean;
        'error-message'?: string;
        'date-only'?: boolean;
        variant?: 'menu' | 'buttons';
        name?: string;
        disabled?: boolean;
        'onpf-change'?: Handler<{ value: string; start: string; end: string; label: string }>;
      }>;
      'pf-stepper': ElementProps<{
        label?: string;
        value?: string;
        linear?: boolean;
        orientation?: 'horizontal' | 'vertical';
        controls?: boolean;
        'back-label'?: string;
        'next-label'?: string;
        'finish-label'?: string;
        'next-disabled'?: boolean;
        items?: StepItem[];
        'onpf-change'?: Handler<{ value: string; previous: string | undefined; via: 'next' | 'back' | 'step' }>;
        'onpf-finish'?: Handler<{ values: string[] }>;
      }>;
      'pf-step': ElementProps<{
        value?: string;
        label?: string;
        description?: string;
        optional?: boolean;
        complete?: boolean;
        invalid?: boolean;
        success?: boolean;
        skipped?: boolean;
        disabled?: boolean;
        active?: boolean;
      }>;
      'pf-inline-edit': ElementProps<{
        value?: string;
        label?: string;
        readonly?: boolean;
        required?: boolean;
        maxlength?: number;
        placeholder?: string;
        'edit-label'?: string;
        validator?: import('../elements/components/pf-inline-edit').InlineEditValidator;
        'onpf-change'?: Handler<{ value: string; previous: string }>;
      }>;
      'pf-search': ElementProps<{
        value?: string;
        label?: string;
        'hide-label'?: boolean;
        placeholder?: string;
        delay?: number;
        'clear-label'?: string;
        name?: string;
        disabled?: boolean;
        'hint-text'?: string;
        'info-text'?: string;
        'info-label'?: string;
        'onpf-search'?: Handler<{ value: string }>;
      }>;
      'pf-sidebar': ElementProps<{
        open?: boolean;
        side?: 'left' | 'right';
        mode?: 'push' | 'over';
        collapsible?: 'icon' | 'offcanvas' | 'none';
        backdrop?: boolean;
        size?: 'menu' | 'xs' | 'sm' | 'md' | 'lg' | 'xl';
        label?: string;
        heading?: string;
        'hide-trigger'?: boolean;
        flush?: boolean;
        resizable?: boolean;
        'min-width'?: string;
        'max-width'?: string;
        'storage-key'?: string;
      }>;
      'pf-sidebar-trigger': ElementProps<{ target?: string; label?: string }>;
      'pf-sidebar-menu': ElementProps<{ label?: string }>;
      'pf-sidebar-item': ElementProps<{ href?: string; target?: string; label?: string; badge?: string | number; active?: boolean }>;
      'pf-sidebar-submenu': ElementProps<{ label?: string; badge?: string | number; open?: boolean; active?: boolean }>;
      'pf-resizable': ElementProps<{ direction?: 'horizontal' | 'vertical'; 'storage-key'?: string }>;
      'pf-resizable-panel': ElementProps<{
        'default-size'?: number;
        'min-size'?: number;
        'max-size'?: number;
        collapsible?: boolean;
        'collapsed-size'?: number;
      }>;
      'pf-resizable-handle': ElementProps<{ label?: string; grip?: boolean }>;
      'pf-popover': ElementProps<{
        label?: string;
        hover?: boolean;
        placement?: 'top' | 'right' | 'bottom' | 'left';
        open?: boolean;
        'onpf-toggle'?: Handler<{ open: boolean }>;
      }>;
    }
  }
}
