import { html, nothing, PropertyValues, TemplateResult } from 'lit';
import { property, state } from 'lit/decorators.js';
import ShoelaceElement from '../../internal/shoelace-element.js';
import { repeat } from 'lit/directives/repeat.js';
import { pageItems } from '../../internal/pagination.js';
import { watchProps } from '../../internal/watchProps.js';
import { onEvent } from '../../utilities/common.js';
import { LocalizeController } from '../../utilities/localize.js';
import SlButton from '../button/button.js';
import SlIcon from '../icon/icon.component.js'
import SlSelect from '../select/select.component.js'
import SlOption from '../option/option.component.js'
import SlInput from '../input/input.component.js'
import styles from './pagination.styles.js';

/**
 * @since 2.0
 * @status experimental
 * @viur 0.5
 *
 * @dependency sl-button,sl-select,sl-icon
 *
 * @event sl-page-change - Emitted when current page changed.
 * @event sl-page-before-change - Emitted before page changed, can be defaultPrevented to cancel.
 *
 * @slot prefix - Content before the navigation.
 * @slot no-data - Custom empty state content (shown when total=0).
 * @slot first-icon - Icon inside the first-page button.
 * @slot prev-icon - Icon inside the previous-page button.
 * @slot next-icon - Icon inside the next-page button.
 * @slot last-icon - Icon inside the last-page button.
 * @slot - Content after the navigation (e.g. toolbar extras).
 *
 * @csspart base - The component's base wrapper.
 * @csspart no-data - The no-data message container.
 * @csspart pageWrap - The page number buttons wrapper.
 * @csspart first-button - The first-page navigation button.
 * @csspart prev-button - The previous-page navigation button.
 * @csspart next-button - The next-page navigation button.
 * @csspart last-button - The last-page navigation button.
 * @csspart first - The icon inside the first-page button.
 * @csspart prev - The icon inside the previous-page button.
 * @csspart next - The icon inside the next-page button.
 * @csspart last - The icon inside the last-page button.
 * @csspart page-button - Every page number button.
 * @csspart ellipsis - The gap marker between two page number buttons that are not neighbours.
 * @csspart active-page-button - The currently active page number button (combined with page-button).
 * @csspart page-jump - The page number input (simple mode or showPageChange).
 * @csspart page - The "of X" span in simple mode.
 * @csspart show-size-change - The page size selector.
 */
export default class SlPagination extends ShoelaceElement {
  static styles = styles;
  static dependencies = {
    'sl-icon': SlIcon,
    'sl-select': SlSelect,
    'sl-option': SlOption,
    'sl-input': SlInput
  };
  private readonly localize = new LocalizeController(this);
  /** Current page */
  @property({ type: Number, reflect: true, attribute: 'value' }) value = 1;
  /** Page Break Size */
  @property({ type: Number, attribute: 'page-size', reflect: true }) pageSize = 20;
  /** Whether to resize the paging component */
  @property({ type: Boolean, attribute: 'show-size-change', reflect: true }) showSizeChange = false;

  /** Whether to allow direct adjustment of the first few pages */
  @property({ type: Boolean, attribute: 'show-page-change', reflect: true }) showPageChange = false;

  /** Allowed or not Simplified paging mode */
  @property({ type: Boolean }) simple = false;
  /**Layout alignment */
  @property({ type: String, attribute: 'align', reflect: true }) align: 'left' | 'right' | 'center' = 'right';

  /** Total number of sizes */
  @property({ type: Number, attribute: 'total', reflect: true }) total: number;
  /** Support for resized pagination */
  @property({ type: Array, attribute: false }) pageSizeOptions: Array<Number> = Array.from({ length: 10 }, (_item, value) => 10 + value * 10);
  /** Whether to display Jump directly to the first page */
  @property({ type: Boolean, attribute: false }) showFirst = false;
  /** Show or not Show Jump directly to the last page */
  @property({ type: Boolean, attribute: false }) showLast = false;
  /** How many page buttons stay visible at the start and at the end of the pages. */
  @property({ type: Number, attribute: 'boundary-count' }) boundaryCount = 1;
  /** How many page buttons stay visible on each side of the current page. */
  @property({ type: Number, attribute: 'sibling-count' }) siblingCount = 1;
  /**
   * URL template for the page links, `{page}` is replaced with the page number (e.g. `/list?page={page}`).
   * When set, the page, previous, next, first and last buttons render as links, so search engines can crawl
   * every page. A plain click still stays in place and emits the page events, a click with a modifier key
   * (new tab, new window) is left to the browser.
   */
  @property() href = '';

