import type { OptionalStateData } from "../../utils/state.ts"
import type { BrComponent } from "../component/component.ts"
import type { BrDefaultProvider, BrDefaultScope } from "../default/default.ts"
import type { BrElementOptions } from "../element/element.ts"
import type { BrInputOptions } from "../input/input.ts"
import type { Locale } from "../../locales/types.ts"
import {
	ChevronLeft,
	ChevronRight,
	FirstPage,
	LastPage,
	MoreHoriz,
} from "../../enums/icons.enum.ts"
import { isValidEnumValue } from "../../utils/enums.ts"
import { State } from "../../utils/state.ts"
import { createDefaultScope } from "../default/default.ts"
import { BrElement } from "../element/element.ts"
import { BrIcon } from "../icon/icon.ts"
import { BrInput } from "../input/input.ts"
import { resolveLocaleState } from "../../locales/context.ts"
import { formatLocaleTemplate } from "../../locales/types.ts"
import { syncChildren } from "../_utils.ts"
import './pagination.css.ts'

/** Visual style variant preset for `BrPagination`. */
export type BrPaginationVariant =
	(typeof BrPagination.Variant)[keyof typeof BrPagination.Variant]

/** Size preset for `BrPagination`. */
export type BrPaginationSize =
	(typeof BrPagination.Size)[keyof typeof BrPagination.Size]

/** Localizable ARIA and display labels used by `BrPagination`. */
export type BrPaginationLabels = {
	nav         ?: string
	first       ?: string
	previous    ?: string
	next        ?: string
	last        ?: string
	page        ?: (page: number) => string
	pageSize    ?: string
	goToPage    ?: string
	summary     ?: (start: number, end: number, total: number) => string
	pageSummary ?: (page: number, totalPages: number) => string
	emptySummary?: string
}

/** Internal descendant element options accepted by `BrPaginationOptions.parts`. */
export type BrPaginationParts = {
	summary ?: BrElementOptions<'div'>
	list    ?: BrElementOptions<'ol'>
	button  ?: BrElementOptions<'button'>
	ellipsis ?: BrElementOptions<'span'>
	pageInput?: BrInputOptions
	pageSize ?: BrElementOptions<'label'>
}

/**
 * Configuration options for `BrPagination`, supporting 1-based reactive `page`,
 * `totalPages` or `totalItems` + `pageSize`, optional `pageSizeOptions`,
 * `showPageInput`, and `showSummary`, ellipsis truncation via `siblingCount`
 * and `boundaryCount`, `showPrevNext`, `showFirstLast`, `hideOnSinglePage`,
 * `variant`, `size`, `disabled`, `labels`, `parts`, and change callbacks.
 */
export type BrPaginationOptions = BrElementOptions<'nav'> & {
	page            ?: OptionalStateData<number>
	totalPages      ?: OptionalStateData<number>
	totalItems      ?: OptionalStateData<number>
	pageSize        ?: OptionalStateData<number>
	pageSizeOptions ?: OptionalStateData<number[]>
	showPageInput   ?: OptionalStateData<boolean>
	showSummary     ?: OptionalStateData<boolean>
	siblingCount    ?: OptionalStateData<number>
	boundaryCount   ?: OptionalStateData<number>
	showPrevNext    ?: OptionalStateData<boolean>
	showFirstLast   ?: OptionalStateData<boolean>
	hideOnSinglePage?: OptionalStateData<boolean>
	disabled        ?: OptionalStateData<boolean>
	variant         ?: OptionalStateData<BrPaginationVariant>
	size            ?: OptionalStateData<BrPaginationSize>
	ariaLabel       ?: OptionalStateData<string>
	ariaLabelledBy  ?: OptionalStateData<string>
	ariaDescribedBy ?: OptionalStateData<string>
	labels          ?: BrPaginationLabels
	parts           ?: BrPaginationParts
	onChange        ?: (page: number) => unknown
	onPageSizeChange?: (pageSize: number) => unknown
}

