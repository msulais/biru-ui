import type { Locale } from "../../locales/types.ts"
import type { OptionalStateData } from "../../utils/state.ts"
import type { BrComponent } from "../component/component.ts"
import type {
	BrWysiwygAlign,
	BrWysiwygBlockType,
	BrWysiwygColumnTrack,
	BrWysiwygColumnUnit,
	BrWysiwygCommand,
	BrWysiwygImageAlign,
	BrWysiwygImagePayload,
	BrWysiwygImagePosition,
	BrWysiwygLinkPayload,
	EditorFormatState,
} from "./_commands.ts"
import { formatLocaleTemplate } from "../../locales/types.ts"
import { State } from "../../utils/state.ts"
import {
	Add,
	AddColumnLeft,
	AddColumnRight,
	AddPhotoAlternate,
	AddRowAbove,
	AddRowBelow,
	ArrowDropDown,
	Close,
	Code,
	CodeBlocks,
	ContentCopy,
	Delete,
	Edit,
	FormatAlignCenter,
	FormatAlignJustify,
	FormatAlignLeft,
	FormatAlignRight,
	FormatBold,
	FormatClear,
	FormatColorReset,
	FormatColorText,
	FormatInkHighlighter,
	FormatItalic,
	FormatListBulleted,
	FormatListNumbered,
	FormatQuote,
	FormatSize,
	FormatStrikethrough,
	FormatUnderlined,
	HorizontalRule,
	InsertPageBreak,
	Link,
	LinkOff,
	MoreVert,
	OpenInNew,
	Print,
	Redo,
	Remove,
	Table,
	Title,
	Undo,
	ViewColumn,
} from "../../enums/icons.enum.ts"
import { BrButton } from "../button/button.ts"
import { BrCheckBox } from "../checkbox/checkbox.ts"
import { BrColorPickerView } from "../color-picker-view/color-picker-view.ts"
import { withoutDefaults } from "../component/component.ts"
import { BrDialog } from "../dialog/dialog.ts"
import { BrElement } from "../element/element.ts"
import { BrHeading } from "../heading/heading.ts"
import { BrIcon } from "../icon/icon.ts"
import { BrInput } from "../input/input.ts"
import {
	BrMenu,
	BrMenuItem,
	BrMenuItemCheckBox,
	BrMenuItemDivider,
	BrMenuItemHeader,
	BrMenuItemRadio,
	BrSubMenu,
} from "../menu/menu.ts"
import { BrMultiLineInput } from "../multi-line-input/multi-line-input.ts"
import { BrPopover } from "../popover/popover.ts"
import { BrToggleButton } from "../toggle-button/toggle-button.ts"
import { BrTooltip } from "../tooltip/tooltip.ts"

/** Supported toolbar control item identifiers for `BrWysiwygEditor`. */
export type BrWysiwygToolbarItem =
	| 'undo'
	| 'redo'
	| 'block'
	| 'fontFamily'
	| 'fontSize'
	| 'bold'
	| 'italic'
	| 'underline'
	| 'strike'
	| 'code'
	| 'textColor'
	| 'bgColor'
	| 'clearFormat'
	| 'align'
	| 'bulletList'
	| 'orderedList'
	| 'blockquote'
	| 'codeBlock'
	| 'link'
	| 'image'
	| 'table'
	| 'columns'
	| 'horizontalRule'
	| 'pageBreak'
	| 'source'
	| 'print'
	| 'separator'

/** Default top toolbar item layout for `BrWysiwygEditor`. */
export const DEFAULT_TOOLBAR_ITEMS: readonly BrWysiwygToolbarItem[] = [
	'undo',
	'redo',
	'separator',
	'block',
	'fontFamily',
	'fontSize',
	'separator',
	'bold',
	'italic',
	'underline',
	'strike',
	'code',
	'textColor',
	'bgColor',
	'clearFormat',
	'separator',
	'align',
	'bulletList',
	'orderedList',
	'separator',
	'link',
	'image',
	'table',
	'columns',
	'horizontalRule',
	'pageBreak',
	'separator',
	'source',
	'print',
] as const

/** Default floating selection bubble toolbar item layout for `BrWysiwygEditor`. */
export const DEFAULT_FLOATING_ITEMS: readonly BrWysiwygToolbarItem[] = [
	'bold',
	'italic',
	'underline',
	'strike',
	'code',
	'separator',
	'textColor',
	'bgColor',
	'separator',
	'link',
	'clearFormat',
] as const

function _blockLabel(block: BrWysiwygBlockType, labels: Locale['wysiwygEditor']): string {
	switch (block) {
		case 'h1':
			return labels.heading1
		case 'h2':
			return labels.heading2
		case 'h3':
			return labels.heading3
		case 'blockquote':
			return labels.quote
		case 'pre':
			return labels.codeBlock
		default:
			return labels.paragraph
	}
}

const ALIGN_ICONS: Record<BrWysiwygAlign, string> = {
	left   : FormatAlignLeft,
	center : FormatAlignCenter,
	right  : FormatAlignRight,
	justify: FormatAlignJustify,
}

const COLOR_SWATCHES: readonly string[] = [
	'#0f172a',
	'#475569',
	'#dc2626',
	'#ea580c',
	'#d97706',
	'#16a34a',
	'#0284c7',
	'#01427f',
	'#7c3aed',
	'#db2777',
]

const HIGHLIGHT_SWATCHES: readonly string[] = [
	'#fef08a',
	'#fed7aa',
	'#fecaca',
	'#bbf7d0',
	'#bae6fd',
	'#ddd6fe',
	'#fbcfe8',
	'#e2e8f0',
]

const FONT_SIZE_PRESETS: readonly string[] = [
	'12px',
	'14px',
	'16px',
	'18px',
	'20px',
	'24px',
	'28px',
	'32px',
	'36px',
	'48px',
]

type _FontOption = {
	label: string
	value: string
}

