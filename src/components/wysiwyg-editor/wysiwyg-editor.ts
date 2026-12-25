import type { Locale } from "../../locales/types.ts"
import type { OptionalStateData } from "../../utils/state.ts"
import type { BrDefaultProvider, BrDefaultScope } from "../default/default.ts"
import type { BrElementOptions } from "../element/element.ts"
import type { BrScrollAreaOptions } from "../scroll-area/scroll-area.ts"
import type { InputVariant } from "../_input.ts"
import type {
	BrWysiwygAlign,
	BrWysiwygBlockIndentPayload,
	BrWysiwygBlockType,
	BrWysiwygColumnsPayload,
	BrWysiwygColumnTrack,
	BrWysiwygColumnUnit,
	BrWysiwygCommand,
	BrWysiwygImageAlign,
	BrWysiwygImagePayload,
	BrWysiwygImagePosition,
	BrWysiwygLinkPayload,
	BrWysiwygTablePayload,
	EditorFormatState,
} from "./_commands.ts"
import type { BuiltRuler } from "./_ruler.ts"
import type {
	BrWysiwygToolbarItem,
	BuiltContextOverlays,
	BuiltToolbar,
	ContextBlockKind,
	ImageResizeCorner,
	ToolbarHost,
} from "./_toolbar.ts"
import { resolveLocaleState } from "../../locales/context.ts"
import { isState, State } from "../../utils/state.ts"
import { isValidEnumValue } from "../../utils/enums.ts"
import { createDefaultScope } from "../default/default.ts"
import { withoutDefaults } from "../component/component.ts"
import { BrElement } from "../element/element.ts"
import { BrScrollArea } from "../scroll-area/scroll-area.ts"
import { InputVariant as _InputVariant } from "../_input.ts"
import {
	adjustColumnsCount,
	applyInlineColor,
	applyInlineFontFamily,
	applyInlineFontSize,
	applyLink,
	clearFormatting,
	createDefaultFormatState,
	findAncestor,
	findAncestorTag,
	getActiveRange,
	indentList,
	insertColumns,
	insertHorizontalRule,
	insertImage,
	insertPageBreak,
	insertSanitizedHtml,
	insertTable,
	navigateTableCell,
	queryFormatState,
	removeLink,
	setBlockAlign,
	setBlockIndent,
	setBlockMargin,
	setBlockTextIndent,
	setBlockType,
	setColumnsCount,
	setColumnsTracks,
	tableAddColumn,
	tableAddRow,
	tableDelete,
	tableDeleteColumn,
	tableDeleteRow,
	tableToggleHeader,
	toggleInlineFormat,
	toggleList,
	unwrapColumns,
} from "./_commands.ts"
import {
	captureSelectionBookmark,
	EditorHistory,
	restoreSelectionBookmark,
} from "./_history.ts"
import {
	getWysiwygStandaloneCss,
	isLikelyUrl,
	plainTextToHtml,
	sanitizeHtml,
	sanitizeImageUrl,
	wrapWysiwygHtml,
	WYSIWYG_CLASSES,
} from "./_sanitizer.ts"
import { buildMarginRuler } from "./_ruler.ts"
import {
	buildContextOverlays,
	buildToolbarControls,
	DEFAULT_FLOATING_ITEMS,
	DEFAULT_TOOLBAR_ITEMS,
} from "./_toolbar.ts"
import './wysiwyg-editor.css.ts'

export type {
	BrWysiwygAlign,
	BrWysiwygBlockIndentPayload,
	BrWysiwygBlockType,
	BrWysiwygColumnsPayload,
	BrWysiwygColumnTrack,
	BrWysiwygColumnUnit,
	BrWysiwygCommand,
	BrWysiwygImageAlign,
	BrWysiwygImagePayload,
	BrWysiwygImagePosition,
	BrWysiwygLinkPayload,
	BrWysiwygTablePayload,
	BrWysiwygToolbarItem,
	EditorFormatState,
}
export {
	DEFAULT_FLOATING_ITEMS,
	DEFAULT_TOOLBAR_ITEMS,
	getWysiwygStandaloneCss,
	sanitizeHtml,
	WYSIWYG_CLASSES,
}

/** Visual container variant preset for `BrWysiwygEditor`. */
export type BrWysiwygEditorVariant = InputVariant

/** Toolbar display mode preset for `BrWysiwygEditor`. */
export type BrWysiwygEditorToolbar =
	(typeof BrWysiwygEditor.Toolbar)[keyof typeof BrWysiwygEditor.Toolbar]

/** Internal descendant element options accepted by `BrWysiwygEditorOptions.parts`. */
export type BrWysiwygEditorParts = {
	toolbar        ?: BrScrollAreaOptions
	ruler          ?: BrElementOptions<'div'>
	floatingToolbar?: BrElementOptions<'div'>
	contextBar     ?: BrElementOptions<'div'>
	content        ?: BrElementOptions<'div'>
}

/**
 * Configuration options for `BrWysiwygEditor`, supporting reactive HTML `value`,
 * configurable top/floating toolbars, tables, multi-column blocks, printable page
 * breaks, links, image uploads, and scoped `BrWysiwygEditor.Default` inheritance.
 */
export type BrWysiwygEditorOptions = Omit<BrElementOptions<'div'>, 'id'> & {
	id             ?: OptionalStateData<string>
	name           ?: OptionalStateData<string>
	value          ?: OptionalStateData<string>
	placeholder    ?: OptionalStateData<string>
	variant        ?: OptionalStateData<BrWysiwygEditorVariant>
	toolbar        ?: OptionalStateData<BrWysiwygEditorToolbar>
	toolbarScroll  ?: OptionalStateData<boolean>
	toolbarItems   ?: readonly BrWysiwygToolbarItem[]
	floatingItems  ?: readonly BrWysiwygToolbarItem[]
	ruler          ?: OptionalStateData<boolean>
	paper          ?: OptionalStateData<boolean>
	minHeight      ?: OptionalStateData<string>
	maxHeight      ?: OptionalStateData<string>
	disabled       ?: OptionalStateData<boolean>
	readOnly       ?: OptionalStateData<boolean>
	spellcheck     ?: OptionalStateData<boolean>
	autofocus      ?: OptionalStateData<boolean>
	maxImageSize   ?: number
	onImageUpload  ?: (file: File) => string | Promise<string>
	onChange       ?: (html: string) => unknown
	ariaLabel      ?: OptionalStateData<string>
	ariaLabelledBy ?: OptionalStateData<string>
	ariaDescribedBy?: OptionalStateData<string>
	ariaInvalid    ?: OptionalStateData<boolean>
	labels         ?: Partial<Locale['wysiwygEditor']>
	parts          ?: BrWysiwygEditorParts
}

/** Scoped default options inherited via `BrWysiwygEditor.Default`. */
export type BrWysiwygEditorDefaultOptions = Pick<
	BrWysiwygEditorOptions,
	| 'style'
	| 'variant'
	| 'toolbar'
	| 'toolbarScroll'
	| 'toolbarItems'
	| 'floatingItems'
	| 'ruler'
	| 'paper'
	| 'placeholder'
	| 'minHeight'
	| 'maxHeight'
	| 'disabled'
	| 'readOnly'
	| 'spellcheck'
	| 'maxImageSize'
	| 'onImageUpload'
	| 'ariaDescribedBy'
	| 'ariaInvalid'
	| 'labels'
>

const DEFAULT_MAX_IMAGE_SIZE = 5 * 1024 * 1024
let _editorIdCounter = 0

const _wysiwygEditorDefault: BrDefaultScope<BrWysiwygEditorDefaultOptions> = createDefaultScope(
	'br:wysiwyg-editor:default'
)

function _readStateVal<T>(input: OptionalStateData<T>): T | undefined {
	return isState(input) ? input.value : input
}

/**
 * Rich-text WYSIWYG HTML editor built on native `contenteditable` and `Selection`/`Range`
 * APIs with sanitized semantic HTML output, undo/redo history, tables, multi-column blocks,
 * printable page breaks, link editing, image upload/resize, and top/floating toolbars.
 */