  @state() private _announceText = '';
  get pageCount() {
    return Math.ceil(this.total / this.pageSize);
  }

  /** The URL of a page, built from the `href` template, or an empty string without a template. */
  private pageHref(pageNo: number) {
    return this.href ? this.href.replace(/\{page\}/g, String(pageNo)) : '';
  }

  @watchProps(['value', 'pageSize', 'total'])
  watchPageChange() {
    if (this.total < 0) {
      this.total = 0;
    }
    if (this.value > this.pageCount) {
      this.value = this.pageCount;
    }
    if (this.value <= 0) {
      this.value = 1;
    }
  }
  _renderSimple() {
    return html`<sl-input part="page-jump" size="small" type="number" step="1" min="1" max=${this.pageCount} .value=${this.value + ''}></sl-input><span part="page" class="pageCountSpan">${this.localize.term('ofTotalPages', this.pageCount)}</span>`;
  }
  _renderPageButton() {
    const pageCount = this.pageCount;
    const items = pageItems(this.value, pageCount, this.boundaryCount, this.siblingCount);
    return html`${repeat(items, item =>
      item === 'ellipsis'
        ? html`<span part="ellipsis" class="ellipsis" aria-hidden="true">\u2026</span>`
        : html`<sl-button
            part="${this.value == item ? 'page-button active-page-button' : 'page-button'}"
            size="small"
            data-page-no=${item}
            .href=${this.pageHref(item)}
            .variant=${this.value == item ? 'primary' : 'default'}
            aria-label="${this.localize.term('goToPage', item, pageCount)}"
            aria-current=${this.value == item ? 'page' : nothing}
          >${item}</sl-button> `
    )}`;
  }