/** Scoped default options inherited by descendant `BrPagination` instances via `BrPagination.Default`. */
export type BrPaginationDefaultOptions = Pick<
	BrPaginationOptions,
	| 'style'
	| 'variant'
	| 'size'
	| 'siblingCount'
	| 'boundaryCount'
	| 'showPrevNext'
	| 'showFirstLast'
	| 'hideOnSinglePage'
	| 'showPageInput'
	| 'showSummary'
	| 'pageSize'
	| 'labels'
>

const _paginationDefault: BrDefaultScope<BrPaginationDefaultOptions> = createDefaultScope(
	'br:pagination:default'
)

type _RangeToken = number | 'start-ellipsis' | 'end-ellipsis'

function _readOption<T>(v: OptionalStateData<T> | undefined): T | undefined {
	return v instanceof State ? v.value : v
}

function _setAttrOrRemove(el: Element, attr: string, value: string | undefined): void {
	if (value === undefined || value === '') {
		el.removeAttribute(attr)
	}
	else {
		el.setAttribute(attr, value)
	}
}

function _range(start: number, end: number): number[] {
	const out: number[] = []
	for (let i = start; i <= end; i++) {
		out.push(i)
	}
	return out
}

function _buildPageTokens(
	currentPage: number,
	totalPages: number,
	siblingCount: number,
	boundaryCount: number
): _RangeToken[] {
	if (totalPages <= 0) {
		return []
	}

	const startPages = _range(1, Math.min(boundaryCount, totalPages))
	const endPages = _range(
		Math.max(totalPages - boundaryCount + 1, boundaryCount + 1),
		totalPages
	)

	const siblingsStart = Math.max(
		Math.min(
			currentPage - siblingCount,
			totalPages - boundaryCount - siblingCount * 2 - 1
		),
		boundaryCount + 2
	)

	const siblingsEnd = Math.min(
		Math.max(
			currentPage + siblingCount,
			boundaryCount + siblingCount * 2 + 2
		),
		endPages.length > 0 ? endPages[0]! - 2 : totalPages - 1
	)

	const tokens: _RangeToken[] = [...startPages]

	if (siblingsStart > boundaryCount + 2) {
		tokens.push('start-ellipsis')
	}
	else if (boundaryCount + 1 < totalPages - boundaryCount) {
		tokens.push(boundaryCount + 1)
	}

	if (siblingsStart <= siblingsEnd) {
		tokens.push(..._range(siblingsStart, siblingsEnd))
	}

	if (siblingsEnd < totalPages - boundaryCount - 1) {
		tokens.push('end-ellipsis')
	}
	else if (totalPages - boundaryCount > boundaryCount) {
		tokens.push(totalPages - boundaryCount)
	}

	tokens.push(...endPages)
	return tokens
}

/**
 * Accessible page navigation component (`<nav aria-label="Pagination">`) supporting
 * direct `totalPages` or computed `totalItems` + `pageSize`, optional item-range
 * summary and page-size selector, ellipsis truncation, and reactive `State<number>` sync.
 */
export class BrPagination extends BrElement<'nav'> {
	#ref               ?: HTMLElement
	#options            : BrPaginationOptions
	#resolvedOptions   ?: BrPaginationOptions
	#localeState       ?: State<Locale>
	#summaryComp       ?: BrElement<'div'>
	#listComp          ?: BrElement<'ol'>
	#pageSizeComp      ?: BrElement<'label'>
	#pageSizeCleanup   ?: () => void
	#itemComps          : BrComponent<any>[] = []
	#itemCleanups       : (() => void)[] = []
	#subscribers        : (() => void)[] = []
	#internalPage       = 1
	#internalPageSize   = 10
	#hasInternalPage    = false
	#hasInternalSize    = false
	#syncingState       = false