export class BrWysiwygEditor extends BrElement<'div'> {
	#ref             ?: HTMLDivElement
	#ref_content     ?: HTMLDivElement
	#ref_content_el  ?: BrElement<'div'>
	#ref_toolbar_el      ?: BrScrollArea
	#ref_ruler_host_el   ?: BrElement<'div'>
	#ref_guide_el        ?: BrElement<'div'>
	#ref_floating_el     ?: BrElement<'div'>
	#ref_context_host_el ?: BrElement<'div'>
	#contextOverlays     ?: BuiltContextOverlays
	#builtRuler          ?: BuiltRuler
	#topBuilt            ?: BuiltToolbar
	#floatingBuilt       ?: BuiltToolbar
	#options              : BrWysiwygEditorOptions
	#resolvedOptions     ?: BrWysiwygEditorOptions
	#subscribers          : (() => void)[] = []
	#docCleanups          : (() => void)[] = []
	#history              = new EditorHistory()
	#formatState          = new State<EditorFormatState>(createDefaultFormatState())
	#canUndoState         = new State(false)
	#canRedoState         = new State(false)
	#disabledState        = new State(false)
	#readOnlyState        = new State(false)
	#toolbarModeState     = new State<BrWysiwygEditorToolbar>('top')
	#toolbarScrollState   = new State(false)
	#rulerOptionState     = new State<boolean | undefined>(undefined)
	#dragGuideX           = new State<number | null>(null)
	#rulerBoundsLeft      = new State(0)
	#rulerBoundsRight     = new State(0)
	#floatingOpen         = new State(false)
	#selectedImage        = new State<HTMLImageElement | null>(null)
	#selectedPageBreak    = new State<HTMLHRElement | null>(null)
	#imageDragCleanup    ?: () => void
	#imageResizeObserver ?: ResizeObserver
	#savedRange       : Range | null = null
	#internalHtml     = ''
	#pendingValue    ?: string
	#syncingExternal  = false
	#scopeId          = `br-wysiwyg-${++_editorIdCounter}`