  _renderPage() {
    const result: Array<TemplateResult<1>> = [];
    result.push(this._renderPageButton());
    if (this.showPageChange) {
      result.push(this._renderSimple());
    }
    if (this.showSizeChange) {
      result.push(html`<sl-select size="small" .hoist=${true} part="show-size-change" .value=${this.pageSize + ''}>
        ${repeat(this.pageSizeOptions, (value, _index) => html`<sl-option .value=${value + ''}>${value}</sl-option>`)}
      </sl-select>`);
    }
    return result;
  }
  private _eventDispose1: {
    dispose: () => void;
  };
  private _eventDispose2: {
    dispose: () => void;
  };
  firstUpdated(map: PropertyValues) {
    super.firstUpdated(map);
    let baseDiv = this.renderRoot.querySelector('div[part=base]') as HTMLElement;
    this._eventDispose1 = onEvent(baseDiv, 'sl-button[data-page-no]', 'click', async (event: MouseEvent) => {
      if (this.href) {
        // A click with a modifier key opens the page link in a new tab or window, the current page stays as it is
        if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) {
          return;
        }
        event.preventDefault();
      }
      let pageNo = ((event as any).delegateTarget as SlButton).getAttribute('data-page-no');
      let tempNo = parseInt(pageNo as string, 10);
      if (isNaN(tempNo)) {
        this.goToPageByKey(pageNo as string);
      } else {
        this.goToPage(tempNo);
      }
      });
      this._eventDispose2 = onEvent(baseDiv, 'sl-input,sl-select[part=show-size-change]', 'sl-change', (event: Event) => {
        let el = (event as any).delegateTarget as HTMLElement;
        //@ts-ignore
        const beforeEvent = this.emit('sl-page-before-change', { cancelable: true });
        if (!beforeEvent.defaultPrevented) {
          if (el.matches('sl-select[part=show-size-change]')) {
            this.pageSize = Number((el as any).value);
          } else {
            this.watchPageChange();
            let value = (el as any).value;
            if (isNaN(value)) {
              value = 1;
            }
            value = Number(value);
            if (value > this.pageCount) {
              value = this.pageCount;
            }
            (el as any).value = value;
            this.value = value;
          }
          //@ts-ignore
          this.emit('sl-page-change', {
            detail: { value: this.value }
          });
        }
      });

  }
  disconnectedCallback() {
    super.disconnectedCallback();
    this._eventDispose1?.dispose();
    this._eventDispose2?.dispose();
  }
  private goToPageByKey(pageKey: string) {
    let result = 1;
    pageKey = pageKey.toLowerCase();
    switch (pageKey) {
      case 'first':
        result = 1;
        break;
      case 'prev':
        result = this.value - 1;
        break;
      case 'next':
        result = this.value + 1;
        break;
      case 'last':
        result = this.pageCount;
        break;
      default:
        result = this.value;
    }
    this.goToPage(result);
  }
  goToPage(pageNo: number) {
    //@ts-ignore
    const event = this.emit('sl-page-before-change', { cancelable: true });
    if (!event.defaultPrevented) {
      if (!isNaN(pageNo)) {
        let tempValue = pageNo;
        if (tempValue <= 0) {
          tempValue = 1;
        } else if (tempValue > this.pageCount) {
          tempValue = this.pageCount;
        }
        this.value = tempValue;
        this._announceText = this.localize.term('goToPage', this.value, this.pageCount);
        //@ts-ignore
        this.emit('sl-page-change', {
          detail: { value: this.value }
        });
      }
    }
  }

  render() {
    return html`<div part="base" role="navigation" aria-label="${this.localize.term('pagination')}" page-align=${this.align}>
      <div role="status" aria-live="polite" aria-atomic="true" class="visually-hidden">${this._announceText}</div>
      <slot name="prefix"></slot>
      ${this.total == 0
        ? html`<div part="no-data"><slot name="no-data">${this.localize.term('paginationNoData')}</slot></div>`
        : html`
            ${this.showFirst
              ? html`<sl-tooltip content="${this.localize.term('firstPage')}"
                  ><sl-button part="first-button" size="small" ?disabled=${this.value == 1} data-page-no="first" variant="text"
                    .href=${this.pageHref(1)}
                    aria-label="${this.localize.term('firstPage')}"
                    ><slot name="first-icon"><sl-icon part="first" name="chevron-bar-left"></sl-icon></slot></sl-button
                ></sl-tooltip>`
              : nothing}
            <sl-tooltip content="${this.localize.term('previousPage')}">
              <sl-button part="prev-button" ?disabled=${this.value == 1} data-page-no="prev" size="small" left variant="text"
                .href=${this.pageHref(this.value - 1)}
                aria-label="${this.localize.term('previousPage')}"
                ><slot name="prev-icon"><sl-icon part="prev" name="chevron-left"></sl-icon></slot></sl-button
            ></sl-tooltip>
            <div part="pageWrap">${this.simple ? this._renderSimple() : this._renderPage()}</div>
            <sl-tooltip content="${this.localize.term('nextPage')}"
              ><sl-button part="next-button" size="small" ?disabled=${this.value + 1 > this.pageCount} data-page-no="next" right variant="text"
                .href=${this.pageHref(this.value + 1)}
                aria-label="${this.localize.term('nextPage')}"
                ><slot name="next-icon"><sl-icon part="next" name="chevron-right"></sl-icon></slot></sl-button
            ></sl-tooltip>
            ${this.showLast
              ? html`<sl-tooltip content="${this.localize.term('lastPage')}"
                  ><sl-button part="last-button" size="small" ?disabled=${this.value == this.pageCount} data-page-no="last" variant="text"
                    .href=${this.pageHref(this.pageCount)}
                    aria-label="${this.localize.term('lastPage')}"
                    ><slot name="last-icon"><sl-icon part="last" name="chevron-bar-right"></sl-icon></slot></sl-button
                ></sl-tooltip>`
              : nothing}
          `}
      <slot></slot>
    </div>`;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'sl-pagination': SlPagination;
  }
}