	/** Creates a pagination component with optional `BrPaginationOptions`. */
	constructor(options: BrPaginationOptions = {}) {
		super('nav', options, undefined, _paginationDefault.key)
		this.#options = options
		super.onCreate((ref) => this.#onCreate(ref))
		super.onRemove(() => this.#onRemove())
	}

	/** Active page size (items per page, minimum `1`, default `10`). */
	public get pageSize(): number {
		const opt = this.#resolvedOptions ?? this.#options
		const raw = this.#hasInternalSize
			? this.#internalPageSize
			: _readOption(opt.pageSize)
		if (raw !== undefined && Number.isFinite(raw) && raw >= 1) {
			return Math.floor(raw)
		}

		return 10
	}

	/** Configured `totalItems` count when provided, or `undefined`. */
	public get totalItems(): number | undefined {
		const opt = this.#resolvedOptions ?? this.#options
		const raw = _readOption(opt.totalItems)
		if (raw !== undefined && Number.isFinite(raw)) {
			return Math.max(0, Math.floor(raw))
		}

		return undefined
	}

	/** Effective total number of pages (from `totalPages` or `Math.ceil(totalItems / pageSize)`). */
	public get totalPages(): number {
		const opt = this.#resolvedOptions ?? this.#options
		const explicit = _readOption(opt.totalPages)
		if (explicit !== undefined && Number.isFinite(explicit)) {
			return Math.max(0, Math.floor(explicit))
		}

		const items = this.totalItems
		if (items !== undefined) {
			return items === 0 ? 0 : Math.ceil(items / this.pageSize)
		}

		return 1
	}

	/** Current 1-based page clamped to `1..Math.max(1, totalPages)`. */
	public get page(): number {
		const opt = this.#resolvedOptions ?? this.#options
		const raw = this.#hasInternalPage
			? this.#internalPage
			: _readOption(opt.page)
		const parsed = raw !== undefined && Number.isFinite(raw)
			? Math.floor(raw)
			: 1
		const max = Math.max(1, this.totalPages)
		return Math.min(Math.max(1, parsed), max)
	}

	/** 1-based index of the first item on the current page, or `0` when `totalItems` is `0`. */
	public get rangeStart(): number {
		const items = this.totalItems
		if (items === undefined || items === 0) {
			return 0
		}

		return (this.page - 1) * this.pageSize + 1
	}

	/** 1-based index of the last item on the current page, or `0` when `totalItems` is `0`. */
	public get rangeEnd(): number {
		const items = this.totalItems
		if (items === undefined || items === 0) {
			return 0
		}

		return Math.min(this.page * this.pageSize, items)
	}

	/** Whether the entire pagination control is disabled. */
	public get disabled(): boolean {
		const opt = this.#resolvedOptions ?? this.#options
		return Boolean(_readOption(opt.disabled))
	}

	/** Navigates to the specified 1-based `page` (clamped to valid bounds). */
	public goTo(page: number): void {
		if (this.disabled || this.totalPages <= 0 || !Number.isFinite(page)) {
			return
		}

		const next = Math.min(Math.max(1, Math.floor(page)), this.totalPages)
		const prev = this.page
		if (next === prev) {
			return
		}

		this.#commitPage(next, true)
	}

	/** Navigates to the next page if available. */
	public next(): void {
		this.goTo(this.page + 1)
	}

	/** Navigates to the previous page if available. */
	public previous(): void {
		this.goTo(this.page - 1)
	}

	/** Navigates to the first page (`1`). */
	public first(): void {
		this.goTo(1)
	}

	/** Navigates to the last page (`totalPages`). */
	public last(): void {
		this.goTo(this.totalPages)
	}

	/** Updates `pageSize`, re-clamps the current page, and notifies change callbacks. */
	public setPageSize(size: number): void {
		if (this.disabled || !Number.isFinite(size) || size < 1) {
			return
		}

		const nextSize = Math.floor(size)
		const prevSize = this.pageSize
		if (nextSize === prevSize) {
			return
		}

		const prevPage = this.page
		const opt = this.#resolvedOptions ?? this.#options

		if (opt.pageSize instanceof State) {
			this.#hasInternalSize = false
			this.#syncingState = true
			try {
				opt.pageSize.set(nextSize)
			}
			finally {
				this.#syncingState = false
			}
		}
		else {
			this.#hasInternalSize = true
			this.#internalPageSize = nextSize
		}

		const clampedPage = this.page
		const pageChanged = clampedPage !== prevPage
		if (pageChanged) {
			this.#commitPage(clampedPage, false)
		}

		this.#render()
		opt.onPageSizeChange?.(nextSize)
		if (pageChanged) {
			opt.onChange?.(clampedPage)
		}
	}

	#commitPage(next: number, emitAndRender: boolean): void {
		const opt = this.#resolvedOptions ?? this.#options
		if (opt.page instanceof State) {
			this.#hasInternalPage = false
			if (opt.page.value !== next) {
				this.#syncingState = true
				try {
					opt.page.set(next)
				}
				finally {
					this.#syncingState = false
				}
			}
		}
		else {
			this.#hasInternalPage = true
			this.#internalPage = next
		}

		if (emitAndRender) {
			this.#render()
			opt.onChange?.(next)
		}
	}

	#clearItems(): void {
		this.#itemCleanups.forEach(fn => fn())
		this.#itemCleanups = []
		this.#itemComps.forEach(c => c.remove())
		this.#itemComps = []
	}