	/** Creates a WYSIWYG rich-text editor with optional `BrWysiwygEditorOptions`. */
	constructor(options: BrWysiwygEditorOptions = {}) {
		const { id: _id, ...wrapperOptions } = options
		super('div', wrapperOptions, undefined, _wysiwygEditorDefault.key)
		this.#options = options
		super.onCreate((ref) => this.#onCreate(ref))
		super.onRemove(() => this.#onRemove())
	}

	/** Underlying `contenteditable` surface element when mounted. */
	public get content(): HTMLDivElement | undefined {
		return this.#ref_content
	}

	/** Current sanitized HTML value of the editor. */
	public get value(): string {
		if (this.#ref_content) {
			return this.#internalHtml
		}

		const val = this.#options.value
		if (isState(val)) {
			return sanitizeHtml(val.value ?? '')
		}

		if (this.#pendingValue !== undefined) {
			return this.#pendingValue
		}

		return sanitizeHtml(val ?? '')
	}

	/** Sets the editor's HTML value (sanitized) and syncs any bound `State<string>`. */
	public set value(html: string) {
		this.setHtml(html)
	}

	/** Whether an undo step is currently available. */
	public get canUndo(): boolean {
		return this.#history.canUndo
	}

	/** Whether a redo step is currently available. */
	public get canRedo(): boolean {
		return this.#history.canRedo
	}

	/** Snapshot of formatting and structural states at the active caret/selection. */
	public get formatState(): Readonly<EditorFormatState> {
		return this.#formatState.value
	}

	/**
	 * Returns the current sanitized HTML string.
	 * When `style` is `true` (default), prepends the self-contained `<style>` block
	 * and wraps the body in `<div class="b7e4-doc">` for standalone `<iframe>` / print use.
	 * Pass `false` to retrieve only the body HTML without `<style>`.
	 */
	public getHtml(style = true): string {
		const body = this.value
		return style ? wrapWysiwygHtml(body) : body
	}

	/** Replaces editor contents with sanitized HTML, resetting history to the new state. */
	public setHtml(html: string): void {
		const clean = sanitizeHtml(html)
		const opt = this.#resolvedOptions ?? this.#options

		if (this.#ref_content) {
			if (this.#internalHtml !== clean) {
				this.#internalHtml = clean
				this.#renderHtmlToSurface(clean)
				this.#history.push(clean, undefined, { immediate: true })
				this.#syncHistoryStates()
				this.#refreshFormatState()
			}

			if (opt.value instanceof State && opt.value.value !== clean) {
				this.#syncingExternal = true
				try {
					opt.value.set(clean)
				}
				finally {
					this.#syncingExternal = false
				}
			}

			return
		}

		this.#pendingValue = clean
		if (opt.value instanceof State && opt.value.value !== clean) {
			opt.value.set(clean)
		}
	}

	/** Returns the plain text content of the editor surface. */
	public getText(): string {
		if (this.#ref_content) {
			return (this.#ref_content.textContent ?? '').replace(/\u200B/g, '')
		}

		return this.value.replace(/<[^>]*>/g, '')
	}

	/** Focuses the editable content surface. */
	public focus(options?: FocusOptions): void {
		this.#ref_content?.focus(options)
	}

	/** Blurs the editable content surface. */
	public blur(): void {
		this.#ref_content?.blur()
	}

	/** Reverts the last editing snapshot in the undo history stack. */
	public undo(): boolean {
		if (!this.#ref_content || this.#disabledState.value || this.#readOnlyState.value) {
			return false
		}

		const prev = this.#history.undo()
		if (!prev) {
			return false
		}

		this.#applyHistoryEntry(prev.html, prev.selection)
		return true
	}

	/** Reapplies the next editing snapshot in the redo history stack. */
	public redo(): boolean {
		if (!this.#ref_content || this.#disabledState.value || this.#readOnlyState.value) {
			return false
		}

		const next = this.#history.redo()
		if (!next) {
			return false
		}

		this.#applyHistoryEntry(next.html, next.selection)
		return true
	}

	/** Inserts sanitized HTML at the current caret or selection. */
	public insertHtml(html: string): boolean {
		return this.exec('insertHtml', html)
	}

	/** Inserts a semantic `<table>` at the current caret. */
	public insertTable(rows = 3, cols = 3, header = true): boolean {
		return this.exec('table', { rows, cols, header })
	}

	/** Inserts an inline CSS-grid multi-column block (any count or custom `1fr`/`px` tracks). */
	public insertColumns(
		countOrTracks: number | (string | BrWysiwygColumnTrack)[] | BrWysiwygColumnsPayload = 2
	): boolean {
		return this.exec('columns', countOrTracks)
	}

	/** Updates the active multi-column block's grid tracks (`1fr` / `<N>px`) and column count. */
	public setColumnsTracks(
		tracks: (string | BrWysiwygColumnTrack)[] | BrWysiwygColumnsPayload
	): boolean {
		return this.exec('columnsSetTracks', tracks)
	}

	/** Inserts a printable page break divider at the current caret. */
	public insertPageBreak(): boolean {
		return this.exec('pageBreak')
	}

	/** Marks this editor as the active print target and invokes `window.print()`. */
	public print(): void {
		if (typeof window === 'undefined' || typeof window.print !== 'function') {
			return
		}

		const root = this.#ref
		if (root) {
			root.setAttribute('data-br-printing', 'true')
			document.body?.setAttribute('data-br-wysiwyg-printing', 'true')
		}

		const cleanup = () => {
			root?.removeAttribute('data-br-printing')
			document.body?.removeAttribute('data-br-wysiwyg-printing')
			window.removeEventListener('afterprint', cleanup)
		}

		window.addEventListener('afterprint', cleanup)
		try {
			window.print()
		}
		finally {
			setTimeout(cleanup, 100)
		}
	}

	/** Opens the modal HTML source viewer/editor dialog. */
	public openHtmlDialog(): void {
		if (this.#disabledState.value) {
			return
		}

		this.#topBuilt?.openSource()
	}

	/** Executes a formatting, insertion, table, column, history, source, or print command. */
	public exec(command: BrWysiwygCommand, arg?: unknown): boolean {
		if (command === 'source') {
			if (this.#disabledState.value) {
				return false
			}

			this.openHtmlDialog()
			return true
		}

		if (command === 'print') {
			if (this.#disabledState.value) {
				return false
			}

			this.print()
			return true
		}

		if (!this.#ref_content || this.#disabledState.value || this.#readOnlyState.value) {
			return false
		}

		if (command === 'undo') {
			return this.undo()
		}

		if (command === 'redo') {
			return this.redo()
		}

		const root = this.#ref_content
		const saved = this.#savedRange
		let changed = false

		switch (command) {
			case 'bold':
				changed = toggleInlineFormat(root, 'bold', saved)
				break
			case 'italic':
				changed = toggleInlineFormat(root, 'italic', saved)
				break
			case 'underline':
				changed = toggleInlineFormat(root, 'underline', saved)
				break
			case 'strike':
				changed = toggleInlineFormat(root, 'strike', saved)
				break
			case 'code':
				changed = toggleInlineFormat(root, 'code', saved)
				break
			case 'fontSize':
				changed = applyInlineFontSize(root, arg as string | null, saved)
				break
			case 'fontFamily':
				changed = applyInlineFontFamily(root, arg as string | null, saved)
				break
			case 'color':
				changed = applyInlineColor(root, 'color', arg as string | null, saved)
				break
			case 'background':
				changed = applyInlineColor(root, 'background-color', arg as string | null, saved)
				break
			case 'clearFormat':
				changed = clearFormatting(root, saved)
				break
			case 'paragraph':
				changed = setBlockType(root, 'p', saved)
				break
			case 'h1':
				changed = setBlockType(root, 'h1', saved)
				break
			case 'h2':
				changed = setBlockType(root, 'h2', saved)
				break
			case 'h3':
				changed = setBlockType(root, 'h3', saved)
				break
			case 'blockquote':
				changed = setBlockType(root, 'blockquote', saved)
				break
			case 'codeBlock':
				changed = setBlockType(root, 'pre', saved)
				break
			case 'alignLeft':
				changed = setBlockAlign(root, 'left', saved)
				break
			case 'alignCenter':
				changed = setBlockAlign(root, 'center', saved)
				break
			case 'alignRight':
				changed = setBlockAlign(root, 'right', saved)
				break
			case 'alignJustify':
				changed = setBlockAlign(root, 'justify', saved)
				break
			case 'marginLeft':
				changed = setBlockMargin(root, 'left', Number(arg) || 0, saved)
				break
			case 'marginRight':
				changed = setBlockMargin(root, 'right', Number(arg) || 0, saved)
				break
			case 'textIndent':
				changed = setBlockTextIndent(root, Number(arg) || 0, saved)
				break
			case 'blockIndent':
				if (arg && typeof arg === 'object') {
					changed = setBlockIndent(root, arg as BrWysiwygBlockIndentPayload, saved)
				}

				break
			case 'bulletList':
				changed = toggleList(root, 'ul', saved)
				break
			case 'orderedList':
				changed = toggleList(root, 'ol', saved)
				break
			case 'indent':
				changed = indentList(root, 'in', saved)
				break
			case 'outdent':
				changed = indentList(root, 'out', saved)
				break
			case 'link': {
				const payload = typeof arg === 'string'
					? { href: arg }
					: (arg as BrWysiwygLinkPayload | undefined)
				if (payload?.href) {
					changed = applyLink(root, payload, saved)
				}

				break
			}
			case 'unlink':
				changed = removeLink(root, saved)
				break
			case 'image': {
				const payload = typeof arg === 'string'
					? { src: arg }
					: (arg as BrWysiwygImagePayload | undefined)
				if (payload?.src) {
					changed = insertImage(root, payload, saved)
				}

				break
			}
			case 'horizontalRule':
				changed = insertHorizontalRule(root, saved)
				break
			case 'pageBreak':
				changed = insertPageBreak(root, saved)
				break
			case 'table': {
				const payload = (arg as BrWysiwygTablePayload | undefined) ?? { rows: 3, cols: 3 }
				changed = insertTable(root, payload, saved)
				break
			}
			case 'tableAddRowAbove':
				changed = tableAddRow(root, 'above', saved)
				break
			case 'tableAddRowBelow':
				changed = tableAddRow(root, 'below', saved)
				break
			case 'tableDeleteRow':
				changed = tableDeleteRow(root, saved)
				break
			case 'tableAddColumnLeft':
				changed = tableAddColumn(root, 'left', saved)
				break
			case 'tableAddColumnRight':
				changed = tableAddColumn(root, 'right', saved)
				break
			case 'tableDeleteColumn':
				changed = tableDeleteColumn(root, saved)
				break
			case 'tableToggleHeader':
				changed = tableToggleHeader(root, saved)
				break
			case 'tableDelete':
				changed = tableDelete(root, saved)
				break
			case 'columns':
				changed = insertColumns(
					root,
					typeof arg === 'number' || Array.isArray(arg) || (arg && typeof arg === 'object')
						? arg as number | (string | BrWysiwygColumnTrack)[] | BrWysiwygColumnsPayload
						: 2,
					saved
				)
				break
			case 'columnsSetCount':
				changed = setColumnsCount(root, typeof arg === 'number' ? arg : 2, saved)
				break
			case 'columnsSetTracks':
				if (Array.isArray(arg) || (arg && typeof arg === 'object')) {
					changed = setColumnsTracks(
						root,
						arg as (string | BrWysiwygColumnTrack)[] | BrWysiwygColumnsPayload,
						saved
					)
				}

				break
			case 'columnsAdd':
				changed = adjustColumnsCount(root, 1, saved)
				break
			case 'columnsRemove':
				changed = adjustColumnsCount(root, -1, saved)
				break
			case 'columnsUnwrap':
				changed = unwrapColumns(root, saved)
				break
			case 'insertHtml':
				if (typeof arg === 'string') {
					changed = insertSanitizedHtml(root, arg, saved)
				}

				break
		}

		this.#savedRange = null
		if (changed) {
			this.#commitFromSurface(true)
			this.#refreshFormatState()
			this.#updateContextTriggerPositions()
		}

		return changed
	}

	#onCreate(ref: HTMLDivElement): void {
		const opt = _wysiwygEditorDefault.resolve(this.#options) ?? this.#options
		this.#resolvedOptions = opt
		this.#ref = ref
		ref.classList.add(BrWysiwygEditor.Classes.Editor)

		this.#bindReactiveOptions(opt)

		const localeState = resolveLocaleState(ref)
		const labelsState: State<Locale['wysiwygEditor']> = State.computed(() => (
			opt.labels
				? { ...localeState.value.wysiwygEditor, ...opt.labels }
				: localeState.value.wysiwygEditor
		))
		const applyPageBreakLabel = (label: string) => {
			ref.style.setProperty('--br-wysiwyg-page-break-label', JSON.stringify(label))
		}
		applyPageBreakLabel(labelsState.value.pageBreak)
		this.#subscribers.push(
			labelsState.subscribe((next) => applyPageBreakLabel(next.pageBreak))
		)

		const host: ToolbarHost = {
			labels: labelsState,
			formatState: this.#formatState,
			canUndo: this.#canUndoState,
			canRedo: this.#canRedoState,
			disabled: this.#disabledState,
			readOnly: this.#readOnlyState,
			selectedImage: this.#selectedImage,
			selectedPageBreak: this.#selectedPageBreak,
			exec: (cmd, arg) => this.exec(cmd, arg),
			getHtml: () => this.getHtml(false),
			applyHtml: (html) => {
				const prev = this.#internalHtml
				this.setHtml(html)
				if (this.#internalHtml !== prev) {
					const curOpt = this.#resolvedOptions ?? this.#options
					curOpt.onChange?.(this.#internalHtml)
				}
			},
			saveSelection: () => this.#saveCurrentSelection(),
			getSelectedText: () => this.#getSelectedText(),
			onUploadFile: (file) => void this.#handleImageFile(file),
			onUpdateImage: (patch) => this.#updateSelectedImage(patch),
			onDeleteImage: () => this.#deleteSelectedImage(),
			onResizeImage: (corner, ev) => this.#startImageResize(corner, ev),
			onNudgeImageWidth: (deltaPx) => this.#nudgeSelectedImageWidth(deltaPx),
			onDeletePageBreak: () => this.#deleteSelectedPageBreak(),
			openLinkDialog: (anchor) => this.#openLinkDialog(anchor),
		}

		const topItems = opt.toolbarItems ?? DEFAULT_TOOLBAR_ITEMS
		const floatingItems = opt.floatingItems ?? DEFAULT_FLOATING_ITEMS
		this.#topBuilt = buildToolbarControls(topItems, host, `${this.#scopeId}-top`)
		this.#floatingBuilt = buildToolbarControls(floatingItems, host, `${this.#scopeId}-float`)

		const showTop = State.computed(() => {
			const mode = this.#toolbarModeState.value
			return mode === BrWysiwygEditor.Toolbar.Top || mode === BrWysiwygEditor.Toolbar.Both
		})
		const showFloating = State.computed(() => {
			const mode = this.#toolbarModeState.value
			return (
				(mode === BrWysiwygEditor.Toolbar.Floating || mode === BrWysiwygEditor.Toolbar.Both)
				&& this.#floatingOpen.value
				&& !this.#disabledState.value
				&& !this.#readOnlyState.value
			)
		})
		const showContextBar = State.computed(
			() => this.#toolbarModeState.value !== BrWysiwygEditor.Toolbar.None
		)
		const showRuler = State.computed(() => {
			const explicit = this.#rulerOptionState.value
			if (explicit !== undefined) {
				return explicit
			}

			return this.#toolbarModeState.value !== BrWysiwygEditor.Toolbar.None
		})

		const toolbarParts = opt.parts?.toolbar
		const topChildren = this.#topBuilt.children
		const preventScrollFocusLoss = (ev: MouseEvent) => ev.preventDefault()

		this.#ref_toolbar_el = withoutDefaults(() => new BrScrollArea({
			orientation: BrScrollArea.Orientation.Horizontal,
			controls: State.computed(() => (
				this.#toolbarScrollState.value
					? BrScrollArea.Controls.Auto
					: BrScrollArea.Controls.Never
			)),
			controlsPlacement: BrScrollArea.ControlsPlacement.Overlay,
			scrollbar: BrScrollArea.Scrollbar.Hidden,
			fade: this.#toolbarScrollState,
			wheelScroll: this.#toolbarScrollState,
			role: 'toolbar',
			ariaLabel: State.computed(() => labelsState.value.toolbarAriaLabel),
			...toolbarParts,
			attributes: {
				'data-br-toolbar': '',
				'data-br-toolbar-scroll': State.computed(() => (
					this.#toolbarScrollState.value ? 'true' : undefined
				)),
				hidden: State.computed(() => !showTop.value),
				...(toolbarParts?.attributes && !isState(toolbarParts.attributes)
					? toolbarParts.attributes
					: {}),
			},
			parts: {
				...toolbarParts?.parts,
				startControl: {
					...toolbarParts?.parts?.startControl,
					events: {
						mousedown: preventScrollFocusLoss,
						...toolbarParts?.parts?.startControl?.events,
					},
				},
				endControl: {
					...toolbarParts?.parts?.endControl,
					events: {
						mousedown: preventScrollFocusLoss,
						...toolbarParts?.parts?.endControl?.events,
					},
				},
			},
		}, topChildren))

		const scheduleToolbarRefresh = () => {
			if (typeof requestAnimationFrame === 'function') {
				requestAnimationFrame(() => this.#ref_toolbar_el?.refresh())
			}
			else {
				this.#ref_toolbar_el?.refresh()
			}
		}
		this.#subscribers.push(
			this.#toolbarScrollState.subscribe(() => scheduleToolbarRefresh()),
			showTop.subscribe((visible) => {
				if (visible) {
					scheduleToolbarRefresh()
				}
			})
		)

		this.#builtRuler = buildMarginRuler({
			labels: labelsState,
			marginLeft: State.computed(() => this.#formatState.value.marginLeft),
			marginRight: State.computed(() => this.#formatState.value.marginRight),
			textIndent: State.computed(() => this.#formatState.value.textIndent),
			boundsLeft: this.#rulerBoundsLeft,
			boundsRight: this.#rulerBoundsRight,
			disabled: this.#disabledState,
			readOnly: this.#readOnlyState,
			onDragStart: () => this.#saveCurrentSelection(),
			onIndentPreview: (patch) => this.#previewBlockIndent(patch),
			onIndentCommit: (patch) => {
				this.exec('blockIndent', patch)
			},
			onDragGuide: (xPx) => this.#dragGuideX.set(xPx),
		})
		this.#ref_ruler_host_el = new BrElement('div', {
			...opt.parts?.ruler,
			attributes: {
				'data-br-ruler-host': '',
				hidden: State.computed(() => !showRuler.value),
				...(opt.parts?.ruler?.attributes && !isState(opt.parts.ruler.attributes)
					? opt.parts.ruler.attributes
					: {}),
			},
		}, [this.#builtRuler.element])

		this.#ref_guide_el = new BrElement('div', {
			attributes: {
				'data-br-ruler-guide': '',
				'aria-hidden': 'true',
				hidden: State.computed(() => this.#dragGuideX.value === null),
			},
			style: {
				'inset-inline-start': State.computed(() => {
					const x = this.#dragGuideX.value
					return x === null ? undefined : `calc(var(--br-config-space-l) + ${x / 16}rem)`
				}),
			},
		})

		this.#contextOverlays = buildContextOverlays(host, this.#scopeId)
		this.#ref_context_host_el = new BrElement('div', {
			...opt.parts?.contextBar,
			attributes: {
				'data-br-context-host': '',
				hidden: State.computed(() => !showContextBar.value),
				...(opt.parts?.contextBar?.attributes && !isState(opt.parts.contextBar.attributes)
					? opt.parts.contextBar.attributes
					: {}),
			},
		}, [this.#contextOverlays.element])

		this.#ref_floating_el = new BrElement('div', {
			...opt.parts?.floatingToolbar,
			attributes: {
				role: 'toolbar',
				'aria-label': State.computed(() => labelsState.value.floatingToolbarAriaLabel),
				'data-br-floating-toolbar': '',
				hidden: State.computed(() => !showFloating.value),
				...(opt.parts?.floatingToolbar?.attributes
					&& !isState(opt.parts.floatingToolbar.attributes)
					? opt.parts.floatingToolbar.attributes
					: {}),
			},
		}, this.#floatingBuilt.children)