const DEFAULT_FONT_FAMILIES: readonly _FontOption[] = [
	{ label: 'Default', value: '' },
	{ label: 'Sans-serif', value: 'ui-sans-serif, system-ui, sans-serif' },
	{ label: 'Serif', value: "Georgia, 'Times New Roman', serif" },
	{ label: 'Monospace', value: 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace' },
	{ label: 'Arial', value: 'Arial, sans-serif' },
	{ label: 'Georgia', value: 'Georgia, serif' },
	{ label: 'Times New Roman', value: "'Times New Roman', Times, serif" },
	{ label: 'Verdana', value: 'Verdana, sans-serif' },
]

type _LocalFontData = {
	family        : string
	fullName      : string
	postscriptName: string
	style         : string
}

type _WindowWithLocalFonts = Window & {
	queryLocalFonts?: () => Promise<_LocalFontData[]>
}

function _hasQueryLocalFonts(): boolean {
	return typeof window !== 'undefined'
		&& typeof (window as _WindowWithLocalFonts).queryLocalFonts === 'function'
}

function _displayFontLabel(raw: string, fallback: string): string {
	if (!raw) {
		return fallback
	}

	const first = raw.split(',')[0]?.trim().replace(/^['"]+|['"]+$/g, '') ?? ''
	if (!first) {
		return fallback
	}

	if (first === 'ui-sans-serif') {
		return 'Sans-serif'
	}

	if (first === 'ui-monospace') {
		return 'Monospace'
	}

	return first
}

function _formatFontStackValue(family: string): string {
	return /\s/.test(family) ? `'${family}'` : family
}

/** Contextual element kinds that display a top-right options button + menu. */
export type ContextBlockKind = 'table' | 'columns' | 'image' | 'link' | 'pageBreak'

/** Corner handle identifiers for interactive image resizing. */
export type ImageResizeCorner = 'nw' | 'ne' | 'sw' | 'se'

/** Host bridge passed to toolbar and contextual overlay builders. */
export type ToolbarHost = {
	labels           : State<Locale['wysiwygEditor']>
	formatState      : State<EditorFormatState>
	canUndo          : State<boolean>
	canRedo          : State<boolean>
	disabled         : State<boolean>
	readOnly         : State<boolean>
	selectedImage    : State<HTMLImageElement | null>
	selectedPageBreak: State<HTMLHRElement | null>
	exec             : (command: BrWysiwygCommand, arg?: unknown) => boolean
	getHtml          : () => string
	applyHtml        : (html: string) => void
	saveSelection    : () => void
	getSelectedText  : () => string
	onUploadFile     : (file: File) => void
	onUpdateImage    : (patch: Partial<BrWysiwygImagePayload>) => void
	onDeleteImage    : () => void
	onResizeImage    : (corner: ImageResizeCorner, ev: PointerEvent) => void
	onNudgeImageWidth: (deltaPx: number) => void
	onDeletePageBreak: () => void
	openLinkDialog   : (anchor?: HTMLElement) => void
}

/** Handles returned by `buildContextOverlays` for positioning and teardown. */
export type BuiltContextOverlays = {
	element         : BrElement<'div'>
	triggers        : Record<ContextBlockKind, () => HTMLDivElement | undefined>
	imageResizer    : () => HTMLDivElement | undefined
	setResizeReadout: (label: string | null) => void
	closePopups     : () => void
}

/** Handles returned by `buildToolbarControls` for teardown and programmatic triggers. */
export type BuiltToolbar = {
	children   : BrComponent<any>[]
	openLink   : (anchor?: HTMLElement) => void
	openSource : () => void
	closePopups: () => void
	cleanup    : () => void
}

const _FORMAT_CONTAINER_OPEN_RE = /^<(?:div|table|thead|tbody|tfoot|tr|ul|ol|blockquote)\b/i
const _FORMAT_CONTAINER_CLOSE_RE = /^<\/(?:div|table|thead|tbody|tfoot|tr|ul|ol|blockquote)>$/i
const _FORMAT_BLOCK_CLOSE_RE = /^<\/(?:p|h[1-3]|li|th|td|pre|blockquote|div|table|thead|tbody|tfoot|tr|ul|ol)>$/i
const _FORMAT_VOID_BLOCK_RE = /^<hr\b/i

/** Formats sanitized editor HTML with readable newlines and tab indentation for the HTML source dialog. */
function _formatHtmlSource(html: string): string {
	if (!html.trim()) {
		return ''
	}

	// Protect <pre>...</pre> contents from whitespace reformatting
	const preBlocks: string[] = []
	const masked = html.replace(/<pre\b[\s\S]*?<\/pre>/gi, (match) => {
		const idx = preBlocks.push(match) - 1
		return `<!--BR_PRE_${idx}-->`
	})

	const compact = masked.replace(/>\s+</g, '><').trim()
	const tokens = compact.match(/<[^>]+>|[^<]+/g) ?? []
	const lines: string[] = []
	let depth = 0
	let lineBuf = ''

	const flushLine = () => {
		if (lineBuf) {
			lines.push(`${'\t'.repeat(Math.max(0, depth))}${lineBuf}`)
			lineBuf = ''
		}
	}

	for (const tok of tokens) {
		if (_FORMAT_CONTAINER_OPEN_RE.test(tok)) {
			flushLine()
			lines.push(`${'\t'.repeat(Math.max(0, depth))}${tok}`)
			depth++
			continue
		}

		if (_FORMAT_CONTAINER_CLOSE_RE.test(tok)) {
			flushLine()
			depth = Math.max(0, depth - 1)
			lines.push(`${'\t'.repeat(depth)}${tok}`)
			continue
		}

		if (_FORMAT_VOID_BLOCK_RE.test(tok)) {
			flushLine()
			lines.push(`${'\t'.repeat(Math.max(0, depth))}${tok}`)
			continue
		}

		if (_FORMAT_BLOCK_CLOSE_RE.test(tok)) {
			lineBuf += tok
			flushLine()
			continue
		}

		lineBuf += tok
	}

	flushLine()
	return lines
		.join('\n')
		.replace(/<!--BR_PRE_(\d+)-->/g, (_m, idx) => preBlocks[Number(idx)] ?? '')
}

/** Strips formatting newlines/tabs between adjacent block tags while preserving `<pre>` contents. */
function _compactHtmlSource(html: string): string {
	const preBlocks: string[] = []
	const masked = html.replace(/<pre\b[\s\S]*?<\/pre>/gi, (match) => {
		const idx = preBlocks.push(match) - 1
		return `<!--BR_PRE_${idx}-->`
	})

	const compacted = masked
		.replace(/>\s*\n\s*</g, '><')
		.trim()

	return compacted.replace(/<!--BR_PRE_(\d+)-->/g, (_m, idx) => preBlocks[Number(idx)] ?? '')
}

function _preventFocusLoss(ev: MouseEvent): void {
	ev.preventDefault()
}

function _isInteractiveDisabled(host: ToolbarHost): State<boolean> {
	return State.computed(() => host.disabled.value || host.readOnly.value)
}

function _withTooltip(label: OptionalStateData<string>, child: BrComponent<any>): BrTooltip {
	return new BrTooltip({
		content: label,
		target: BrTooltip.Target.Anchor,
		position: BrTooltip.Position.CenterTop,
		gap: 6,
	}, [child])
}

function _makeIconBtn(
	icon: string,
	label: OptionalStateData<string>,
	onClick: (ev: MouseEvent) => void,
	disabled: State<boolean>,
	extra?: {
		dataCmd?: string
		ref    ?: (el: HTMLButtonElement | undefined) => void
	}
): BrTooltip {
	return _withTooltip(label, new BrButton({
		type: 'button',
		variant: [BrButton.Variant.Icon],
		disabled,
		attributes: {
			'aria-label': label,
			...(extra?.dataCmd ? { 'data-br-cmd': extra.dataCmd } : {}),
		},
		ref: extra?.ref,
		events: {
			mousedown: _preventFocusLoss,
			click: onClick,
		},
	}, [new BrIcon(icon)]))
}

function _makeToggleIconBtn(
	icon: string,
	label: OptionalStateData<string>,
	checked: State<boolean>,
	onToggle: () => void,
	disabled: State<boolean>,
	dataCmd: string,
	ref?: (el: HTMLLabelElement | undefined) => void
): BrTooltip {
	return _withTooltip(label, new BrToggleButton({
		variant: [BrToggleButton.Variant.Icon],
		ariaLabel: label,
		checked,
		disabled,
		ref,
		attributes: {
			'data-br-cmd': dataCmd,
		},
		events: {
			mousedown: _preventFocusLoss,
			click: (ev) => {
				ev.preventDefault()
				if (!disabled.value) {
					onToggle()
				}
			},
		},
	}, [new BrIcon(icon)]))
}

/** Builds a list of toolbar controls and lazy popovers for either the top or floating toolbar. */
export function buildToolbarControls(
	items: readonly BrWysiwygToolbarItem[],
	host: ToolbarHost,
	scopeId: string
): BuiltToolbar {
	const disabled = _isInteractiveDisabled(host)
	const L = <K extends keyof Locale['wysiwygEditor']>(key: K): State<string> =>
		State.computed(() => host.labels.value[key] as string)
	const children: BrComponent<any>[] = []
	const popovers: BrPopover[] = []
	const cleanups: (() => void)[] = []

	let linkTriggerEl: HTMLElement | undefined
	let linkPopover: BrPopover | undefined
	let linkUrlState = new State('')
	let linkTextState = new State('')
	let linkBlankState = new State(true)
	let linkHasExisting = new State(false)

	let sourceDialog: BrDialog | undefined
	const sourceOpen = new State(false)
	const sourceDraft = new State('')
	const sourceCopied = new State(false)
	let copyResetTimer: ReturnType<typeof setTimeout> | undefined

	const ensureSourceDialog = () => {
		if (sourceDialog) {
			return
		}

		const applyDraft = () => {
			if (host.disabled.value || host.readOnly.value) {
				return
			}

			host.applyHtml(_compactHtmlSource(sourceDraft.value))
			sourceOpen.set(false)
		}

		sourceDialog = withoutDefaults(() => new BrDialog({
			open: sourceOpen,
			ariaLabel: L('htmlSourceEditor'),
			className: 'br:wysiwyg-source-dialog',
			header: [
				new BrHeading({ level: 4 }, [L('htmlSource')]),
				_withTooltip(L('close'), new BrButton({
					type: 'button',
					variant: [BrButton.Variant.Icon],
					attributes: { 'aria-label': L('closeHtmlSourceDialog') },
					events: { click: () => sourceOpen.set(false) },
				}, [new BrIcon(Close)])),
			],
			footer: [
				new BrButton({
					type: 'button',
					variant: [BrButton.Variant.Outlined],
					attributes: { 'data-br-cmd': 'copyHtmlSource' },
					events: {
						click: () => {
							if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
								void navigator.clipboard.writeText(sourceDraft.value).then(() => {
									sourceCopied.set(true)
									clearTimeout(copyResetTimer)
									copyResetTimer = setTimeout(() => sourceCopied.set(false), 1600)
								})
							}
						},
					},
				}, [
					new BrIcon(ContentCopy),
					State.computed(() => sourceCopied.value ? host.labels.value.copied : host.labels.value.copy),
				]),
				new BrButton({
					type: 'button',
					variant: [BrButton.Variant.Outlined],
					disabled: State.computed(() => host.disabled.value || host.readOnly.value),
					attributes: { 'data-br-cmd': 'formatHtmlSource' },
					events: {
						click: () => {
							sourceDraft.set(_formatHtmlSource(sourceDraft.value))
						},
					},
				}, [L('format')]),
				new BrElement('span', { attributes: { 'data-br-dialog-spacer': '' } }),
				new BrButton({
					type: 'button',
					variant: [BrButton.Variant.Outlined],
					events: { click: () => sourceOpen.set(false) },
				}, [L('cancel')]),
				new BrButton({
					type: 'button',
					variant: [BrButton.Variant.Filled],
					disabled: State.computed(() => host.disabled.value || host.readOnly.value),
					attributes: { 'data-br-cmd': 'applyHtmlSource' },
					events: { click: applyDraft },
				}, [L('apply')]),
			],
		}, [
			new BrElement('div', { attributes: { 'data-br-source-body': '' } }, [
				new BrMultiLineInput({
					value: sourceDraft,
					lines: 14,
					minLines: 10,
					maxLines: 22,
					spellcheck: false,
					readOnly: host.readOnly,
					disabled: host.disabled,
					placeholder: '<p>Enter HTML...</p>',
					ariaLabel: L('htmlSourceCode'),
					inputEvents: {
						keydown: (ev) => {
							if ((ev.ctrlKey || ev.metaKey) && ev.key === 'Enter') {
								ev.preventDefault()
								applyDraft()
							}
						},
					},
				}),
				new BrElement('p', { attributes: { 'data-br-source-hint': '' } }, [
					L('htmlSourceHint'),
				]),
			]),
		]))

		children.push(sourceDialog)
	}

	const openSource = () => {
		if (host.disabled.value) {
			return
		}

		ensureSourceDialog()
		sourceCopied.set(false)
		sourceDraft.set(_formatHtmlSource(host.getHtml()))
		sourceOpen.set(true)
	}

	const openLink = (anchor?: HTMLElement) => {
		if (disabled.value || !linkPopover) {
			return
		}

		host.saveSelection()
		const fmt = host.formatState.value
		linkHasExisting.set(fmt.link)
		linkUrlState.set(fmt.link ? fmt.linkHref : '')
		linkTextState.set(fmt.link ? '' : host.getSelectedText())
		linkBlankState.set(fmt.link ? fmt.linkTarget === '_blank' : true)
		linkPopover.open({ anchor: anchor ?? linkTriggerEl })
	}

	const ensureLinkPopover = () => {
		if (linkPopover) {
			return
		}

		const submitLink = () => {
			const payload: BrWysiwygLinkPayload = {
				href  : linkUrlState.value,
				text  : linkTextState.value || undefined,
				target: linkBlankState.value ? '_blank' : '_self',
			}
			if (host.exec('link', payload)) {
				linkPopover?.close()
			}
		}

		linkPopover = withoutDefaults(() => new BrPopover({
			role: BrPopover.Role.Dialog,
			ariaLabel: L('insertOrEditLink'),
			position: BrPopover.Position.CenterBottom,
			gap: 6,
			className: 'br:wysiwyg-popover',
		}, [
			new BrElement('div', { attributes: { 'data-br-popover-form': 'link' } }, [
				new BrInput({
					placeholder: 'https://example.com',
					value: linkUrlState,
					ariaLabel: L('linkUrl'),
					inputEvents: {
						keydown: (ev) => {
							if (ev.key === 'Enter') {
								ev.preventDefault()
								submitLink()
							}
						},
					},
				}),
				new BrInput({
					placeholder: L('linkTextPlaceholder'),
					value: linkTextState,
					ariaLabel: L('linkText'),
					inputEvents: {
						keydown: (ev) => {
							if (ev.key === 'Enter') {
								ev.preventDefault()
								submitLink()
							}
						},
					},
				}),
				new BrCheckBox({
					checked: linkBlankState,
				}, [L('openInNewTab')]),
				new BrElement('div', { attributes: { 'data-br-popover-actions': '' } }, [
					new BrButton({
						type: 'button',
						variant: [BrButton.Variant.Filled],
						events: { click: submitLink },
					}, [L('apply')]),
					new BrButton({
						type: 'button',
						variant: [BrButton.Variant.Outlined],
						disabled: State.computed(() => !linkHasExisting.value),
						events: {
							click: () => {
								host.exec('unlink')
								linkPopover?.close()
							},
						},
					}, [L('unlink')]),
				]),
			]),
		]))

		popovers.push(linkPopover)
		children.push(linkPopover)
	}

	withoutDefaults(() => {
		for (const item of items) {
			if (item === 'separator') {
				children.push(new BrElement('span', {
					attributes: {
						role: 'separator',
						'aria-orientation': 'vertical',
						'data-br-separator': '',
					},
				}))
				continue
			}

			if (item === 'undo') {
				children.push(_makeIconBtn(
					Undo,
					L('undo'),
					() => host.exec('undo'),
					State.computed(() => disabled.value || !host.canUndo.value),
					{ dataCmd: 'undo' }
				))
				continue
			}

			if (item === 'redo') {
				children.push(_makeIconBtn(
					Redo,
					L('redo'),
					() => host.exec('redo'),
					State.computed(() => disabled.value || !host.canRedo.value),
					{ dataCmd: 'redo' }
				))
				continue
			}

			if (item === 'block') {
				let blockTrigger: HTMLButtonElement | undefined
				const blockLabel = State.computed(() =>
					_blockLabel(host.formatState.value.block, host.labels.value)
				)
				const blockMenu = new BrMenu({
					ariaLabel: L('blockFormat'),
					position: BrPopover.Position.CenterBottom,
					gap: 4,
				}, [
					new BrMenuItemRadio({
						name: `${scopeId}-block`,
						value: 'p',
						checked: State.computed(() => host.formatState.value.block === 'p'),
						onChange: (checked) => checked && host.exec('paragraph'),
					}, [L('paragraph')]),
					new BrMenuItemRadio({
						name: `${scopeId}-block`,
						value: 'h1',
						checked: State.computed(() => host.formatState.value.block === 'h1'),
						onChange: (checked) => checked && host.exec('h1'),
					}, [L('heading1')]),
					new BrMenuItemRadio({
						name: `${scopeId}-block`,
						value: 'h2',
						checked: State.computed(() => host.formatState.value.block === 'h2'),
						onChange: (checked) => checked && host.exec('h2'),
					}, [L('heading2')]),
					new BrMenuItemRadio({
						name: `${scopeId}-block`,
						value: 'h3',
						checked: State.computed(() => host.formatState.value.block === 'h3'),
						onChange: (checked) => checked && host.exec('h3'),
					}, [L('heading3')]),
					new BrMenuItemRadio({
						name: `${scopeId}-block`,
						value: 'blockquote',
						checked: State.computed(() => host.formatState.value.block === 'blockquote'),
						onChange: (checked) => checked && host.exec('blockquote'),
					}, [L('quote')]),
					new BrMenuItemRadio({
						name: `${scopeId}-block`,
						value: 'pre',
						checked: State.computed(() => host.formatState.value.block === 'pre'),
						onChange: (checked) => checked && host.exec('codeBlock'),
					}, [L('codeBlock')]),
				])
				popovers.push(blockMenu)

				children.push(
					_withTooltip(L('blockFormat'), new BrButton({
						type: 'button',
						disabled,
						attributes: {
							'aria-label': L('blockFormat'),
							'aria-haspopup': 'menu',
							'data-br-cmd': 'block',
						},
						ref: (el) => { blockTrigger = el },
						events: {
							mousedown: _preventFocusLoss,
							click: () => {
								host.saveSelection()
								blockMenu.toggle({ anchor: blockTrigger })
							},
						},
					}, [
						new BrIcon(Title),
						new BrElement('span', { attributes: { 'data-br-btn-label': '' } }, [blockLabel]),
						new BrIcon(ArrowDropDown),
					])),
					blockMenu
				)
				continue
			}

			if (item === 'fontFamily') {
				let fontTrigger: HTMLButtonElement | undefined
				const fontQuery = new State('')
				const localFonts = new State<readonly _FontOption[]>([])
				const localFontStatus = new State<'idle' | 'loading' | 'loaded' | 'denied'>('idle')
				const fontLabel = State.computed(() =>
					_displayFontLabel(host.formatState.value.fontFamily, host.labels.value.font)
				)

				const loadLocalFonts = async () => {
					if (!_hasQueryLocalFonts() || localFontStatus.value === 'loading') {
						return
					}

					localFontStatus.set('loading')
					try {
						const queryFn = (window as _WindowWithLocalFonts).queryLocalFonts!
						const entries = await queryFn()
						const seen = new Set<string>(
							DEFAULT_FONT_FAMILIES.map(f => f.label.toLowerCase())
						)
						const families: string[] = []
						for (const entry of entries) {
							const fam = entry?.family?.trim()
							if (fam && !seen.has(fam.toLowerCase())) {
								seen.add(fam.toLowerCase())
								families.push(fam)
							}
						}

						families.sort((a, b) => a.localeCompare(b))
						localFonts.set(families.map(fam => ({
							label: fam,
							value: _formatFontStackValue(fam),
						})))
						localFontStatus.set('loaded')
					}
					catch {
						localFontStatus.set('denied')
					}
				}

				const tryAutoLoadLocalFonts = async () => {
					if (
						!_hasQueryLocalFonts()
						|| localFontStatus.value !== 'idle'
						|| typeof navigator === 'undefined'
						|| !navigator.permissions
						|| typeof navigator.permissions.query !== 'function'
					) {
						return
					}

					try {
						const perm = await navigator.permissions.query({
							name: 'local-fonts' as PermissionName,
						})
						if (perm.state === 'granted') {
							void loadLocalFonts()
						}
					}
					catch {
						// Permission query for 'local-fonts' unsupported; user can click Load
					}
				}

				const filteredFonts = State.computed(() => {
					const q = fontQuery.value.trim().toLowerCase()
					const all = [...DEFAULT_FONT_FAMILIES, ...localFonts.value]
					if (!q) {
						return all
					}

					return all.filter(opt => opt.label.toLowerCase().includes(q))
				})

				const fontPopover = new BrPopover({
					role: BrPopover.Role.Dialog,
					ariaLabel: L('fontFamily'),
					position: BrPopover.Position.CenterBottom,
					gap: 6,
					className: 'br:wysiwyg-popover br:wysiwyg-font-popover',
				}, [
					new BrElement('div', { attributes: { 'data-br-popover-form': 'font-family' } }, [
						new BrInput({
							placeholder: L('searchFontsPlaceholder'),
							value: fontQuery,
							ariaLabel: L('searchFontFamily'),
						}),
						new BrElement('div', {
							attributes: {
								'data-br-local-fonts-bar': '',
								hidden: State.computed(
									() => !_hasQueryLocalFonts() || localFontStatus.value === 'loaded'
								),
							},
						}, [
							new BrButton({
								type: 'button',
								variant: [BrButton.Variant.Tonal],
								disabled: State.computed(() => localFontStatus.value === 'loading'),
								attributes: { 'data-br-cmd': 'loadLocalFonts' },
								events: {
									click: () => void loadLocalFonts(),
								},
							}, [
								State.computed(() => {
									const st = localFontStatus.value
									if (st === 'loading') {
										return host.labels.value.loadingLocalFonts
									}

									if (st === 'denied') {
										return host.labels.value.retryLocalFonts
									}

									return host.labels.value.loadLocalFonts
								}),
							]),
						]),
						new BrElement('div', {
							attributes: {
								role: 'listbox',
								'aria-label': L('fontFamilyOptions'),
								'data-br-font-list': '',
							},
						}, State.computed(() => {
							const active = host.formatState.value.fontFamily
							const list = filteredFonts.value
							if (list.length === 0) {
								return [
									new BrElement('span', { attributes: { 'data-br-font-empty': '' } }, [
										host.labels.value.noMatchingFonts,
									]),
								]
							}

							return list.map(opt => {
								const isSelected = active === opt.value
								const displayLabel = opt.value === '' ? host.labels.value.default : opt.label
								return new BrButton({
									type: 'button',
									variant: isSelected ? [BrButton.Variant.Tonal] : [],
									attributes: {
										role: 'option',
										'aria-selected': isSelected ? 'true' : 'false',
										'data-br-font-option': opt.label,
									},
									style: opt.value ? { 'font-family': opt.value } : undefined,
									events: {
										mousedown: _preventFocusLoss,
										click: () => {
											host.exec('fontFamily', opt.value)
											fontPopover.close()
										},
									},
								}, [displayLabel])
							})
						})),
					]),
				])
				popovers.push(fontPopover)

				children.push(
					_withTooltip(L('fontFamily'), new BrButton({
						type: 'button',
						disabled,
						attributes: {
							'aria-label': L('fontFamily'),
							'aria-haspopup': 'dialog',
							'data-br-cmd': 'fontFamily',
						},
						ref: (el) => { fontTrigger = el },
						events: {
							mousedown: _preventFocusLoss,
							click: () => {
								host.saveSelection()
								fontQuery.set('')
								fontPopover.toggle({ anchor: fontTrigger })
								void tryAutoLoadLocalFonts()
							},
						},
					}, [
						new BrElement('span', { attributes: { 'data-br-font-label': '' } }, [fontLabel]),
						new BrIcon(ArrowDropDown),
					])),
					fontPopover
				)
				continue
			}

			if (item === 'fontSize') {
				let sizeTrigger: HTMLButtonElement | undefined
				const sizeLabel = State.computed(() =>
					host.formatState.value.fontSize || host.labels.value.size
				)
				const customSize = new State('')

				const applyCustomSize = () => {
					const raw = customSize.value.trim()
					if (host.exec('fontSize', raw)) {
						sizePopover.close()
					}
				}

				const sizePopover = new BrPopover({
					role: BrPopover.Role.Dialog,
					ariaLabel: L('fontSize'),
					position: BrPopover.Position.CenterBottom,
					gap: 6,
					className: 'br:wysiwyg-popover br:wysiwyg-size-popover',
				}, [
					new BrElement('div', { attributes: { 'data-br-popover-form': 'font-size' } }, [
						new BrElement('div', { attributes: { 'data-br-size-input-row': '' } }, [
							new BrInput({
								placeholder: L('customFontSizePlaceholder'),
								value: customSize,
								ariaLabel: L('customFontSize'),
								inputEvents: {
									keydown: (ev) => {
										if (ev.key === 'Enter') {
											ev.preventDefault()
											applyCustomSize()
										}
									},
								},
							}),
							new BrButton({
								type: 'button',
								variant: [BrButton.Variant.Filled],
								attributes: { 'data-br-cmd': 'applyFontSize' },
								events: { click: applyCustomSize },
							}, [L('apply')]),
						]),
						new BrElement('div', {
							attributes: {
								role: 'listbox',
								'aria-label': L('fontSizePresets'),
								'data-br-size-list': '',
							},
						}, [
							new BrButton({
								type: 'button',
								variant: State.computed(() =>
									host.formatState.value.fontSize === '' ? [BrButton.Variant.Tonal] : []
								),
								attributes: {
									role: 'option',
									'aria-selected': State.computed(() =>
										host.formatState.value.fontSize === '' ? 'true' : 'false'
									),
									'data-br-font-size': 'default',
								},
								events: {
									mousedown: _preventFocusLoss,
									click: () => {
										host.exec('fontSize', '')
										sizePopover.close()
									},
								},
							}, [L('default')]),
							...FONT_SIZE_PRESETS.map(size => new BrButton({
								type: 'button',
								variant: State.computed(() =>
									host.formatState.value.fontSize === size ? [BrButton.Variant.Tonal] : []
								),
								attributes: {
									role: 'option',
									'aria-selected': State.computed(() =>
										host.formatState.value.fontSize === size ? 'true' : 'false'
									),
									'data-br-font-size': size,
								},
								events: {
									mousedown: _preventFocusLoss,
									click: () => {
										host.exec('fontSize', size)
										sizePopover.close()
									},
								},
							}, [size])),
						]),
					]),
				])
				popovers.push(sizePopover)

				children.push(
					_withTooltip(L('fontSize'), new BrButton({
						type: 'button',
						disabled,
						attributes: {
							'aria-label': L('fontSize'),
							'aria-haspopup': 'dialog',
							'data-br-cmd': 'fontSize',
						},
						ref: (el) => { sizeTrigger = el },
						events: {
							mousedown: _preventFocusLoss,
							click: () => {
								host.saveSelection()
								customSize.set(host.formatState.value.fontSize)
								sizePopover.toggle({ anchor: sizeTrigger })
							},
						},
					}, [
						new BrIcon(FormatSize),
						new BrElement('span', { attributes: { 'data-br-size-label': '' } }, [sizeLabel]),
						new BrIcon(ArrowDropDown),
					])),
					sizePopover
				)
				continue
			}

			if (item === 'bold') {
				children.push(_makeToggleIconBtn(
					FormatBold,
					L('bold'),
					State.computed(() => host.formatState.value.bold),
					() => host.exec('bold'),
					disabled,
					'bold'
				))
				continue
			}

			if (item === 'italic') {
				children.push(_makeToggleIconBtn(
					FormatItalic,
					L('italic'),
					State.computed(() => host.formatState.value.italic),
					() => host.exec('italic'),
					disabled,
					'italic'
				))
				continue
			}

			if (item === 'underline') {
				children.push(_makeToggleIconBtn(
					FormatUnderlined,
					L('underline'),
					State.computed(() => host.formatState.value.underline),
					() => host.exec('underline'),
					disabled,
					'underline'
				))
				continue
			}

			if (item === 'strike') {
				children.push(_makeToggleIconBtn(
					FormatStrikethrough,
					L('strike'),
					State.computed(() => host.formatState.value.strike),
					() => host.exec('strike'),
					disabled,
					'strike'
				))
				continue
			}

			if (item === 'code') {
				children.push(_makeToggleIconBtn(
					Code,
					L('inlineCode'),
					State.computed(() => host.formatState.value.code),
					() => host.exec('code'),
					disabled,
					'code'
				))
				continue
			}

			if (item === 'textColor' || item === 'bgColor') {
				const isBg = item === 'bgColor'
				let colorTrigger: HTMLButtonElement | undefined
				const colorVal = new State(isBg ? '#fef08a' : '#01427f')
				const colorLabel = isBg ? L('highlightColor') : L('textColor')
				const isAutomatic = State.computed(() =>
					isBg
						? host.formatState.value.bgColor === ''
						: host.formatState.value.textColor === ''
				)

				const colorPopover = new BrPopover({
					role: BrPopover.Role.Dialog,
					ariaLabel: colorLabel,
					position: BrPopover.Position.CenterBottom,
					gap: 6,
					className: 'br:wysiwyg-popover br:wysiwyg-color-popover',
				}, [
					new BrElement('div', { attributes: { 'data-br-popover-form': 'color' } }, [
						new BrButton({
							type: 'button',
							variant: State.computed(() =>
								isAutomatic.value
									? [BrButton.Variant.Tonal]
									: [BrButton.Variant.Outlined]
							),
							attributes: {
								'aria-pressed': State.computed(() => isAutomatic.value ? 'true' : 'false'),
								'data-br-cmd': isBg ? 'bgColorAutomatic' : 'textColorAutomatic',
							},
							events: {
								mousedown: _preventFocusLoss,
								click: () => {
									host.exec(isBg ? 'background' : 'color', null)
									colorPopover.close()
								},
							},
						}, [
							new BrIcon(FormatColorReset),
							L('automatic'),
						]),
						new BrColorPickerView({
							ariaLabel: colorLabel,
							value: colorVal,
							alpha: false,
							copyable: false,
							eyedropper: false,
							swatches: isBg ? HIGHLIGHT_SWATCHES : COLOR_SWATCHES,
							onChange: (hex) => {
								host.exec(isBg ? 'background' : 'color', hex)
							},
						}),
					]),
				])
				popovers.push(colorPopover)

				children.push(
					_makeIconBtn(
						isBg ? FormatInkHighlighter : FormatColorText,
						colorLabel,
						() => {
							host.saveSelection()
							const active = isBg
								? host.formatState.value.bgColor
								: host.formatState.value.textColor
							if (active) {
								colorVal.set(active)
							}

							colorPopover.toggle({ anchor: colorTrigger })
						},
						disabled,
						{
							dataCmd: item,
							ref: (el) => { colorTrigger = el },
						}
					),
					colorPopover
				)
				continue
			}

			if (item === 'clearFormat') {
				children.push(_makeIconBtn(
					FormatClear,
					L('clearFormatting'),
					() => host.exec('clearFormat'),
					disabled,
					{ dataCmd: 'clearFormat' }
				))
				continue
			}

			if (item === 'align') {
				let alignTrigger: HTMLButtonElement | undefined
				const alignIcon = State.computed(() => ALIGN_ICONS[host.formatState.value.align])
				const alignMenu = new BrMenu({
					ariaLabel: L('textAlignment'),
					position: BrPopover.Position.CenterBottom,
					gap: 4,
				}, [
					new BrMenuItemRadio({
						name: `${scopeId}-align`,
						value: 'left',
						checked: State.computed(() => host.formatState.value.align === 'left'),
						onChange: (c) => c && host.exec('alignLeft'),
					}, [L('alignLeft')]),
					new BrMenuItemRadio({
						name: `${scopeId}-align`,
						value: 'center',
						checked: State.computed(() => host.formatState.value.align === 'center'),
						onChange: (c) => c && host.exec('alignCenter'),
					}, [L('alignCenter')]),
					new BrMenuItemRadio({
						name: `${scopeId}-align`,
						value: 'right',
						checked: State.computed(() => host.formatState.value.align === 'right'),
						onChange: (c) => c && host.exec('alignRight'),
					}, [L('alignRight')]),
					new BrMenuItemRadio({
						name: `${scopeId}-align`,
						value: 'justify',
						checked: State.computed(() => host.formatState.value.align === 'justify'),
						onChange: (c) => c && host.exec('alignJustify'),
					}, [L('justify')]),
				])
				popovers.push(alignMenu)

				children.push(
					_withTooltip(L('textAlignment'), new BrButton({
						type: 'button',
						variant: [BrButton.Variant.Icon],
						disabled,
						attributes: {
							'aria-label': L('textAlignment'),
							'aria-haspopup': 'menu',
							'data-br-cmd': 'align',
						},
						ref: (el) => { alignTrigger = el },
						events: {
							mousedown: _preventFocusLoss,
							click: () => {
								host.saveSelection()
								alignMenu.toggle({ anchor: alignTrigger })
							},
						},
					}, [new BrIcon(alignIcon)])),
					alignMenu
				)
				continue
			}

			if (item === 'bulletList') {
				children.push(_makeToggleIconBtn(
					FormatListBulleted,
					L('bulletList'),
					State.computed(() => host.formatState.value.bulletList),
					() => host.exec('bulletList'),
					disabled,
					'bulletList'
				))
				continue
			}

			if (item === 'orderedList') {
				children.push(_makeToggleIconBtn(
					FormatListNumbered,
					L('numberedList'),
					State.computed(() => host.formatState.value.orderedList),
					() => host.exec('orderedList'),
					disabled,
					'orderedList'
				))
				continue
			}

			if (item === 'blockquote') {
				children.push(_makeToggleIconBtn(
					FormatQuote,
					L('blockquote'),
					State.computed(() => host.formatState.value.block === 'blockquote'),
					() => host.exec('blockquote'),
					disabled,
					'blockquote'
				))
				continue
			}

			if (item === 'codeBlock') {
				children.push(_makeToggleIconBtn(
					CodeBlocks,
					L('codeBlock'),
					State.computed(() => host.formatState.value.block === 'pre'),
					() => host.exec('codeBlock'),
					disabled,
					'codeBlock'
				))
				continue
			}

			if (item === 'link') {
				ensureLinkPopover()
				children.push(_makeToggleIconBtn(
					Link,
					L('insertOrEditLinkShortcut'),
					State.computed(() => host.formatState.value.link),
					() => openLink(linkTriggerEl),
					disabled,
					'link',
					(el) => { linkTriggerEl = el }
				))

				continue
			}

			if (item === 'image') {
				let imgTrigger: HTMLButtonElement | undefined
				const imgUrl = new State('')
				const imgAlt = new State('')
				let fileInputEl: HTMLInputElement | undefined

				const imgPopover = new BrPopover({
					role: BrPopover.Role.Dialog,
					ariaLabel: L('insertImage'),
					position: BrPopover.Position.CenterBottom,
					gap: 6,
					className: 'br:wysiwyg-popover',
				}, [
					new BrElement('div', { attributes: { 'data-br-popover-form': 'image' } }, [
						new BrInput({
							placeholder: 'https://example.com/image.png',
							value: imgUrl,
							ariaLabel: L('imageUrl'),
						}),
						new BrInput({
							placeholder: L('imageAltPlaceholder'),
							value: imgAlt,
							ariaLabel: L('imageAltText'),
						}),
						new BrElement('input', {
							attributes: {
								type: 'file',
								accept: 'image/*',
								hidden: true,
							},
							ref: (el) => { fileInputEl = el },
							events: {
								change: () => {
									const file = fileInputEl?.files?.[0]
									if (file) {
										host.onUploadFile(file)
										imgPopover.close()
										if (fileInputEl) {
											fileInputEl.value = ''
										}
									}
								},
							},
						}),
						new BrElement('div', { attributes: { 'data-br-popover-actions': '' } }, [
							new BrButton({
								type: 'button',
								variant: [BrButton.Variant.Filled],
								events: {
									click: () => {
										if (host.exec('image', {
											src: imgUrl.value,
											alt: imgAlt.value,
										})) {
											imgUrl.set('')
											imgAlt.set('')
											imgPopover.close()
										}
									},
								},
							}, [L('insert')]),
							new BrButton({
								type: 'button',
								variant: [BrButton.Variant.Outlined],
								events: {
									click: () => fileInputEl?.click(),
								},
							}, [L('uploadFile')]),
						]),
					]),
				])
				popovers.push(imgPopover)

				children.push(
					_makeIconBtn(
						AddPhotoAlternate,
						L('insertImage'),
						() => {
							host.saveSelection()
							imgPopover.toggle({ anchor: imgTrigger })
						},
						disabled,
						{
							dataCmd: 'image',
							ref: (el) => { imgTrigger = el },
						}
					),
					imgPopover
				)
				continue
			}

			if (item === 'table') {
				let tableTrigger: HTMLButtonElement | undefined
				const rowsState = new State('3')
				const colsState = new State('3')
				const headerState = new State(true)

				const tablePopover = new BrPopover({
					role: BrPopover.Role.Dialog,
					ariaLabel: L('insertTable'),
					position: BrPopover.Position.CenterBottom,
					gap: 6,
					className: 'br:wysiwyg-popover',
				}, [
					new BrElement('div', { attributes: { 'data-br-popover-form': 'table' } }, [
						new BrElement('div', { attributes: { 'data-br-popover-grid-inputs': '' } }, [
							new BrElement('label', {}, [
								L('rows'),
								new BrInput({
									type: 'number',
									value: rowsState,
									ariaLabel: L('tableRows'),
									attributes: { min: 1, max: 20 },
								}),
							]),
							new BrElement('label', {}, [
								L('cols'),
								new BrInput({
									type: 'number',
									value: colsState,
									ariaLabel: L('tableColumns'),
									attributes: { min: 1, max: 12 },
								}),
							]),
						]),
						new BrCheckBox({
							checked: headerState,
						}, [L('headerRow')]),
						new BrElement('div', { attributes: { 'data-br-popover-actions': '' } }, [
							new BrButton({
								type: 'button',
								variant: [BrButton.Variant.Filled],
								events: {
									click: () => {
										const rows = Number.parseInt(rowsState.value, 10) || 3
										const cols = Number.parseInt(colsState.value, 10) || 3
										host.exec('table', {
											rows,
											cols,
											header: headerState.value,
										})
										tablePopover.close()
									},
								},
							}, [L('insertTable')]),
						]),
					]),
				])
				popovers.push(tablePopover)

				children.push(
					_makeIconBtn(
						Table,
						L('insertTable'),
						() => {
							host.saveSelection()
							tablePopover.toggle({ anchor: tableTrigger })
						},
						disabled,
						{
							dataCmd: 'table',
							ref: (el) => { tableTrigger = el },
						}
					),
					tablePopover
				)
				continue
			}

			if (item === 'columns') {
				let colsTrigger: HTMLButtonElement | undefined
				const colsForm = _createColumnsConfigForm({
					formKind: 'columns-insert',
					submitLabel: L('insertColumns'),
					submitCmd: 'columnsInsert',
					labels: host.labels,
					disabled,
					onSubmit: (tracks) => {
						host.exec('columns', { tracks })
						colsPopover.close()
					},
				})
				cleanups.push(colsForm.cleanup)

				const colsPopover = new BrPopover({
					role: BrPopover.Role.Dialog,
					ariaLabel: L('insertColumns'),
					position: BrPopover.Position.CenterBottom,
					gap: 6,
					className: 'br:wysiwyg-popover br:wysiwyg-columns-popover',
				}, [colsForm.element])
				popovers.push(colsPopover)

				children.push(
					_makeIconBtn(
						ViewColumn,
						L('insertColumns'),
						() => {
							host.saveSelection()
							colsPopover.toggle({ anchor: colsTrigger })
						},
						disabled,
						{
							dataCmd: 'columns',
							ref: (el) => { colsTrigger = el },
						}
					),
					colsPopover
				)
				continue
			}

			if (item === 'horizontalRule') {
				children.push(_makeIconBtn(
					HorizontalRule,
					L('insertHorizontalRule'),
					() => host.exec('horizontalRule'),
					disabled,
					{ dataCmd: 'horizontalRule' }
				))
				continue
			}

			if (item === 'pageBreak') {
				children.push(_makeIconBtn(
					InsertPageBreak,
					L('insertPageBreak'),
					() => host.exec('pageBreak'),
					disabled,
					{ dataCmd: 'pageBreak' }
				))
				continue
			}

			if (item === 'source') {
				ensureSourceDialog()
				children.push(_makeIconBtn(
					CodeBlocks,
					L('viewEditHtmlSource'),
					() => openSource(),
					State.computed(() => host.disabled.value),
					{ dataCmd: 'source' }
				))
				continue
			}

			if (item === 'print') {
				children.push(_makeIconBtn(
					Print,
					L('printDocument'),
					() => host.exec('print'),
					State.computed(() => host.disabled.value),
					{ dataCmd: 'print' }
				))
			}
		}
	})

	// Ensure link popover and HTML source dialog exist even when omitted from custom toolbarItems
	ensureLinkPopover()
	ensureSourceDialog()

	return {
		children,
		openLink,
		openSource,
		closePopups: () => {
			for (const pop of popovers) {
				pop.close()
			}

			sourceOpen.set(false)
		},
		cleanup: () => {
			clearTimeout(copyResetTimer)
			sourceOpen.set(false)
			for (const pop of popovers) {
				pop.close()
			}

			for (const fn of cleanups) {
				fn()
			}
		},
	}
}

type _EditableColumnTrack = {
	unit : BrWysiwygColumnUnit
	value: number
}

function _parseTrackStringsToEditable(rawTracks: readonly string[]): _EditableColumnTrack[] {
	if (!rawTracks.length) {
		return [
			{ unit: '1fr', value: 200 },
			{ unit: '1fr', value: 200 },
		]
	}

	return rawTracks.map((raw) => {
		const trimmed = raw.trim().toLowerCase()
		if (trimmed.endsWith('px')) {
			const n = Math.max(1, Math.min(4000, Math.round(Number.parseFloat(trimmed) || 200)))
			return { unit: 'px', value: n }
		}

		return { unit: '1fr', value: 200 }
	})
}

function _createColumnsConfigForm(options: {
	formKind   : 'columns-insert' | 'columns-edit'
	submitLabel: OptionalStateData<string>
	submitCmd  : string
	labels     : State<Locale['wysiwygEditor']>
	disabled   : State<boolean>
	onSubmit   : (tracks: BrWysiwygColumnTrack[]) => void
	onCancel  ?: () => void
}): {
	element: BrElement<'div'>
	sync   : (tracks: readonly string[]) => void
	cleanup: () => void
} {
	const L = <K extends keyof Locale['wysiwygEditor']>(key: K): State<string> =>
		State.computed(() => options.labels.value[key] as string)
	const tracksState = new State<_EditableColumnTrack[]>([
		{ unit: '1fr', value: 200 },
		{ unit: '1fr', value: 200 },
	])
	const countText = new State('2')
	let syncingCount = false
	let rowHostEl: HTMLDivElement | undefined
	let mountedRows: BrElement<'div'>[] = []
	let rowUnsubs: (() => void)[] = []

	const setTrackCount = (rawCount: number, updateText = true) => {
		const nextCount = Math.max(1, Math.min(24, Math.floor(rawCount || 1)))
		const cur = tracksState.value
		if (nextCount !== cur.length) {
			const next = cur.slice(0, nextCount)
			while (next.length < nextCount) {
				next.push({ unit: '1fr', value: 200 })
			}

			tracksState.set(next)
		}

		if (updateText) {
			syncingCount = true
			countText.set(String(nextCount))
			syncingCount = false
		}
	}

	const submit = () => {
		const payload: BrWysiwygColumnTrack[] = tracksState.value.map(t => (
			t.unit === 'px'
				? { unit: 'px', value: Math.max(1, Math.min(4000, Math.round(t.value || 200))) }
				: { unit: '1fr' }
		))
		options.onSubmit(payload)
	}

	const clearRows = () => {
		for (const unsub of rowUnsubs) {
			unsub()
		}

		rowUnsubs = []
		for (const row of mountedRows) {
			row.remove()
		}

		mountedRows = []
	}

	const renderRows = () => {
		if (!rowHostEl) {
			return
		}

		clearRows()
		const list = tracksState.value
		const nodes: Node[] = []

		for (let i = 0; i < list.length; i++) {
			const idx = i
			const initial = list[idx]
			const pxText = new State(initial.unit === 'px' ? String(initial.value) : '')
			const isFr = State.computed(() => (tracksState.value[idx]?.unit ?? '1fr') === '1fr')
			const isPx = State.computed(() => (tracksState.value[idx]?.unit ?? '1fr') === 'px')
			let pxWrapperEl: HTMLDivElement | undefined

			const unsubPx = pxText.subscribe((raw) => {
				const cur = tracksState.value[idx]
				if (!cur || cur.unit !== 'px') {
					return
				}

				const parsed = Number.parseInt(raw, 10)
				if (!Number.isFinite(parsed) || parsed < 1) {
					return
				}

				const clamped = Math.min(4000, parsed)
				if (clamped !== cur.value) {
					const next = tracksState.value.slice()
					next[idx] = { unit: 'px', value: clamped }
					tracksState.set(next)
				}
			})
			rowUnsubs.push(unsubPx)

			const setUnit = (unit: BrWysiwygColumnUnit) => {
				const cur = tracksState.value[idx]
				if (!cur || cur.unit === unit) {
					return
				}

				const next = tracksState.value.slice()
				const pxVal = Math.max(1, Math.min(4000, Math.round(cur.value || 200)))
				next[idx] = { unit, value: pxVal }
				tracksState.set(next)
				pxText.set(unit === 'px' ? String(pxVal) : '')
				if (unit === 'px') {
					setTimeout(() => {
						const input = pxWrapperEl?.querySelector('input')
						input?.focus()
					}, 0)
				}
			}

			const colIndex = idx + 1
			const row = new BrElement('div', {
				attributes: {
					'data-br-columns-row': '',
					'data-br-col-index': String(idx),
				},
			}, [
				new BrElement('span', { attributes: { 'data-br-columns-idx': '' } }, [
					State.computed(() => formatLocaleTemplate(
						options.labels.value.columnShort,
						{ index: colIndex },
						colIndex
					)),
				]),
				new BrElement('div', { attributes: { 'data-br-columns-units': '' } }, [
					new BrToggleButton({
						variant: [BrButton.Variant.Outlined],
						ariaLabel: State.computed(() => formatLocaleTemplate(
							options.labels.value.columnUnit,
							{ index: colIndex, unit: '1fr' },
							colIndex,
							'1fr'
						)),
						checked: isFr,
						disabled: options.disabled,
						attributes: { 'data-br-col-unit': '1fr' },
						events: {
							mousedown: _preventFocusLoss,
							click: (ev) => {
								ev.preventDefault()
								setUnit('1fr')
							},
						},
					}, ['1fr']),
					new BrToggleButton({
						variant: [BrButton.Variant.Outlined],
						ariaLabel: State.computed(() => formatLocaleTemplate(
							options.labels.value.columnUnit,
							{ index: colIndex, unit: 'px' },
							colIndex,
							'px'
						)),
						checked: isPx,
						disabled: options.disabled,
						attributes: { 'data-br-col-unit': 'px' },
						events: {
							mousedown: _preventFocusLoss,
							click: (ev) => {
								ev.preventDefault()
								setUnit('px')
							},
						},
					}, ['px']),
				]),
				new BrInput({
					type: 'number',
					value: pxText,
					disabled: State.computed(() => options.disabled.value || !isPx.value),
					placeholder: State.computed(() => (isPx.value ? '200' : '1fr')),
					ariaLabel: State.computed(() => formatLocaleTemplate(
						options.labels.value.columnWidthPx,
						{ index: colIndex },
						colIndex
					)),
					attributes: {
						min: 1,
						max: 4000,
						'data-br-col-px': String(idx),
					},
					ref: (el) => { pxWrapperEl = el },
					inputEvents: {
						keydown: (ev) => {
							if (ev.key === 'Enter') {
								ev.preventDefault()
								submit()
							}
						},
					},
				}),
			])

			mountedRows.push(row)
			nodes.push(row.element())
		}

		rowHostEl.replaceChildren(...nodes)
	}

	let prevLen = tracksState.value.length
	const unsubTracks = tracksState.subscribe((next) => {
		if (next.length !== prevLen) {
			prevLen = next.length
			renderRows()
		}
	})

	const unsubCount = countText.subscribe((raw) => {
		if (syncingCount) {
			return
		}

		const parsed = Number.parseInt(raw, 10)
		if (Number.isFinite(parsed) && parsed >= 1) {
			setTrackCount(parsed, false)
		}
	})

	const actionButtons: BrComponent<any>[] = []
	if (options.onCancel) {
		actionButtons.push(new BrButton({
			type: 'button',
			variant: [BrButton.Variant.Outlined],
			events: { click: () => options.onCancel?.() },
		}, [L('cancel')]))
	}

	actionButtons.push(new BrButton({
		type: 'button',
		variant: [BrButton.Variant.Filled],
		disabled: options.disabled,
		attributes: { 'data-br-cmd': options.submitCmd },
		events: { click: submit },
	}, [options.submitLabel]))

	const element = new BrElement('div', {
		attributes: { 'data-br-popover-form': options.formKind },
	}, [
		new BrElement('div', { attributes: { 'data-br-columns-count-row': '' } }, [
			new BrElement('span', {}, [L('columns')]),
			new BrButton({
				type: 'button',
				variant: [BrButton.Variant.Icon, BrButton.Variant.Outlined],
				disabled: State.computed(() => options.disabled.value || tracksState.value.length <= 1),
				attributes: {
					'aria-label': L('decreaseColumns'),
					'data-br-columns-dec': '',
				},
				events: {
					mousedown: _preventFocusLoss,
					click: () => setTrackCount(tracksState.value.length - 1),
				},
			}, [new BrIcon(Remove)]),
			new BrInput({
				type: 'number',
				value: countText,
				disabled: options.disabled,
				ariaLabel: L('columnCount'),
				attributes: {
					min: 1,
					max: 24,
					'data-br-columns-count': '',
				},
				inputEvents: {
					keydown: (ev) => {
						if (ev.key === 'Enter') {
							ev.preventDefault()
							submit()
						}
					},
				},
			}),
			new BrButton({
				type: 'button',
				variant: [BrButton.Variant.Icon, BrButton.Variant.Outlined],
				disabled: State.computed(() => options.disabled.value || tracksState.value.length >= 24),
				attributes: {
					'aria-label': L('increaseColumns'),
					'data-br-columns-inc': '',
				},
				events: {
					mousedown: _preventFocusLoss,
					click: () => setTrackCount(tracksState.value.length + 1),
				},
			}, [new BrIcon(Add)]),
		]),
		new BrElement('div', {
			attributes: { 'data-br-columns-tracks': '' },
			ref: (el) => {
				rowHostEl = el
				renderRows()
			},
		}),
		new BrElement('div', { attributes: { 'data-br-popover-actions': '' } }, actionButtons),
	])

	return {
		element,
		sync: (rawTracks) => {
			const parsed = _parseTrackStringsToEditable(rawTracks)
			prevLen = parsed.length
			tracksState.set(parsed)
			syncingCount = true
			countText.set(String(parsed.length))
			syncingCount = false
			renderRows()
		},
		cleanup: () => {
			unsubTracks()
			unsubCount()
			clearRows()
		},
	}
}

/**
 * Builds top-right floating option trigger buttons and their associated `BrMenu`
 * popovers for active tables, multi-column blocks, links, images, and page breaks.
 */
export function buildContextOverlays(
	host: ToolbarHost,
	scopeId: string
): BuiltContextOverlays {
	const disabled = _isInteractiveDisabled(host)
	const L = <K extends keyof Locale['wysiwygEditor']>(key: K): State<string> =>
		State.computed(() => host.labels.value[key] as string)
	const popovers: BrPopover[] = []
	const triggerEls: Partial<Record<ContextBlockKind, HTMLDivElement>> = {}
	let resizerEl: HTMLDivElement | undefined
	const resizeReadout = new State<string | null>(null)

	const imgAlt = new State('')
	const imgWidth = new State('')
	const imgAlign = new State<BrWysiwygImageAlign>('left')
	const imgPosition = new State<BrWysiwygImagePosition>('inline')
	const syncImgInputs = host.selectedImage.subscribe((img) => {
		imgAlt.set(img?.getAttribute('alt') ?? '')
		imgWidth.set(img?.style?.width ?? '')
		const rawAlign = img?.getAttribute('data-br-align')
		imgAlign.set(
			rawAlign === 'center' || rawAlign === 'right' ? rawAlign : 'left'
		)
		const rawPos = img?.getAttribute('data-br-position')
		imgPosition.set(
			rawPos === 'front' || rawPos === 'behind' ? rawPos : 'inline'
		)
	})

	const makeOptionHandle = (
		kind: ContextBlockKind,
		label: OptionalStateData<string>,
		visible: State<boolean>,
		menu: BrMenu,
		extraChildren: BrComponent<any>[] = []
	): BrElement<'div'> => {
		let btnEl: HTMLButtonElement | undefined
		popovers.push(menu)

		return new BrElement('div', {
			attributes: {
				'data-br-block-options': kind,
				hidden: State.computed(() => disabled.value || !visible.value),
			},
			ref: (el) => { triggerEls[kind] = el },
		}, [
			_withTooltip(label, new BrButton({
				type: 'button',
				variant: [BrButton.Variant.Icon],
				disabled,
				attributes: {
					'aria-label': label,
					'aria-haspopup': 'menu',
					'data-br-options-trigger': kind,
				},
				ref: (el) => { btnEl = el },
				events: {
					mousedown: _preventFocusLoss,
					click: () => {
						host.saveSelection()
						menu.toggle({ anchor: btnEl })
					},
				},
			}, [new BrIcon(MoreVert)])),
			menu,
			...extraChildren,
		])
	}

	let element!: BrElement<'div'>

	withoutDefaults(() => {
		// Table options menu
		const tableMenu = new BrMenu({
			ariaLabel: L('tableOptions'),
			position: BrPopover.Position.CenterBottomToRight,
			gap: 4,
		}, [
			new BrMenuItemHeader({}, [L('table')]),
			new BrMenuItem({
				leading: new BrIcon(AddRowAbove),
				attributes: { 'data-br-cmd': 'tableAddRowAbove' },
				onSelect: () => host.exec('tableAddRowAbove'),
			}, [L('addRowAbove')]),
			new BrMenuItem({
				leading: new BrIcon(AddRowBelow),
				attributes: { 'data-br-cmd': 'tableAddRowBelow' },
				onSelect: () => host.exec('tableAddRowBelow'),
			}, [L('addRowBelow')]),
			new BrMenuItem({
				leading: new BrIcon(AddColumnLeft),
				attributes: { 'data-br-cmd': 'tableAddColumnLeft' },
				onSelect: () => host.exec('tableAddColumnLeft'),
			}, [L('addColumnLeft')]),
			new BrMenuItem({
				leading: new BrIcon(AddColumnRight),
				attributes: { 'data-br-cmd': 'tableAddColumnRight' },
				onSelect: () => host.exec('tableAddColumnRight'),
			}, [L('addColumnRight')]),
			new BrMenuItemDivider(),
			new BrMenuItemCheckBox({
				checked: State.computed(() => host.formatState.value.tableHeader),
				attributes: { 'data-br-cmd': 'tableToggleHeader' },
				onChange: () => host.exec('tableToggleHeader'),
			}, [L('headerRow')]),
			new BrMenuItemDivider(),
			new BrMenuItem({
				attributes: { 'data-br-cmd': 'tableDeleteRow' },
				onSelect: () => host.exec('tableDeleteRow'),
			}, [L('deleteRow')]),
			new BrMenuItem({
				attributes: { 'data-br-cmd': 'tableDeleteColumn' },
				onSelect: () => host.exec('tableDeleteColumn'),
			}, [L('deleteColumn')]),
			new BrMenuItem({
				leading: new BrIcon(Delete),
				destructive: true,
				attributes: { 'data-br-cmd': 'tableDelete' },
				onSelect: () => host.exec('tableDelete'),
			}, [L('deleteTable')]),
		])

		// Columns edit popover + options menu
		const columnsEditForm = _createColumnsConfigForm({
			formKind: 'columns-edit',
			submitLabel: L('apply'),
			submitCmd: 'columnsApply',
			labels: host.labels,
			disabled,
			onCancel: () => columnsEditPopover.close(),
			onSubmit: (tracks) => {
				host.exec('columnsSetTracks', { tracks })
				columnsEditPopover.close()
			},
		})
		const columnsEditPopover = new BrPopover({
			role: BrPopover.Role.Dialog,
			ariaLabel: L('editColumns'),
			position: BrPopover.Position.CenterBottomToRight,
			gap: 6,
			className: 'br:wysiwyg-popover br:wysiwyg-columns-popover',
		}, [columnsEditForm.element])
		popovers.push(columnsEditPopover)

		const columnsMenu = new BrMenu({
			ariaLabel: L('columnOptions'),
			position: BrPopover.Position.CenterBottomToRight,
			gap: 4,
		}, [
			new BrMenuItemHeader({}, [L('columns')]),
			new BrMenuItem({
				leading: new BrIcon(Edit),
				attributes: { 'data-br-cmd': 'columnsConfigure' },
				onSelect: () => {
					columnsEditForm.sync(host.formatState.value.columnTracks)
					columnsEditPopover.open({ anchor: triggerEls.columns })
				},
			}, [L('editColumnsMenu')]),
			new BrMenuItem({
				leading: new BrIcon(Add),
				attributes: { 'data-br-cmd': 'columnsAdd' },
				onSelect: () => host.exec('columnsAdd'),
			}, [L('addColumn')]),
			new BrMenuItem({
				leading: new BrIcon(Remove),
				attributes: { 'data-br-cmd': 'columnsRemove' },
				onSelect: () => host.exec('columnsRemove'),
			}, [L('removeColumn')]),
			new BrMenuItemDivider(),
			new BrMenuItem({
				leading: new BrIcon(Delete),
				destructive: true,
				attributes: { 'data-br-cmd': 'columnsUnwrap' },
				onSelect: () => host.exec('columnsUnwrap'),
			}, [L('unwrapColumns')]),
		])

		// Image alt-text popover + options menu
		const imgAltPopover = new BrPopover({
			role: BrPopover.Role.Dialog,
			ariaLabel: L('editImageAltText'),
			position: BrPopover.Position.CenterBottomToRight,
			gap: 6,
			className: 'br:wysiwyg-popover',
		}, [
			new BrElement('div', { attributes: { 'data-br-popover-form': 'image-alt' } }, [
				new BrInput({
					placeholder: L('describeImagePlaceholder'),
					value: imgAlt,
					ariaLabel: L('selectedImageAltText'),
					inputEvents: {
						keydown: (ev) => {
							if (ev.key === 'Enter') {
								ev.preventDefault()
								host.onUpdateImage({ alt: imgAlt.value })
								imgAltPopover.close()
							}
						},
					},
				}),
				new BrElement('div', { attributes: { 'data-br-popover-actions': '' } }, [
					new BrButton({
						type: 'button',
						variant: [BrButton.Variant.Filled],
						events: {
							click: () => {
								host.onUpdateImage({ alt: imgAlt.value })
								imgAltPopover.close()
							},
						},
					}, [L('apply')]),
				]),
			]),
		])
		popovers.push(imgAltPopover)

		const imageMenu = new BrMenu({
			ariaLabel: L('imageOptions'),
			position: BrPopover.Position.CenterBottomToRight,
			gap: 4,
		}, [
			new BrMenuItemHeader({}, [L('image')]),
			new BrSubMenu({ label: L('position') }, [
				...([
					{ key: 'positionInline', value: 'inline' },
					{ key: 'positionFront', value: 'front' },
					{ key: 'positionBehind', value: 'behind' },
				] as const).map(opt => new BrMenuItemRadio({
					name: `${scopeId}-img-pos`,
					value: opt.value,
					checked: State.computed(() => imgPosition.value === opt.value),
					attributes: { 'data-br-cmd': `img-pos-${opt.value}` },
					onChange: (checked) => {
						if (checked) {
							imgPosition.set(opt.value)
							host.onUpdateImage({ position: opt.value })
						}
					},
				}, [L(opt.key)])),
			]),
			new BrSubMenu({ label: L('width') }, [
				...(['25%', '50%', '75%', '100%'] as const).map(w => new BrMenuItemRadio({
					name: `${scopeId}-img-width`,
					value: w,
					checked: State.computed(() => imgWidth.value === w),
					attributes: { 'data-br-cmd': `img-width-${w}` },
					onChange: (checked) => {
						if (checked) {
							imgWidth.set(w)
							host.onUpdateImage({ width: w })
						}
					},
				}, [w])),
			]),
			new BrSubMenu({ label: L('alignment') }, [
				...(['left', 'center', 'right'] as const).map((a: BrWysiwygImageAlign) => new BrMenuItemRadio({
					name: `${scopeId}-img-align`,
					value: a,
					checked: State.computed(() => imgAlign.value === a),
					attributes: { 'data-br-cmd': `img-align-${a}` },
					onChange: (checked) => {
						if (checked) {
							imgAlign.set(a)
							host.onUpdateImage({ align: a })
						}
					},
				}, [L(a)])),
			]),
			new BrMenuItem({
				leading: new BrIcon(Edit),
				attributes: { 'data-br-cmd': 'imgAlt' },
				onSelect: () => {
					imgAltPopover.open({ anchor: triggerEls.image })
				},
			}, [L('editAltText')]),
			new BrMenuItemDivider(),
			new BrMenuItem({
				leading: new BrIcon(Delete),
				destructive: true,
				attributes: { 'data-br-cmd': 'imgDelete' },
				onSelect: () => host.onDeleteImage(),
			}, [L('deleteImage')]),
		])

		// Link options menu
		const linkHeader = State.computed(() => {
			const href = host.formatState.value.linkHref
			if (!href) {
				return host.labels.value.link
			}

			return href.length > 34 ? `${href.slice(0, 33)}…` : href
		})
		const linkMenu = new BrMenu({
			ariaLabel: L('linkOptions'),
			position: BrPopover.Position.CenterBottomToRight,
			gap: 4,
		}, [
			new BrMenuItemHeader({}, [linkHeader]),
			new BrMenuItem({
				leading: new BrIcon(OpenInNew),
				attributes: { 'data-br-cmd': 'linkOpen' },
				onSelect: () => {
					const href = host.formatState.value.linkHref
					if (href && typeof window !== 'undefined' && typeof window.open === 'function') {
						window.open(href, '_blank', 'noopener,noreferrer')
					}
				},
			}, [L('openInNewTab')]),
			new BrMenuItem({
				leading: new BrIcon(Edit),
				attributes: { 'data-br-cmd': 'linkEdit' },
				onSelect: () => host.openLinkDialog(triggerEls.link),
			}, [L('editLink')]),
			new BrMenuItemDivider(),
			new BrMenuItem({
				leading: new BrIcon(LinkOff),
				destructive: true,
				attributes: { 'data-br-cmd': 'unlink' },
				onSelect: () => host.exec('unlink'),
			}, [L('removeLink')]),
		])

		// Page break options menu
		const pageBreakMenu = new BrMenu({
			ariaLabel: L('pageBreakOptions'),
			position: BrPopover.Position.CenterBottomToRight,
			gap: 4,
		}, [
			new BrMenuItemHeader({}, [L('pageBreak')]),
			new BrMenuItem({
				leading: new BrIcon(Delete),
				destructive: true,
				attributes: { 'data-br-cmd': 'pageBreakDelete' },
				onSelect: () => host.onDeletePageBreak(),
			}, [L('deletePageBreak')]),
		])

		const makeResizeHandle = (corner: ImageResizeCorner, label: OptionalStateData<string>) => {
			return new BrElement('button', {
				attributes: {
					type: 'button',
					'aria-label': label,
					'data-br-resize-handle': corner,
				},
				events: {
					mousedown: _preventFocusLoss,
					pointerdown: (ev) => host.onResizeImage(corner, ev),
					keydown: (ev) => {
						if (disabled.value) {
							return
						}

						const step = ev.shiftKey ? 24 : 8
						if (ev.key === 'ArrowRight') {
							ev.preventDefault()
							host.onNudgeImageWidth(corner === 'nw' || corner === 'sw' ? -step : step)
						}
						else if (ev.key === 'ArrowLeft') {
							ev.preventDefault()
							host.onNudgeImageWidth(corner === 'nw' || corner === 'sw' ? step : -step)
						}
					},
				},
			})
		}

		const imageResizerBox = new BrElement('div', {
			attributes: {
				'data-br-image-resizer': '',
				hidden: State.computed(() => disabled.value || host.selectedImage.value === null),
			},
			ref: (el) => { resizerEl = el },
		}, [
			makeResizeHandle('nw', L('resizeImageTopLeft')),
			makeResizeHandle('ne', L('resizeImageTopRight')),
			makeResizeHandle('sw', L('resizeImageBottomLeft')),
			makeResizeHandle('se', L('resizeImageBottomRight')),
			new BrElement('span', {
				attributes: {
					'data-br-resize-badge': '',
					'aria-hidden': 'true',
					hidden: State.computed(() => resizeReadout.value === null),
				},
			}, [State.computed(() => resizeReadout.value ?? '')]),
		])

		element = new BrElement('div', {
			attributes: { 'data-br-context-layer': '' },
			onRemove: () => {
				syncImgInputs()
				columnsEditForm.cleanup()
				for (const pop of popovers) {
					pop.close()
				}
			},
		}, [
			imageResizerBox,
			makeOptionHandle(
				'table',
				L('tableOptions'),
				State.computed(() => host.formatState.value.inTable),
				tableMenu
			),
			makeOptionHandle(
				'columns',
				L('columnOptions'),
				State.computed(() => host.formatState.value.inColumns),
				columnsMenu,
				[columnsEditPopover]
			),
			makeOptionHandle(
				'image',
				L('imageOptions'),
				State.computed(() => host.selectedImage.value !== null),
				imageMenu,
				[imgAltPopover]
			),
			makeOptionHandle(
				'link',
				L('linkOptions'),
				State.computed(() => host.formatState.value.link),
				linkMenu
			),
			makeOptionHandle(
				'pageBreak',
				L('pageBreakOptions'),
				State.computed(() => host.selectedPageBreak.value !== null),
				pageBreakMenu
			),
		])
	})

	return {
		element,
		triggers: {
			table    : () => triggerEls.table,
			columns  : () => triggerEls.columns,
			image    : () => triggerEls.image,
			link     : () => triggerEls.link,
			pageBreak: () => triggerEls.pageBreak,
		},
		imageResizer: () => resizerEl,
		setResizeReadout: (label) => resizeReadout.set(label),
		closePopups: () => {
			for (const pop of popovers) {
				pop.close()
			}
		},
	}
}