	#clearPageSize(): void {
		this.#pageSizeCleanup?.()
		this.#pageSizeCleanup = undefined
		this.#pageSizeComp?.remove()
		this.#pageSizeComp = undefined
	}

	#createNavButton(
		content: BrComponent<any> | string,
		ariaLabel: string,
		isDisabled: boolean,
		isCurrent: boolean,
		onClick: () => void
	): HTMLLIElement {
		const opt = this.#resolvedOptions ?? this.#options
		const btnComp = new BrElement('button', opt.parts?.button, [content])
		const btnEl = btnComp.element()
		if (btnEl.getAttribute('type') === null) {
			btnEl.setAttribute('type', 'button')
			btnEl.type = 'button'
		}

		btnEl.setAttribute('aria-label', ariaLabel)

		if (isCurrent) {
			btnEl.setAttribute('aria-current', 'page')
		}

		if (isDisabled) {
			btnEl.disabled = true
			btnEl.setAttribute('disabled', '')
			btnEl.setAttribute('aria-disabled', 'true')
		}

		const handler = (): void => {
			if (!isDisabled && !isCurrent) {
				onClick()
			}
		}

		btnEl.addEventListener('click', handler)
		this.#itemCleanups.push(() => btnEl.removeEventListener('click', handler))

		const liComp = new BrElement('li', {}, [btnComp])
		this.#itemComps.push(liComp)
		return liComp.element()
	}

	#createEllipsis(): HTMLLIElement {
		const opt = this.#resolvedOptions ?? this.#options
		const spanComp = new BrElement('span', opt.parts?.ellipsis, [new BrIcon(MoreHoriz)])
		const spanEl = spanComp.element()
		spanEl.setAttribute(BrPagination.Attributes.Ellipsis, '')
		spanEl.setAttribute('aria-hidden', 'true')

		const liComp = new BrElement('li', {}, [spanComp])
		this.#itemComps.push(liComp)
		return liComp.element()
	}

	#createPageInputItem(
		currentPage: number,
		totalPages: number,
		isDisabled: boolean,
		ariaLabel: string
	): HTMLLIElement {
		const opt = this.#resolvedOptions ?? this.#options
		const maxPage = Math.max(1, totalPages)
		const inputSize = _readOption(opt.size) === BrPagination.Size.Small
			? BrInput.Size.Small
			: BrInput.Size.Medium

		let committed = false
		const commitInput = (): void => {
			if (committed) {
				return
			}

			const trimmed = inputComp.value.trim()
			if (trimmed === '') {
				inputComp.value = String(this.page)
				return
			}

			const parsed = Number(trimmed)
			if (Number.isFinite(parsed)) {
				const prev = this.page
				this.goTo(parsed)
				if (this.page !== prev) {
					committed = true
					return
				}
			}

			inputComp.value = String(this.page)
		}

		const inputComp = new BrInput({
			...opt.parts?.pageInput,
			type       : BrInput.Type.Number,
			inputMode  : BrInput.InputMode.Numeric,
			min        : 1,
			max        : maxPage,
			step       : 1,
			value      : String(currentPage),
			variant    : opt.variant,
			size       : inputSize,
			disabled   : isDisabled,
			ariaLabel,
			inputEvents: {
				keydown: (ev) => {
					if ((ev as KeyboardEvent).key === 'Enter') {
						ev.preventDefault?.()
						commitInput()
					}
				},
				change: () => commitInput(),
				blur  : () => commitInput(),
			},
		})
		inputComp.element()
		inputComp.input?.setAttribute('aria-current', 'page')

		const liComp = new BrElement('li', {}, [inputComp])
		const liEl = liComp.element()
		liEl.setAttribute(BrPagination.Attributes.PageInput, '')
		this.#itemComps.push(liComp)
		return liEl
	}

	#renderSummary(): HTMLDivElement | undefined {
		const opt = this.#resolvedOptions ?? this.#options
		if (!_readOption(opt.showSummary)) {
			this.#summaryComp?.remove()
			this.#summaryComp = undefined
			return undefined
		}

		const labels = opt.labels
		const locale = this.#localeState?.value.pagination
		const items = this.totalItems
		let text: string

		if (items !== undefined) {
			if (items === 0) {
				text = labels?.emptySummary ?? locale?.emptySummary ?? '0 items'
			}
			else {
				const start = this.rangeStart
				const end = this.rangeEnd
				text = labels?.summary
					? labels.summary(start, end, items)
					: locale
						? formatLocaleTemplate(
							locale.summary,
							{ start, end, total: items },
							start,
							end,
							items
						)
						: `Showing ${start}–${end} of ${items}`
			}
		}
		else {
			const total = this.totalPages
			text = labels?.pageSummary
				? labels.pageSummary(this.page, total)
				: locale
					? formatLocaleTemplate(
						locale.pageSummary,
						{ page: this.page, totalPages: total },
						this.page,
						total
					)
					: `Page ${this.page} of ${total}`
		}

		const comp = this.#summaryComp ?? new BrElement('div', opt.parts?.summary)
		this.#summaryComp = comp
		const el = comp.element()
		el.setAttribute(BrPagination.Attributes.Summary, '')
		el.textContent = text
		return el
	}

	#renderPageSize(): HTMLLabelElement | undefined {
		const opt = this.#resolvedOptions ?? this.#options
		const rawOptions = _readOption(opt.pageSizeOptions)
		if (!rawOptions || rawOptions.length === 0) {
			this.#clearPageSize()
			return undefined
		}

		this.#clearPageSize()

		const currentSize = this.pageSize
		const uniqueSizes = Array.from(
			new Set(
				rawOptions
					.filter(n => Number.isFinite(n) && n >= 1)
					.map(n => Math.floor(n))
			)
		)
		if (!uniqueSizes.includes(currentSize)) {
			uniqueSizes.push(currentSize)
			uniqueSizes.sort((a, b) => a - b)
		}

		const selectEl = document.createElement('select')
		const labelText = opt.labels?.pageSize ?? this.#localeState?.value.pagination.pageSize ?? 'Per page'
		selectEl.setAttribute('aria-label', labelText)
		if (this.disabled) {
			selectEl.disabled = true
			selectEl.setAttribute('disabled', '')
		}

		for (const sizeVal of uniqueSizes) {
			const optionEl = document.createElement('option')
			optionEl.value = String(sizeVal)
			optionEl.textContent = String(sizeVal)
			if (sizeVal === currentSize) {
				optionEl.selected = true
				optionEl.setAttribute('selected', '')
			}
			selectEl.append(optionEl)
		}
		selectEl.value = String(currentSize)

		const onSelectChange = (): void => {
			const parsed = Number(selectEl.value)
			if (Number.isFinite(parsed) && parsed >= 1) {
				this.setPageSize(parsed)
			}
		}

		selectEl.addEventListener('change', onSelectChange)
		this.#pageSizeCleanup = () => {
			selectEl.removeEventListener('change', onSelectChange)
		}

		const labelComp = new BrElement('label', opt.parts?.pageSize)
		this.#pageSizeComp = labelComp
		const labelEl = labelComp.element()
		labelEl.setAttribute(BrPagination.Attributes.PageSize, '')

		const textSpan = document.createElement('span')
		textSpan.textContent = labelText
		labelEl.replaceChildren(textSpan, selectEl)
		return labelEl
	}

	#render(): void {
		const ref = this.#ref
		const listEl = this.#listComp?.element()
		if (!ref || !listEl) {
			return
		}

		const opt = this.#resolvedOptions ?? this.#options
		const total = this.totalPages
		const current = this.page
		const disabled = this.disabled
		const hideOnSingle = Boolean(_readOption(opt.hideOnSinglePage))

		if (hideOnSingle && total <= 1) {
			ref.setAttribute('hidden', '')
		}
		else {
			ref.removeAttribute('hidden')
		}

		if (disabled) {
			ref.setAttribute('aria-disabled', 'true')
		}
		else {
			ref.removeAttribute('aria-disabled')
		}

		this.#clearItems()

		const showPrevNext = _readOption(opt.showPrevNext) ?? true
		const showFirstLast = _readOption(opt.showFirstLast) ?? false
		const showPageInput = Boolean(_readOption(opt.showPageInput))
		const siblingCount = Math.max(0, Math.floor(_readOption(opt.siblingCount) ?? 1))
		const boundaryCount = Math.max(0, Math.floor(_readOption(opt.boundaryCount) ?? 1))
		const labels = opt.labels
		const locale = this.#localeState?.value.pagination

		const items: HTMLLIElement[] = []

		if (showFirstLast) {
			items.push(this.#createNavButton(
				new BrIcon(FirstPage),
				labels?.first ?? locale?.first ?? 'Go to first page',
				disabled || total <= 1 || current <= 1,
				false,
				() => this.first()
			))
		}

		if (showPrevNext) {
			items.push(this.#createNavButton(
				new BrIcon(ChevronLeft),
				labels?.previous ?? locale?.previous ?? 'Go to previous page',
				disabled || total <= 1 || current <= 1,
				false,
				() => this.previous()
			))
		}

		const tokens = _buildPageTokens(current, total, siblingCount, boundaryCount)
		for (const token of tokens) {
			if (token === 'start-ellipsis' || token === 'end-ellipsis') {
				items.push(this.#createEllipsis())
			}
			else if (showPageInput && token === current) {
				const goToLabel = labels?.goToPage ?? locale?.goToPage ?? 'Go to page'
				items.push(this.#createPageInputItem(
					current,
					total,
					disabled || total <= 1,
					goToLabel
				))
			}
			else {
				const pageLabel = labels?.page
					? labels.page(token)
					: locale
						? formatLocaleTemplate(locale.page, { page: token }, token)
						: `Page ${token}`
				items.push(this.#createNavButton(
					String(token),
					pageLabel,
					disabled,
					token === current,
					() => this.goTo(token)
				))
			}
		}

		if (showPrevNext) {
			items.push(this.#createNavButton(
				new BrIcon(ChevronRight),
				labels?.next ?? locale?.next ?? 'Go to next page',
				disabled || total <= 1 || current >= total,
				false,
				() => this.next()
			))
		}

		if (showFirstLast) {
			items.push(this.#createNavButton(
				new BrIcon(LastPage),
				labels?.last ?? locale?.last ?? 'Go to last page',
				disabled || total <= 1 || current >= total,
				false,
				() => this.last()
			))
		}

		listEl.replaceChildren(...items)

		const sections: HTMLElement[] = []
		const summaryEl = this.#renderSummary()
		if (summaryEl) {
			sections.push(summaryEl)
		}
		sections.push(listEl)
		const pageSizeEl = this.#renderPageSize()
		if (pageSizeEl) {
			sections.push(pageSizeEl)
		}

		syncChildren(ref, sections)
	}

	#onCreate(ref: HTMLElement): void {
		const opt = _paginationDefault.resolve(this.#options) ?? {}
		this.#resolvedOptions = opt
		this.#localeState = resolveLocaleState(ref)
		this.#ref = ref
		ref.classList.add(BrPagination.Classes.Pagination)

		const listComp = new BrElement('ol', opt.parts?.list)
		this.#listComp = listComp

		const applyVariant = (raw: BrPaginationVariant | undefined): void => {
			const next = isValidEnumValue(raw, BrPagination.Variant)
				? raw
				: BrPagination.Variant.Outlined
			ref.setAttribute(BrPagination.Attributes.Variant, next)
		}

		if (opt.variant instanceof State) {
			applyVariant(opt.variant.value)
			this.#subscribers.push(opt.variant.subscribe(applyVariant))
		}
		else {
			applyVariant(opt.variant)
		}

		const applySize = (raw: BrPaginationSize | undefined): void => {
			const next = isValidEnumValue(raw, BrPagination.Size)
				? raw
				: BrPagination.Size.Medium
			ref.setAttribute(BrPagination.Attributes.Size, next)
		}

		if (opt.size instanceof State) {
			applySize(opt.size.value)
			this.#subscribers.push(opt.size.subscribe((raw) => {
				applySize(raw)
				this.#render()
			}))
		}
		else {
			applySize(opt.size)
		}

		const applyAria = (): void => {
			const explicitLabel = _readOption(opt.ariaLabel)
			const labelledBy = _readOption(opt.ariaLabelledBy)
			if (labelledBy) {
				ref.setAttribute('aria-labelledby', labelledBy)
				_setAttrOrRemove(ref, 'aria-label', explicitLabel)
			}
			else {
				ref.removeAttribute('aria-labelledby')
				ref.setAttribute(
					'aria-label',
					explicitLabel ?? opt.labels?.nav ?? this.#localeState?.value.pagination.nav ?? 'Pagination'
				)
			}

			_setAttrOrRemove(ref, 'aria-describedby', _readOption(opt.ariaDescribedBy))
		}

		applyAria()
		for (const prop of [opt.ariaLabel, opt.ariaLabelledBy, opt.ariaDescribedBy]) {
			if (prop instanceof State) {
				this.#subscribers.push(prop.subscribe(applyAria))
			}
		}

		this.#subscribers.push(this.#localeState.subscribe(() => {
			applyAria()
			this.#render()
		}))

		const rerenderProps = [
			opt.page,
			opt.totalPages,
			opt.totalItems,
			opt.pageSize,
			opt.pageSizeOptions,
			opt.showPageInput,
			opt.showSummary,
			opt.siblingCount,
			opt.boundaryCount,
			opt.showPrevNext,
			opt.showFirstLast,
			opt.hideOnSinglePage,
			opt.disabled,
		]
		for (const prop of rerenderProps) {
			if (prop instanceof State) {
				this.#subscribers.push(prop.subscribe(() => {
					if (!this.#syncingState) {
						this.#render()
					}
				}))
			}
		}

		this.#render()
	}

	#onRemove(): void {
		this.#subscribers.forEach(fn => fn())
		this.#subscribers = []
		this.#clearItems()
		this.#clearPageSize()
		this.#summaryComp?.remove()
		this.#summaryComp = undefined
		this.#listComp?.remove()
		this.#listComp = undefined
		this.#ref = undefined
		this.#resolvedOptions = undefined
	}

	/** Scoped default provider propagating `BrPaginationDefaultOptions` to descendant paginations. */
	public static Default: BrDefaultProvider<BrPaginationDefaultOptions> =
		_paginationDefault.Default

	/** CSS class names used by `BrPagination`. */
	public static Classes = {
		Pagination: 'br:pagination',
	} as const

	/** Custom attributes managed by `BrPagination`. */
	public static Attributes = {
		Variant : 'br:variant',
		Size    : 'br:size',
		Summary : 'br:summary',
		Ellipsis : 'br:ellipsis',
		PageInput: 'br:page-input',
		PageSize : 'br:page-size',
	} as const

	/** Visual style variant presets for `BrPagination`. */
	public static Variant = {
		Outlined   : 'outlined',
		Tonal      : 'tonal',
		Transparent: 'transparent',
	} as const

	/** Size presets for `BrPagination`. */
	public static Size = {
		Small : 'small',
		Medium: 'medium',
	} as const
}