		const editableAttr = State.computed(() =>
			this.#disabledState.value || this.#readOnlyState.value ? 'false' : 'true'
		)

		this.#ref_content_el = new BrElement('div', {
			...opt.parts?.content,
			id: opt.id,
			className: BrWysiwygEditor.Classes.Content,
			attributes: {
				role: 'textbox',
				'aria-multiline': 'true',
				contenteditable: editableAttr,
				tabindex: State.computed(() => (this.#disabledState.value ? -1 : 0)),
				'data-placeholder': opt.placeholder,
				'aria-disabled': State.computed(() => (this.#disabledState.value ? 'true' : undefined)),
				'aria-readonly': State.computed(() => (this.#readOnlyState.value ? 'true' : undefined)),
				'aria-label': opt.ariaLabel ?? State.computed(() => labelsState.value.editorAriaLabel),
				'aria-labelledby': opt.ariaLabelledBy,
				'aria-describedby': opt.ariaDescribedBy,
				'aria-invalid': State.computed(() => {
					const inv = _readStateVal(opt.ariaInvalid)
					return inv ? 'true' : undefined
				}),
				spellcheck: State.computed(() => {
					const sp = _readStateVal(opt.spellcheck)
					return sp === undefined ? undefined : String(sp)
				}),
				...(opt.parts?.content?.attributes && !isState(opt.parts.content.attributes)
					? opt.parts.content.attributes
					: {}),
			},
			events: {
				input: () => this.#onSurfaceInput(),
				keydown: (ev) => this.#onSurfaceKeyDown(ev),
				paste: (ev) => this.#onSurfacePaste(ev),
				drop: (ev) => this.#onSurfaceDrop(ev),
				dragover: (ev) => this.#onSurfaceDragOver(ev),
				click: (ev) => this.#onSurfaceClick(ev),
				pointerdown: (ev) => this.#onSurfacePointerDown(ev),
				scroll: () => this.#updateContextTriggerPositions(),
				keyup: () => this.#onSelectionChanged(),
				mouseup: () => this.#onSelectionChanged(),
				blur: () => {
					this.#saveCurrentSelection()
				},
			},
		})

		ref.replaceChildren(
			this.#ref_toolbar_el.element(),
			this.#ref_ruler_host_el.element(),
			this.#ref_context_host_el.element(),
			this.#ref_content_el.element(),
			this.#ref_guide_el.element(),
			this.#ref_floating_el.element()
		)
		this.#ref_content = this.#ref_content_el.element()

		// Load initial value
		const initialRaw = this.#pendingValue !== undefined
			? this.#pendingValue
			: (_readStateVal(opt.value) ?? '')
		this.#pendingValue = undefined
		const initialClean = sanitizeHtml(initialRaw)
		this.#internalHtml = initialClean
		this.#renderHtmlToSurface(initialClean)
		this.#history.reset(initialClean)
		this.#syncHistoryStates()

		if (isState(opt.value)) {
			const unsubVal = opt.value.subscribe((next) => {
				if (this.#syncingExternal) {
					return
				}

				const clean = sanitizeHtml(next ?? '')
				if (clean !== this.#internalHtml) {
					this.#internalHtml = clean
					this.#renderHtmlToSurface(clean)
					this.#history.push(clean, undefined, { immediate: true })
					this.#syncHistoryStates()
					this.#refreshFormatState()
				}
			})
			this.#subscribers.push(unsubVal)
		}

		// Track document-level selection changes and viewport resize for live overlay positioning
		const onSelectionChange = () => this.#onSelectionChanged()
		const onResize = () => this.#updateContextTriggerPositions()
		document.addEventListener('selectionchange', onSelectionChange)
		window.addEventListener('resize', onResize)
		this.#docCleanups.push(() => {
			document.removeEventListener('selectionchange', onSelectionChange)
			window.removeEventListener('resize', onResize)
		})

		if (_readStateVal(opt.autofocus) && !this.#disabledState.value) {
			this.#ref_content.focus()
		}
	}

	#bindReactiveOptions(opt: BrWysiwygEditorOptions): void {
		const ref = this.#ref
		if (!ref) {
			return
		}

		const bind = <T>(
			src: OptionalStateData<T>,
			apply: (val: T | undefined) => void
		) => {
			apply(_readStateVal(src))
			if (isState(src)) {
				this.#subscribers.push(src.subscribe((v) => apply(v)))
			}
		}

		bind(opt.variant, (val) => {
			const resolved = isValidEnumValue(val, BrWysiwygEditor.Variant)
				? val
				: BrWysiwygEditor.Variant.Outlined
			ref.setAttribute('br:variant', resolved)
		})

		bind(opt.toolbar, (val) => {
			const resolved = isValidEnumValue(val, BrWysiwygEditor.Toolbar)
				? val
				: BrWysiwygEditor.Toolbar.Top
			this.#toolbarModeState.set(resolved)
			ref.setAttribute('br:toolbar', resolved)
		})

		bind(opt.toolbarScroll, (val) => {
			const next = Boolean(val)
			this.#toolbarScrollState.set(next)
			if (next) {
				ref.setAttribute('br:toolbar-scroll', 'true')
			}
			else {
				ref.removeAttribute('br:toolbar-scroll')
			}
		})

		bind(opt.ruler, (val) => {
			this.#rulerOptionState.set(val)
		})

		bind(opt.paper, (val) => {
			if (val) {
				ref.setAttribute('br:paper', 'true')
			}
			else {
				ref.removeAttribute('br:paper')
			}
		})

		bind(opt.disabled, (val) => {
			const next = Boolean(val)
			this.#disabledState.set(next)
			if (next) {
				ref.setAttribute('aria-disabled', 'true')
			}
			else {
				ref.removeAttribute('aria-disabled')
			}
		})

		bind(opt.readOnly, (val) => {
			const next = Boolean(val)
			this.#readOnlyState.set(next)
			if (next) {
				ref.setAttribute('aria-readonly', 'true')
			}
			else {
				ref.removeAttribute('aria-readonly')
			}
		})

		bind(opt.minHeight, (val) => {
			if (val) {
				ref.style.setProperty('--br-wysiwyg-min-height', val)
			}
			else {
				ref.style.removeProperty('--br-wysiwyg-min-height')
			}
		})

		bind(opt.maxHeight, (val) => {
			if (val) {
				ref.style.setProperty('--br-wysiwyg-max-height', val)
			}
			else {
				ref.style.removeProperty('--br-wysiwyg-max-height')
			}
		})

		bind(opt.name, (val) => {
			if (val) {
				ref.setAttribute('data-name', val)
			}
			else {
				ref.removeAttribute('data-name')
			}
		})
	}

