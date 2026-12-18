/** JSX types for the pf-* elements React renders on the server (React 19 sets their properties). */
import type { DetailedHTMLProps, HTMLAttributes } from 'react';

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
        variant?: 'default' | 'primary' | 'secondary' | 'transparent';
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
        'onpf-change'?: Handler<{ value: number }>;
      }>;
      'pf-tabs': ElementProps<{
        label?: string;
        value?: string;
        layout?: 'horizontal' | 'vertical';
        size?: 'sm' | 'md' | 'lg';
        fill?: boolean;
        'onpf-change'?: Handler<{ value: string }>;
      }>;
      'pf-tab-panel': ElementProps<{ value?: string; label?: string; disabled?: boolean; active?: boolean }>;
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
        'onpf-toggle'?: Handler<{ open: boolean }>;
      }>;
      'pf-relative-time': ElementProps<{ datetime?: string; format?: 'auto' | 'relative' | 'date'; threshold?: number }>;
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
        searchable?: boolean;
        'search-label'?: string;
        'page-size'?: number;
        page?: number;
        total?: number;
        manual?: boolean;
        density?: 'comfortable' | 'compact';
        striped?: boolean;
        'empty-label'?: string;
        'onpf-sort'?: Handler<{ key: string; direction: 'ascending' | 'descending' | null }>;
        'onpf-filter'?: Handler<{ filter: string }>;
        'onpf-page'?: Handler<{ page: number }>;
        'onpf-selection-change'?: Handler<{ selected: string[] }>;
      }>;
      'pf-token-editor': ElementProps<{
        target?: string;
        'storage-key'?: string;
        label?: string;
        overrides?: import('../elements/components/token-overrides').TokenOverrides;
        'onpf-change'?: Handler<{ overrides: import('../elements/components/token-overrides').TokenOverrides }>;
      }>;
      'pf-chart': ElementProps<{
        type?: 'line' | 'area' | 'bar' | 'pie' | 'donut';
        data?: import('../elements/components/chart-math').ChartData;
        label?: string;
        stacked?: boolean;
        horizontal?: boolean;
        legend?: 'auto' | 'top' | 'bottom' | 'none';
        palette?: import('../elements/components/chart-palette').ChartPalette;
        sparkline?: boolean;
        'hide-grid'?: boolean;
        'y-min'?: number;
        'y-max'?: number;
        currency?: string;
        unit?: string;
        decimals?: number;
        'onpf-select-point'?: Handler<{ index: number; label: string; values: { series: string; value: number | null }[] }>;
        'onpf-toggle-series'?: Handler<{ series: string; visible: boolean }>;
      }>;
      'pf-tree': ElementProps<{
        label?: string;
        selection?: 'none' | 'single' | 'multiple';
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
      'pf-time-range-picker': ElementProps<{
        label?: string;
        'hide-label'?: boolean;
        value?: string;
        min?: string;
        max?: string;
        'no-custom'?: boolean;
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
        readonly?: boolean;
        'onpf-change'?: Handler<{ value: string; previous: string | undefined }>;
        'onpf-finish'?: Handler<{ values: string[] }>;
      }>;
      'pf-step': ElementProps<{
        value?: string;
        label?: string;
        description?: string;
        optional?: boolean;
        complete?: boolean;
        invalid?: boolean;
        disabled?: boolean;
        active?: boolean;
      }>;
      'pf-badge': ElementProps<{
        label?: string;
        type?: 'default' | 'info' | 'success' | 'warning' | 'error' | 'disabled';
        impact?: 'low' | 'high';
        size?: 'sm' | 'lg';
        rounded?: boolean;
      }>;
      'pf-empty-state': ElementProps<{
        heading?: string;
        content?: string;
        type?: 'none' | 'chart-no-data' | 'no-data' | 'no-results' | 'no-access';
        size?: 'xs' | 'sm' | 'md' | 'lg';
        loading?: boolean;
        level?: number;
      }>;
      'pf-list-item': ElementProps<{
        'item-title'?: string;
        'item-prefix'?: string;
        subtitle?: string;
        content?: string;
        size?: 'xs' | 'sm' | 'md' | 'lg';
        selectable?: boolean;
      }>;
      'pf-layout': ElementProps<{
        template?: 'master-detail' | 'tabset' | 'content-container';
        clip?: boolean;
      }>;
      'pf-src-dest': ElementProps<{
        'src-title'?: string;
        'src-text'?: string;
        'src-subtitle'?: string;
        'dest-title'?: string;
        'dest-text'?: string;
        'dest-subtitle'?: string;
        align?: 'left' | 'center';
        'one-way'?: boolean;
        'arrows-label'?: string;
      }>;
      'pf-truncate': ElementProps<{ 'full-text'?: string }>;
      'pf-title-subtitle': ElementProps<{ text?: string; subtitle?: string; datetime?: string; locale?: string }>;
      'pf-badge-count': ElementProps<{
        segments?: { count: number; label?: string; type?: 'default' | 'info' | 'success' | 'warning' | 'error' | 'disabled' }[];
        label?: string;
        'show-zero'?: boolean;
        impact?: 'low' | 'high';
      }>;
      'pf-avatar-group': ElementProps<{
        label?: string;
        max?: number;
        'more-label'?: string;
      }>;
      'pf-avatar': ElementProps<{
        src?: string;
        alt?: string;
        initials?: string;
        size?: 'sm' | 'md' | 'lg';
        variant?: 'primary' | 'secondary' | 'muted';
        shape?: 'round' | 'square';
      }>;
      'pf-prompt-message': ElementProps<{
        sender?: 'user' | 'assistant';
        content?: string;
        name?: string;
        loading?: boolean;
        error?: boolean;
        'error-message'?: string;
        score?: -1 | 0 | 1;
        votable?: boolean;
        copyable?: boolean;
        editable?: boolean;
        'message-id'?: string;
        animation?: 'none' | 'fade' | 'words';
        'onpf-copy'?: Handler<{ messageId?: string; content: string }>;
        'onpf-vote'?: Handler<{ messageId?: string; score: -1 | 0 | 1 }>;
        'onpf-retry'?: Handler<{ messageId?: string }>;
        'onpf-edit'?: Handler<{ messageId?: string; content: string }>;
      }>;
      'pf-prompt-input': ElementProps<{
        label?: string;
        'accessible-label'?: string;
        'hint-text'?: string;
        'info-text'?: string;
        'error-text'?: string;
        placeholder?: string;
        'max-height'?: number;
        'max-length'?: number;
        'in-progress'?: boolean;
        value?: string;
        disabled?: boolean;
        'onpf-change'?: Handler<{ value: string }>;
        'onpf-submit'?: Handler<{ value: string }>;
        'onpf-stop'?: Handler<undefined>;
      }>;
      'pf-prompt-thread': ElementProps<{
        messages?: import('../elements/components/pf-prompt-message').PromptMessage[];
        loading?: boolean;
        'no-auto-scroll'?: boolean;
        'assistant-name'?: string;
        'no-vote'?: boolean;
        'no-copy'?: boolean;
        editable?: boolean;
        animation?: 'none' | 'fade' | 'words';
        'conversation-id'?: string;
        'onpf-vote'?: Handler<{ messageId: string; score: -1 | 0 | 1 }>;
      }>;
      'pf-prompt-container': ElementProps<{
        messages?: import('../elements/components/pf-prompt-message').PromptMessage[];
        placeholder?: string;
        'assistant-name'?: string;
        'error-text'?: string;
        loading?: boolean;
        disabled?: boolean;
        'no-new-thread'?: boolean;
        'new-thread-label'?: string;
        'max-message-length'?: number;
        'no-vote'?: boolean;
        'no-copy'?: boolean;
        editable?: boolean;
        animation?: 'none' | 'fade' | 'words';
        'onpf-submit'?: Handler<{ value: string }>;
        'onpf-stop'?: Handler<undefined>;
        'onpf-new-thread'?: Handler<undefined>;
      }>;
      'pf-chip': ElementProps<{
        href?: string;
        target?: string;
        rel?: string;
        toggle?: boolean;
        selected?: boolean;
        size?: 'md' | 'sm';
        disabled?: boolean;
        'onpf-change'?: Handler<{ selected: boolean }>;
      }>;
      'pf-chip-group': ElementProps<{ label?: string }>;
      'pf-description-list': ElementProps<{ layout?: 'rows' | 'stacked' | 'grid'; label?: string }>;
      'pf-description-item': ElementProps<{ term?: string }>;
      'pf-skeleton': ElementProps<{
        shape?: 'text' | 'heading' | 'circle' | 'block';
        lines?: number;
        width?: string;
        height?: string;
        ratio?: string;
      }>;
      'pf-control-group': ElementProps<{
        direction?: 'horizontal' | 'vertical';
        label?: string;
      }>;
      'pf-card': ElementProps<{
        'card-title'?: string;
        subtitle?: string;
        content?: string;
        'title-size'?: 'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6';
        href?: string;
        'overflow-content'?: boolean;
        'header-scrolls'?: boolean;
        'footer-scrolls'?: boolean;
        flush?: boolean;
        shadow?: 'none' | 'sm' | 'lg';
        variant?: 'filled' | 'outline';
      }>;
      'pf-header': ElementProps<{
        'header-title'?: string;
        subtitle?: string;
        eyebrow?: string;
        size?: 'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6';
        level?: 'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6';
        border?: boolean;
        flush?: boolean;
      }>;
      'pf-accordion': ElementProps<{
        items?: import('../elements/components/pf-accordion').PfAccordionItemData[];
        'default-open'?: boolean;
        exclusive?: boolean;
      }>;
      'pf-accordion-item': ElementProps<{
        'item-id'?: string;
        label?: string;
        content?: string;
        open?: boolean;
        disabled?: boolean;
        'onpf-toggle'?: Handler<{ open: boolean }>;
      }>;
      'pf-loading': ElementProps<{
        variant?: 'spinner' | 'dots' | 'typing' | 'wave';
        type?: 'default' | 'error' | 'secondary' | 'current';
        size?: 'sm' | 'md' | 'lg';
        label?: string;
      }>;
      'pf-breadcrumb': ElementProps<{
        label?: string;
        values?: string[];
        getPrefix?: (index: number) => string;
        'prefix-delimiter'?: string;
        'onpf-select'?: Handler<{ index: number; label: string; href: string | null }>;
      }>;
      'pf-breadcrumb-item': ElementProps<{
        label?: string;
        href?: string;
        current?: boolean;
      }>;
      'pf-progress-bar': ElementProps<{
        value?: number;
        indeterminate?: boolean;
        type?: 'info' | 'success' | 'warning' | 'error';
        status?: 'good' | 'warning' | 'bad' | 'unreachable';
        size?: 'sm' | 'lg';
        label?: string;
        steps?: number;
        'current-step'?: number;
      }>;
      'pf-checkbox': ElementProps<{
        label?: string;
        'hint-text'?: string;
        value?: string;
        checked?: boolean;
        indeterminate?: boolean;
        disabled?: boolean;
        required?: boolean;
        name?: string;
        'onpf-change'?: Handler<{ checked: boolean; value: string }>;
      }>;
      'pf-checkbox-group': ElementProps<{
        label?: string;
        'hide-label'?: boolean;
        'info-text'?: string;
        'info-label'?: string;
        'hint-text'?: string;
        'error-text'?: string;
        invalid?: boolean;
        required?: boolean;
        disabled?: boolean;
        layout?: 'column' | 'row' | 'grid';
        name?: string;
        options?: import('../elements/components/choice-group-base').PfChoiceOption[];
        value?: string | string[];
        'onpf-change'?: Handler<{ value: string[] }>;
      }>;
      'pf-radio': ElementProps<{
        label?: string;
        'hint-text'?: string;
        value?: string;
        checked?: boolean;
        disabled?: boolean;
        readonly?: boolean;
      }>;
      'pf-radio-group': ElementProps<{
        label?: string;
        'hide-label'?: boolean;
        'info-text'?: string;
        'info-label'?: string;
        'hint-text'?: string;
        'error-text'?: string;
        invalid?: boolean;
        required?: boolean;
        disabled?: boolean;
        layout?: 'column' | 'row' | 'grid';
        name?: string;
        options?: import('../elements/components/choice-group-base').PfChoiceOption[];
        value?: string;
        readonly?: boolean;
        'onpf-change'?: Handler<{ value: string }>;
      }>;
      'pf-toggle-switch': ElementProps<{
        checked?: boolean;
        label?: string;
        'hint-text'?: string;
        'label-position'?: 'before' | 'after';
        'hide-label'?: boolean;
        disabled?: boolean;
        required?: boolean;
        name?: string;
        value?: string;
        'onpf-change'?: Handler<{ checked: boolean }>;
      }>;
      'pf-input-color': ElementProps<{
        label?: string;
        'hide-label'?: boolean;
        name?: string;
        value?: string;
        placeholder?: string;
        required?: boolean;
        readonly?: boolean;
        disabled?: boolean;
        invalid?: boolean;
        'hint-text'?: string;
        'error-text'?: string;
        'info-text'?: string;
        'contrast-against'?: string;
        'contrast-label'?: string;
        'picker-label'?: string;
        'onpf-change'?: Handler<{ value: string }>;
      }>;
      'pf-input': ElementProps<{
        label?: string;
        'hide-label'?: boolean;
        name?: string;
        value?: string;
        placeholder?: string;
        required?: boolean;
        readonly?: boolean;
        disabled?: boolean;
        invalid?: boolean;
        'hint-text'?: string;
        'error-text'?: string;
        'info-text'?: string;
        'info-label'?: string;
        type?: 'text' | 'email' | 'password' | 'url' | 'tel';
        autocomplete?: string;
        minlength?: number;
        maxlength?: number;
        pattern?: string;
        clearable?: boolean;
        'clear-label'?: string;
        'onpf-change'?: Handler<{ value: string }>;
      }>;
      'pf-input-number': ElementProps<{
        label?: string;
        'hide-label'?: boolean;
        name?: string;
        value?: string;
        placeholder?: string;
        required?: boolean;
        readonly?: boolean;
        disabled?: boolean;
        invalid?: boolean;
        'hint-text'?: string;
        'error-text'?: string;
        'info-text'?: string;
        'info-label'?: string;
        min?: number;
        max?: number;
        step?: number;
        'decimal-places'?: number;
        'hide-buttons'?: boolean;
        'decrease-label'?: string;
        'increase-label'?: string;
        'onpf-change'?: Handler<{ value: number | null }>;
      }>;
      'pf-input-date': ElementProps<{
        label?: string;
        'hide-label'?: boolean;
        name?: string;
        value?: string;
        placeholder?: string;
        required?: boolean;
        readonly?: boolean;
        disabled?: boolean;
        invalid?: boolean;
        'hint-text'?: string;
        'error-text'?: string;
        'info-text'?: string;
        'info-label'?: string;
        min?: string;
        max?: string;
        'range-error-before'?: string;
        'range-error-after'?: string;
        'onpf-change'?: Handler<{ value: string; date: Date | null }>;
      }>;
      'pf-input-time': ElementProps<{
        label?: string;
        'hide-label'?: boolean;
        name?: string;
        value?: string;
        placeholder?: string;
        required?: boolean;
        readonly?: boolean;
        disabled?: boolean;
        invalid?: boolean;
        'hint-text'?: string;
        'error-text'?: string;
        'info-text'?: string;
        'info-label'?: string;
        min?: string;
        max?: string;
        step?: number;
        'range-error-before'?: string;
        'range-error-after'?: string;
        'onpf-change'?: Handler<{ value: string | null }>;
      }>;
      'pf-textarea': ElementProps<{
        label?: string;
        'hide-label'?: boolean;
        name?: string;
        value?: string;
        placeholder?: string;
        required?: boolean;
        readonly?: boolean;
        disabled?: boolean;
        invalid?: boolean;
        'hint-text'?: string;
        'error-text'?: string;
        'info-text'?: string;
        'info-label'?: string;
        'min-rows'?: number;
        'max-rows'?: number;
        autocomplete?: string;
        minlength?: number;
        maxlength?: number;
        'onpf-change'?: Handler<{ value: string }>;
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