	#previewBlockIndent(patch: BrWysiwygBlockIndentPayload): void {
		if (!this.#ref_content || this.#disabledState.value || this.#readOnlyState.value) {
			return
		}

		if (setBlockIndent(this.#ref_content, patch, this.#savedRange)) {
			this.#saveCurrentSelection()
			this.#refreshFormatState()
			this.#updateContextTriggerPositions()
		}
	}

	#renderHtmlToSurface(cleanHtml: string): void {
		if (!this.#ref_content) {
			return
		}

		this.#ref_content.innerHTML = cleanHtml
		this.#decoratePageBreaks()
	}

	#decoratePageBreaks(): void {
		if (!this.#ref_content || typeof this.#ref_content.querySelectorAll !== 'function') {
			return
		}

		const breaks = this.#ref_content.querySelectorAll('hr[data-br-page-break]')
		for (const el of Array.from(breaks)) {
			el.setAttribute('contenteditable', 'false')
		}
	}

	#commitFromSurface(immediate: boolean): void {
		if (!this.#ref_content) {
			return
		}

		const raw = this.#ref_content.innerHTML.replace(/\u200B/g, '')
		const clean = sanitizeHtml(raw)
		const bookmark = captureSelectionBookmark(this.#ref_content)
		const changed = clean !== this.#internalHtml
		this.#internalHtml = clean

		this.#history.push(clean, bookmark, { immediate })
		this.#syncHistoryStates()

		if (!changed) {
			return
		}

		const opt = this.#resolvedOptions ?? this.#options
		if (opt.value instanceof State && opt.value.value !== clean) {
			this.#syncingExternal = true
			try {
				opt.value.set(clean)
			}
			finally {
				this.#syncingExternal = false
			}
		}

		opt.onChange?.(clean)
	}

	#applyHistoryEntry(html: string, bookmark?: { start: number, end: number }): void {
		if (!this.#ref_content) {
			return
		}

		this.#internalHtml = html
		this.#renderHtmlToSurface(html)
		restoreSelectionBookmark(this.#ref_content, bookmark)
		this.#syncHistoryStates()
		this.#refreshFormatState()

		const opt = this.#resolvedOptions ?? this.#options
		if (opt.value instanceof State && opt.value.value !== html) {
			this.#syncingExternal = true
			try {
				opt.value.set(html)
			}
			finally {
				this.#syncingExternal = false
			}
		}

		opt.onChange?.(html)
	}

	#syncHistoryStates(): void {
		this.#canUndoState.set(this.#history.canUndo)
		this.#canRedoState.set(this.#history.canRedo)
	}

	#saveCurrentSelection(): void {
		if (!this.#ref_content) {
			return
		}

		const range = getActiveRange(this.#ref_content)
		if (range) {
			this.#savedRange = range.cloneRange()
		}
	}

	#getSelectedText(): string {
		if (this.#savedRange) {
			return this.#savedRange.toString()
		}

		if (!this.#ref_content) {
			return ''
		}

		return getActiveRange(this.#ref_content)?.toString() ?? ''
	}

	#refreshFormatState(): void {
		if (!this.#ref_content) {
			return
		}

		const next = queryFormatState(this.#ref_content)
		const prev = this.#formatState.value
		const same = prev.bold === next.bold
			&& prev.italic === next.italic
			&& prev.underline === next.underline
			&& prev.strike === next.strike
			&& prev.code === next.code
			&& prev.block === next.block
			&& prev.align === next.align
			&& prev.marginLeft === next.marginLeft
			&& prev.marginRight === next.marginRight
			&& prev.textIndent === next.textIndent
			&& prev.bulletList === next.bulletList
			&& prev.orderedList === next.orderedList
			&& prev.link === next.link
			&& prev.linkHref === next.linkHref
			&& prev.linkTarget === next.linkTarget
			&& prev.fontSize === next.fontSize
			&& prev.fontFamily === next.fontFamily
			&& prev.textColor === next.textColor
			&& prev.bgColor === next.bgColor
			&& prev.inTable === next.inTable
			&& prev.tableHeader === next.tableHeader
			&& prev.inColumns === next.inColumns
			&& prev.columnCount === next.columnCount
			&& prev.columnTracks.length === next.columnTracks.length
			&& prev.columnTracks.every((t, i) => t === next.columnTracks[i])

		if (!same) {
			this.#formatState.set(next)
		}
	}

	#onSelectionChanged(): void {
		if (!this.#ref_content) {
			return
		}

		const range = getActiveRange(this.#ref_content)
		if (!range) {
			this.#floatingOpen.set(false)
			return
		}

		this.#refreshFormatState()
		this.#updateFloatingPosition(range)
		this.#updateContextTriggerPositions(range)
	}

	#updateContextTriggerPositions(activeRange?: Range | null): void {
		if (!this.#ref || !this.#ref_content || !this.#contextOverlays) {
			return
		}

		const content = this.#ref_content
		const range = activeRange ?? getActiveRange(content) ?? this.#savedRange
		let startNode: Node | null = range?.startContainer ?? null
		if (
			range
			&& startNode
			&& startNode.nodeType === 1
			&& range.startOffset < startNode.childNodes.length
		) {
			const el = startNode as HTMLElement
			if (
				el === content
				|| el.tagName === 'TABLE'
				|| el.tagName === 'THEAD'
				|| el.tagName === 'TBODY'
				|| el.tagName === 'TR'
				|| el.hasAttribute('data-br-columns')
			) {
				startNode = startNode.childNodes[range.startOffset] ?? startNode
			}
		}

		const targets: Partial<Record<ContextBlockKind, HTMLElement | null>> = {
			table    : startNode
				? (findAncestor(startNode, content, el => el.tagName === 'TD' || el.tagName === 'TH')
					?? findAncestorTag(startNode, content, 'TABLE'))
				: null,
			columns  : startNode
				? (findAncestor(startNode, content, el => el.hasAttribute('data-br-column'))
					?? findAncestor(startNode, content, el => el.hasAttribute('data-br-columns')))
				: null,
			link     : startNode ? findAncestorTag(startNode, content, 'A') : null,
			image    : this.#selectedImage.value,
			pageBreak: this.#selectedPageBreak.value,
		}

		this.#syncRulerBounds(startNode)

		const hostRect = this.#ref.getBoundingClientRect()
		const contentRect = content.getBoundingClientRect()
		const placed: { left: number, top: number }[] = []

		// Position inner elements before outer containers so nested blocks offset cleanly
		const order: ContextBlockKind[] = ['link', 'image', 'pageBreak', 'table', 'columns']
		for (const kind of order) {
			const target = targets[kind]
			const triggerEl = this.#contextOverlays.triggers[kind]()
			if (!target || !triggerEl || typeof target.getBoundingClientRect !== 'function') {
				continue
			}

			const rect = target.getBoundingClientRect()
			if (rect.width === 0 && rect.height === 0) {
				continue
			}

			const btnWidth = triggerEl.offsetWidth || 34
			const btnHeight = triggerEl.offsetHeight || 34
			let left = rect.right - hostRect.left + (kind === 'image' ? 8 : 4)
			let top = Math.max(rect.top, contentRect.top) - hostRect.top

			if (kind === 'link' || kind === 'pageBreak') {
				top = rect.top - hostRect.top - Math.max(0, (btnHeight - rect.height) / 2)
			}

			// Stack vertically if another option button already occupies this outer corner
			for (const prev of placed) {
				if (Math.abs(prev.left - left) < btnWidth + 2 && Math.abs(prev.top - top) < btnHeight + 2) {
					top = prev.top + btnHeight + 4
				}
			}

			const minTop = contentRect.top - hostRect.top
			const maxTop = Math.max(minTop, contentRect.bottom - hostRect.top - btnHeight)
			const viewportWidth = document.documentElement?.clientWidth || window.innerWidth || 0
			const maxLeft = viewportWidth > 0
				? Math.max(8, viewportWidth - hostRect.left - btnWidth - 4)
				: left
			left = Math.max(8, Math.min(left, maxLeft))
			top = Math.max(minTop, Math.min(top, maxTop))

			triggerEl.style.left = `${left}px`
			triggerEl.style.top = `${top}px`
			placed.push({ left, top })
		}

		// Sync image corner resize box with selected image bounds
		const img = this.#selectedImage.value
		const resizerEl = this.#contextOverlays.imageResizer()
		if (img && resizerEl && typeof img.getBoundingClientRect === 'function') {
			const imgRect = img.getBoundingClientRect()
			resizerEl.style.left = `${imgRect.left - hostRect.left}px`
			resizerEl.style.top = `${imgRect.top - hostRect.top}px`
			resizerEl.style.width = `${imgRect.width}px`
			resizerEl.style.height = `${imgRect.height}px`
		}
	}

	/** Aligns the top ruler bounds to the focused column, table cell, or list container. */
	#syncRulerBounds(startNode: Node | null): void {
		const content = this.#ref_content
		const trackRect = this.#builtRuler?.getTrackRect()
		if (
			!content
			|| !startNode
			|| !trackRect
			|| trackRect.width <= 0
			|| typeof window === 'undefined'
			|| typeof window.getComputedStyle !== 'function'
		) {
			if (this.#rulerBoundsLeft.value !== 0) {
				this.#rulerBoundsLeft.set(0)
			}

			if (this.#rulerBoundsRight.value !== 0) {
				this.#rulerBoundsRight.set(0)
			}

			return
		}

		const container = findAncestor(
			startNode,
			content,
			el => (
				el.tagName === 'TD'
				|| el.tagName === 'TH'
				|| el.hasAttribute('data-br-column')
				|| el.tagName === 'UL'
				|| el.tagName === 'OL'
			)
		)

		if (!container || typeof container.getBoundingClientRect !== 'function') {
			if (this.#rulerBoundsLeft.value !== 0) {
				this.#rulerBoundsLeft.set(0)
			}

			if (this.#rulerBoundsRight.value !== 0) {
				this.#rulerBoundsRight.set(0)
			}

			return
		}

		const rect = container.getBoundingClientRect()
		const cs = window.getComputedStyle(container)
		const borderL = Number.parseFloat(cs.borderLeftWidth) || 0
		const borderR = Number.parseFloat(cs.borderRightWidth) || 0
		const padL = Number.parseFloat(cs.paddingLeft) || 0
		const padR = Number.parseFloat(cs.paddingRight) || 0
		const innerLeft = rect.left + borderL + padL
		const innerRight = rect.right - borderR - padR

		const nextLeft = Math.max(0, Math.min(trackRect.width - 40, Math.round(innerLeft - trackRect.left)))
		const nextRight = Math.max(
			0,
			Math.min(trackRect.width - nextLeft - 40, Math.round(trackRect.right - innerRight))
		)

		if (this.#rulerBoundsLeft.value !== nextLeft) {
			this.#rulerBoundsLeft.set(nextLeft)
		}

		if (this.#rulerBoundsRight.value !== nextRight) {
			this.#rulerBoundsRight.set(nextRight)
		}
	}

	#updateFloatingPosition(range: Range): void {
		const mode = this.#toolbarModeState.value
		const allowsFloating = mode === BrWysiwygEditor.Toolbar.Floating
			|| mode === BrWysiwygEditor.Toolbar.Both

		if (
			!allowsFloating
			|| this.#disabledState.value
			|| this.#readOnlyState.value
			|| range.collapsed
			|| !range.toString().trim()
			|| !this.#ref
			|| !this.#ref_floating_el
		) {
			this.#floatingOpen.set(false)
			return
		}

		this.#floatingOpen.set(true)
		const floatEl = this.#ref_floating_el.element()
		if (typeof range.getBoundingClientRect !== 'function') {
			return
		}

		const selRect = range.getBoundingClientRect()
		const hostRect = this.#ref.getBoundingClientRect()
		const contentRect = this.#ref_content?.getBoundingClientRect() ?? hostRect
		if (selRect.width === 0 && selRect.height === 0) {
			return
		}

		const floatWidth = floatEl.offsetWidth || 280
		const floatHeight = floatEl.offsetHeight || 40
		const minTop = contentRect.top - hostRect.top + 4
		const rawLeft = selRect.left - hostRect.left + selRect.width / 2 - floatWidth / 2
		const maxLeft = Math.max(8, hostRect.width - floatWidth - 8)
		const left = Math.max(8, Math.min(rawLeft, maxLeft))
		let top = selRect.top - hostRect.top - floatHeight - 8
		if (top < minTop) {
			top = selRect.bottom - hostRect.top + 8
		}

		floatEl.style.left = `${left}px`
		floatEl.style.top = `${top}px`
	}

	#openLinkDialog(anchor?: HTMLElement): void {
		if (
			this.#toolbarModeState.value === BrWysiwygEditor.Toolbar.Floating
			&& this.#floatingBuilt
		) {
			this.#floatingBuilt.openLink(anchor)
			return
		}

		this.#topBuilt?.openLink(anchor)
	}

	#onSurfaceInput(): void {
		this.#decoratePageBreaks()
		this.#commitFromSurface(false)
		this.#refreshFormatState()
		this.#updateContextTriggerPositions()
	}

	#onSurfaceClick(ev: MouseEvent): void {
		if (!this.#ref_content) {
			return
		}

		const target = ev.target as HTMLElement | null
		if (!target) {
			return
		}

		const interactive = !this.#disabledState.value && !this.#readOnlyState.value

		// Handle image selection for top-right image options menu
		if (target.tagName === 'IMG' && interactive) {
			this.#setSelectedImage(target as HTMLImageElement)
		}
		else {
			this.#setSelectedImage(null)
		}

		// Handle page break selection for top-right page-break options menu
		if (target.tagName === 'HR' && target.hasAttribute('data-br-page-break') && interactive) {
			this.#setSelectedPageBreak(target as HTMLHRElement)
		}
		else {
			this.#setSelectedPageBreak(null)
		}

		const link = findAncestorTag(target, this.#ref_content, 'A') as HTMLAnchorElement | null
		if (link) {
			const href = link.getAttribute('href')
			const shouldOpen = this.#readOnlyState.value || ev.ctrlKey || ev.metaKey
			if (shouldOpen && href) {
				ev.preventDefault()
				if (typeof window !== 'undefined' && typeof window.open === 'function') {
					window.open(href, '_blank', 'noopener,noreferrer')
				}
			}
		}

		this.#onSelectionChanged()
		this.#updateContextTriggerPositions()
	}

	#setSelectedImage(img: HTMLImageElement | null): void {
		const prev = this.#selectedImage.value
		if (prev && prev !== img) {
			prev.removeAttribute('data-br-selected')
		}

		this.#imageResizeObserver?.disconnect()
		this.#imageResizeObserver = undefined

		if (img) {
			img.setAttribute('data-br-selected', 'true')
			if (typeof ResizeObserver === 'function') {
				this.#imageResizeObserver = new ResizeObserver(() => {
					this.#updateContextTriggerPositions()
				})
				this.#imageResizeObserver.observe(img)
			}
		}

		this.#selectedImage.set(img)
	}

	#setSelectedPageBreak(hr: HTMLHRElement | null): void {
		const prev = this.#selectedPageBreak.value
		if (prev && prev !== hr) {
			prev.removeAttribute('data-br-selected')
		}

		if (hr) {
			hr.setAttribute('data-br-selected', 'true')
		}

		this.#selectedPageBreak.set(hr)
	}

	#deleteSelectedPageBreak(): void {
		const hr = this.#selectedPageBreak.value
		if (!hr) {
			return
		}

		hr.remove()
		this.#selectedPageBreak.set(null)
		this.#commitFromSurface(true)
	}

	#onSurfacePointerDown(ev: PointerEvent): void {
		if (
			!this.#ref_content
			|| this.#disabledState.value
			|| this.#readOnlyState.value
			|| ev.button !== 0
		) {
			return
		}

		const target = ev.target as HTMLElement | null
		if (!target || target.tagName !== 'IMG' || !target.hasAttribute('data-br-position')) {
			return
		}

		const img = target as HTMLImageElement
		ev.preventDefault()
		this.#setSelectedImage(img)
		this.#setSelectedPageBreak(null)
		this.#updateContextTriggerPositions()

		const startX = ev.clientX
		const startY = ev.clientY
		const origLeft = Number.parseFloat(img.style.left) || 0
		const origTop = Number.parseFloat(img.style.top) || 0
		let moved = false

		img.setAttribute('data-br-dragging', 'true')
		try {
			img.setPointerCapture?.(ev.pointerId)
		}
		catch {
			// Ignore capture errors in synthetic events
		}

		const onMove = (moveEv: PointerEvent) => {
			const step = moveEv.shiftKey ? 1 : 2
			const rawLeft = origLeft + (moveEv.clientX - startX)
			const rawTop = origTop + (moveEv.clientY - startY)
			const nextLeft = Math.max(-800, Math.min(1200, Math.round(rawLeft / step) * step))
			const nextTop = Math.max(-800, Math.min(1200, Math.round(rawTop / step) * step))

			if (nextLeft !== origLeft || nextTop !== origTop) {
				moved = true
			}

			img.style.left = `${nextLeft}px`
			img.style.top = `${nextTop}px`
			this.#updateContextTriggerPositions()
		}

		const finish = () => {
			img.removeAttribute('data-br-dragging')
			document.removeEventListener('pointermove', onMove)
			document.removeEventListener('pointerup', finish)
			document.removeEventListener('pointercancel', finish)
			this.#imageDragCleanup = undefined
			if (moved) {
				this.#commitFromSurface(true)
			}
		}

		document.addEventListener('pointermove', onMove)
		document.addEventListener('pointerup', finish)
		document.addEventListener('pointercancel', finish)
		this.#imageDragCleanup = finish
	}

	#startImageResize(corner: ImageResizeCorner, ev: PointerEvent): void {
		const img = this.#selectedImage.value
		if (
			!img
			|| !this.#ref_content
			|| this.#disabledState.value
			|| this.#readOnlyState.value
			|| ev.button !== 0
		) {
			return
		}

		ev.preventDefault()
		ev.stopPropagation()

		const startX = ev.clientX
		const rect = img.getBoundingClientRect()
		const origWidth = Math.max(24, rect.width || img.naturalWidth || 120)
		const origHeight = Math.max(16, rect.height || img.naturalHeight || 80)
		const aspect = origHeight / origWidth
		const isPositioned = img.hasAttribute('data-br-position')
		const origLeft = Number.parseFloat(img.style.left) || 0
		const origTop = Number.parseFloat(img.style.top) || 0
		const isLeftCorner = corner === 'nw' || corner === 'sw'
		const isTopCorner = corner === 'nw' || corner === 'ne'
		const maxWidth = Math.max(120, (this.#ref_content.clientWidth || 640) - 32)
		let resized = false

		const handleEl = ev.currentTarget as HTMLElement | null
		try {
			handleEl?.setPointerCapture?.(ev.pointerId)
		}
		catch {
			// Ignore capture errors in synthetic events
		}

		this.#contextOverlays?.setResizeReadout(`${Math.round(origWidth)}px`)

		const onMove = (moveEv: PointerEvent) => {
			const step = moveEv.shiftKey ? 1 : 2
			const deltaX = isLeftCorner ? startX - moveEv.clientX : moveEv.clientX - startX
			const rawWidth = origWidth + deltaX
			const nextWidth = Math.max(24, Math.min(maxWidth, Math.round(rawWidth / step) * step))
			if (nextWidth !== origWidth) {
				resized = true
			}

			img.style.width = `${nextWidth}px`
			img.style.removeProperty('height')

			if (isPositioned) {
				if (isLeftCorner) {
					img.style.left = `${Math.round(origLeft - (nextWidth - origWidth))}px`
				}

				if (isTopCorner) {
					const nextHeight = nextWidth * aspect
					img.style.top = `${Math.round(origTop - (nextHeight - origHeight))}px`
				}
			}

			this.#contextOverlays?.setResizeReadout(`${nextWidth}px`)
			this.#updateContextTriggerPositions()
		}

		const finish = () => {
			this.#contextOverlays?.setResizeReadout(null)
			document.removeEventListener('pointermove', onMove)
			document.removeEventListener('pointerup', finish)
			document.removeEventListener('pointercancel', finish)
			this.#imageDragCleanup = undefined
			if (resized) {
				this.#commitFromSurface(true)
			}
		}

		document.addEventListener('pointermove', onMove)
		document.addEventListener('pointerup', finish)
		document.addEventListener('pointercancel', finish)
		this.#imageDragCleanup = finish
	}

	#nudgeSelectedImageWidth(deltaPx: number): void {
		const img = this.#selectedImage.value
		if (!img || !this.#ref_content) {
			return
		}

		const curWidth = img.getBoundingClientRect().width || Number.parseFloat(img.style.width) || 120
		const maxWidth = Math.max(120, (this.#ref_content.clientWidth || 640) - 32)
		const nextWidth = Math.max(24, Math.min(maxWidth, Math.round(curWidth + deltaPx)))
		img.style.width = `${nextWidth}px`
		img.style.removeProperty('height')
		this.#commitFromSurface(true)
		this.#updateContextTriggerPositions()
	}

	#updateSelectedImage(patch: Partial<BrWysiwygImagePayload>): void {
		const img = this.#selectedImage.value
		if (!img) {
			return
		}

		if (patch.position !== undefined) {
			if (patch.position === 'front' || patch.position === 'behind') {
				img.setAttribute('data-br-position', patch.position)
				img.removeAttribute('data-br-align')
				if (!img.style.left) {
					img.style.left = '0px'
				}

				if (!img.style.top) {
					img.style.top = '0px'
				}
			}
			else {
				img.removeAttribute('data-br-position')
				img.style.removeProperty('left')
				img.style.removeProperty('top')
			}
		}

		if (patch.left !== undefined && img.hasAttribute('data-br-position')) {
			img.style.left = `${Math.max(-800, Math.min(1200, Math.round(patch.left)))}px`
		}

		if (patch.top !== undefined && img.hasAttribute('data-br-position')) {
			img.style.top = `${Math.max(-800, Math.min(1200, Math.round(patch.top)))}px`
		}

		if (patch.width !== undefined) {
			img.style.width = patch.width
		}

		if (patch.align !== undefined && !img.hasAttribute('data-br-position')) {
			img.setAttribute('data-br-align', patch.align)
		}

		if (patch.alt !== undefined) {
			img.setAttribute('alt', patch.alt)
		}

		this.#commitFromSurface(true)
		this.#updateContextTriggerPositions()
	}

	#deleteSelectedImage(): void {
		const img = this.#selectedImage.value
		if (!img) {
			return
		}

		const parent = img.parentElement
		img.remove()
		if (parent && parent.tagName === 'P' && parent.childNodes.length === 0) {
			parent.remove()
		}

		this.#imageResizeObserver?.disconnect()
		this.#imageResizeObserver = undefined
		this.#selectedImage.set(null)
		this.#commitFromSurface(true)
	}

	#onSurfaceKeyDown(ev: KeyboardEvent): void {
		if (!this.#ref_content || this.#disabledState.value || this.#readOnlyState.value) {
			return
		}

		const mod = ev.ctrlKey || ev.metaKey
		const key = ev.key.toLowerCase()

		if (mod) {
			if (key === 'b') {
				ev.preventDefault()
				this.exec('bold')
				return
			}

			if (key === 'i') {
				ev.preventDefault()
				this.exec('italic')
				return
			}

			if (key === 'u') {
				ev.preventDefault()
				this.exec('underline')
				return
			}

			if (key === 'e') {
				ev.preventDefault()
				this.exec('code')
				return
			}

			if (key === 'x' && ev.shiftKey) {
				ev.preventDefault()
				this.exec('strike')
				return
			}

			if (key === 'k') {
				ev.preventDefault()
				this.#openLinkDialog()
				return
			}

			if (key === 'z') {
				ev.preventDefault()
				if (ev.shiftKey) {
					this.redo()
				}
				else {
					this.undo()
				}

				return
			}

			if (key === 'y') {
				ev.preventDefault()
				this.redo()
				return
			}
		}

		if (ev.key === 'Tab') {
			if (this.#formatState.value.inTable) {
				ev.preventDefault()
				if (navigateTableCell(this.#ref_content, ev.shiftKey)) {
					this.#commitFromSurface(true)
					this.#refreshFormatState()
					this.#updateContextTriggerPositions()
				}

				return
			}

			if (this.#formatState.value.bulletList || this.#formatState.value.orderedList) {
				ev.preventDefault()
				this.exec(ev.shiftKey ? 'outdent' : 'indent')
				return
			}
		}

		const selImg = this.#selectedImage.value
		if (selImg && selImg.hasAttribute('data-br-position')) {
			const step = ev.shiftKey ? 16 : 4
			const curLeft = Number.parseFloat(selImg.style.left) || 0
			const curTop = Number.parseFloat(selImg.style.top) || 0
			if (ev.key === 'ArrowLeft') {
				ev.preventDefault()
				this.#updateSelectedImage({ left: curLeft - step })
				return
			}

			if (ev.key === 'ArrowRight') {
				ev.preventDefault()
				this.#updateSelectedImage({ left: curLeft + step })
				return
			}

			if (ev.key === 'ArrowUp') {
				ev.preventDefault()
				this.#updateSelectedImage({ top: curTop - step })
				return
			}

			if (ev.key === 'ArrowDown') {
				ev.preventDefault()
				this.#updateSelectedImage({ top: curTop + step })
				return
			}
		}

		if (ev.key === 'Backspace' || ev.key === 'Delete') {
			if (this.#selectedImage.value) {
				ev.preventDefault()
				this.#deleteSelectedImage()
				return
			}

			if (this.#selectedPageBreak.value) {
				ev.preventDefault()
				this.#deleteSelectedPageBreak()
			}
		}
	}

	#onSurfacePaste(ev: ClipboardEvent): void {
		if (!this.#ref_content || this.#disabledState.value || this.#readOnlyState.value) {
			return
		}

		const data = ev.clipboardData
		if (!data) {
			return
		}

		// Handle pasted image files first
		const files = data.files
		if (files && files.length > 0) {
			const imgFile = Array.from(files).find(f => f.type.startsWith('image/'))
			if (imgFile) {
				ev.preventDefault()
				void this.#handleImageFile(imgFile)
				return
			}
		}

		const html = data.getData('text/html')
		const plain = data.getData('text/plain')
		const range = getActiveRange(this.#ref_content)

		// Smart paste: pasting a URL over selected text turns it into a link
		if (plain && isLikelyUrl(plain)) {
			ev.preventDefault()
			const trimmed = plain.trim()
			if (range && !range.collapsed) {
				this.exec('link', { href: trimmed, target: '_blank' })
			}
			else {
				this.exec('link', { href: trimmed, text: trimmed, target: '_blank' })
			}

			return
		}

		if (html) {
			ev.preventDefault()
			this.exec('insertHtml', html)
			return
		}

		if (plain) {
			ev.preventDefault()
			this.exec('insertHtml', plainTextToHtml(plain))
		}
	}

	#onSurfaceDragOver(ev: DragEvent): void {
		if (this.#disabledState.value || this.#readOnlyState.value) {
			return
		}

		if (ev.dataTransfer?.types && Array.from(ev.dataTransfer.types).includes('Files')) {
			ev.preventDefault()
		}
	}

	#onSurfaceDrop(ev: DragEvent): void {
		if (this.#disabledState.value || this.#readOnlyState.value) {
			return
		}

		const files = ev.dataTransfer?.files
		if (!files || files.length === 0) {
			return
		}

		const imgFile = Array.from(files).find(f => f.type.startsWith('image/'))
		if (!imgFile) {
			return
		}

		ev.preventDefault()
		void this.#handleImageFile(imgFile)
	}

	async #handleImageFile(file: File): Promise<void> {
		const opt = this.#resolvedOptions ?? this.#options
		const maxBytes = opt.maxImageSize ?? DEFAULT_MAX_IMAGE_SIZE
		if (file.size > maxBytes) {
			return
		}

		if (opt.onImageUpload) {
			try {
				const url = await opt.onImageUpload(file)
				const safe = sanitizeImageUrl(url)
				if (safe) {
					this.exec('image', { src: safe, alt: file.name })
				}
			}
			catch {
				// Ignore failed user upload promise
			}

			return
		}

		if (typeof FileReader !== 'function') {
			return
		}

		const dataUrl = await new Promise<string | null>((resolve) => {
			const reader = new FileReader()
			reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : null)
			reader.onerror = () => resolve(null)
			reader.readAsDataURL(file)
		})

		if (dataUrl) {
			this.exec('image', { src: dataUrl, alt: file.name })
		}
	}

	#onRemove(): void {
		this.#topBuilt?.cleanup()
		this.#floatingBuilt?.cleanup()
		this.#builtRuler?.cleanup()
		this.#imageDragCleanup?.()
		this.#contextOverlays?.closePopups()
		this.#topBuilt = undefined
		this.#floatingBuilt = undefined
		this.#builtRuler = undefined
		this.#imageDragCleanup = undefined
		this.#contextOverlays = undefined

		for (const unsub of this.#subscribers) {
			unsub()
		}

		this.#subscribers.length = 0

		for (const cleanup of this.#docCleanups) {
			cleanup()
		}

		this.#docCleanups.length = 0

		this.#ref_toolbar_el?.remove()
		this.#ref_ruler_host_el?.remove()
		this.#ref_guide_el?.remove()
		this.#ref_context_host_el?.remove()
		this.#ref_floating_el?.remove()
		this.#ref_content_el?.remove()
		this.#ref_toolbar_el = undefined
		this.#ref_ruler_host_el = undefined
		this.#ref_guide_el = undefined
		this.#ref_context_host_el = undefined
		this.#ref_floating_el = undefined
		this.#ref_content_el = undefined
		this.#ref_content = undefined
		this.#ref = undefined
		this.#savedRange = null
		this.#imageResizeObserver?.disconnect()
		this.#imageResizeObserver = undefined
		this.#selectedImage.set(null)
		this.#selectedPageBreak.set(null)
		this.#floatingOpen.set(false)
		this.#resolvedOptions = undefined
	}

	/** Scoped default option provider for descendant `BrWysiwygEditor` instances. */
	public static readonly Default: BrDefaultProvider<BrWysiwygEditorDefaultOptions> =
		_wysiwygEditorDefault.Default

	/** CSS class names applied to `BrWysiwygEditor` and its content surface. */
	public static readonly Classes = {
		Editor : 'br:wysiwyg-editor',
		Content: 'br:wysiwyg-content',
	} as const

	/** Visual container variant presets (`outlined`, `tonal`, `transparent`). */
	public static readonly Variant = _InputVariant

	/** Toolbar display modes (`top`, `floating`, `both`, `none`). */
	public static readonly Toolbar = {
		Top     : 'top',
		Floating: 'floating',
		Both    : 'both',
		None    : 'none',
	} as const
}
