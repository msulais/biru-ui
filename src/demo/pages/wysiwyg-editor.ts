import type { DemoPage } from '../types'
import type {
	BrWysiwygEditorToolbar,
	BrWysiwygEditorVariant,
} from '../../components/wysiwyg-editor/wysiwyg-editor'
import { EditDocument } from '../../enums/icons.enum'
import { State } from '../../utils/state'
import { BrButton } from '../../components/button/button'
import { BrElement } from '../../components/element/element'
import { BrRadioButton } from '../../components/radio-button/radio-button'
import { BrSwitch } from '../../components/switch/switch'
import { BrWysiwygEditor } from '../../components/wysiwyg-editor/wysiwyg-editor'
import { controlField, el, playground, sectionBlock } from '../helpers'

const VARIANT_OPTIONS: { label: string, value: BrWysiwygEditorVariant }[] = [
	{ label: 'Outlined', value: BrWysiwygEditor.Variant.Outlined },
	{ label: 'Tonal', value: BrWysiwygEditor.Variant.Tonal },
	{ label: 'Transparent', value: BrWysiwygEditor.Variant.Transparent },
]

const TOOLBAR_OPTIONS: { label: string, value: BrWysiwygEditorToolbar }[] = [
	{ label: 'Top', value: BrWysiwygEditor.Toolbar.Top },
	{ label: 'Floating', value: BrWysiwygEditor.Toolbar.Floating },
	{ label: 'Both', value: BrWysiwygEditor.Toolbar.Both },
	{ label: 'None', value: BrWysiwygEditor.Toolbar.None },
]

const SAMPLE_HTML = [
	'<h2>Quarterly Product Brief</h2>',
	'<p>Edit rich text directly with <strong>bold</strong>, <em>italic</em>, ',
	'<code>inline code</code>, and <a href="https://example.com" target="_blank" ',
	'rel="noopener noreferrer">clickable links</a>. Select text to try the floating toolbar.</p>',
	'<div data-br-columns="2" style="display: grid; grid-template-columns: 1fr 1fr">',
	'<div data-br-column><p><strong>Left Column</strong></p><p>Columns use inline CSS Grid and print cleanly side by side.</p></div>',
	'<div data-br-column><p><strong>Right Column</strong></p><p>Click inside a column block to configure any number of columns with 1fr or px widths.</p></div>',
	'</div>',
	'<table><thead><tr><th>Metric</th><th>Q3</th><th>Q4</th></tr></thead>',
	'<tbody><tr><td>Active Users</td><td>12,400</td><td>18,950</td></tr>',
	'<tr><td>Retention</td><td>88%</td><td>92%</td></tr></tbody></table>',
	'<hr data-br-page-break="true">',
	'<h3>Appendix</h3>',
	'<p>Content after the page break starts on a new page when printed or exported to PDF.</p>',
].join('')

/** Demo page definition for `BrWysiwygEditor`. */
export const wysiwygEditorPage: DemoPage = {
	id: 'wysiwyg-editor',
	category: 'Form Controls',
	title: 'WYSIWYG Editor',
	subtitle: 'BrWysiwygEditor',
	icon: EditDocument,
	keywords: [
		'wysiwyg',
		'rich text',
		'editor',
		'html',
		'table',
		'columns',
		'page break',
		'print',
		'pdf',
		'link',
		'image',
		'contenteditable',
	],
	description: 'Zero-dependency rich-text WYSIWYG HTML editor built on native contenteditable '
		+ 'with sanitized semantic HTML output, top and/or floating toolbars, links, images, '
		+ 'tables, multi-column blocks, printable page breaks, and undo/redo history.',
	api: {
		importFrom: './components/wysiwyg-editor/wysiwyg-editor',
		exports: [
			'BrWysiwygEditor',
			'DEFAULT_TOOLBAR_ITEMS',
			'DEFAULT_FLOATING_ITEMS',
			'sanitizeHtml',
			'type BrWysiwygEditorOptions',
			'type BrWysiwygEditorDefaultOptions',
			'type BrWysiwygEditorParts',
			'type BrWysiwygEditorVariant',
			'type BrWysiwygEditorToolbar',
			'type BrWysiwygToolbarItem',
			'type BrWysiwygCommand',
			'type BrWysiwygBlockType',
			'type BrWysiwygAlign',
			'type BrWysiwygColumnsPayload',
			'type BrWysiwygColumnTrack',
			'type BrWysiwygColumnUnit',
			'type BrWysiwygImageAlign',
			'type BrWysiwygLinkPayload',
			'type BrWysiwygImagePayload',
			'type BrWysiwygTablePayload',
			'type EditorFormatState',
		],
		signatures: ['new BrWysiwygEditor(options?: BrWysiwygEditorOptions)'],
		extends: "BrElement<'div'>",
		extendsPageId: 'element',
		domElement: '<div class="br:wysiwyg-editor"> > [toolbar] + [context-bar] + <div class="br:wysiwyg-content" contenteditable> + [floating-toolbar]',
		rootClass: 'br:wysiwyg-editor',
		stylesheet: 'src/components/wysiwyg-editor/wysiwyg-editor.scss',
	},
	example: [
		"import { State, BrWysiwygEditor } from 'biru-ui'",
		'',
		"const html = new State('<p>Hello <strong>Biru UI</strong>!</p>')",
		'',
		'const editor = new BrWysiwygEditor({',
		'\tvalue: html,',
		'\ttoolbar: BrWysiwygEditor.Toolbar.Both,',
		"\tplaceholder: 'Start writing your document...',",
		'\tonChange: (nextHtml) => console.log(nextHtml),',
		'})',
		'',
		'document.body.append(editor.element())',
	].join('\n'),
	guides: [
		{
			title: 'Sanitized Semantic HTML & Print / PDF Output',
			paragraphs: [
				'`BrWysiwygEditor` stores and emits a canonical, allowlist-sanitized HTML subset '
					+ '(`<p>`, `<h1>`–`<h3>`, `<blockquote>`, `<pre><code>`, `<ul>`, `<ol>`, `<a>`, '
					+ '`<img>`, `<table>`, `<div data-br-columns>`, and `<hr data-br-page-break="true">`), '
					+ 'flattening inline formatting (bold, italic, underline, strike, inline code, '
					+ 'font family, font size, color, highlight) into single-level `<span style="...">` '
					+ 'runs with adjacent-run merging. On Chromium browsers, the Font Family picker also '
					+ 'supports loading installed system fonts via `window.queryLocalFonts()`.',
				'Built-in `@media print` rules hide editor toolbars and chrome, render multi-column '
					+ 'blocks cleanly without dashed outlines, preserve background colors with '
					+ '`print-color-adjust: exact` (highlights, code blocks, blockquotes, and table '
					+ 'headers), and turn `[data-br-page-break]` dividers into real CSS '
					+ '`break-after: page` splits when printing or saving to PDF.',
			],
		},
		{
			title: 'Links, Images, Tables & Columns',
			paragraphs: [
				'Press `Ctrl/Cmd+K` or click the Link tool to insert or edit links. Pasting an `http(s)://` '
					+ 'URL over highlighted text automatically turns the selection into a link; clicking inside '
					+ 'a link reveals a top-right options button to open, edit, or unlink it, and `Ctrl/Cmd+Click` opens it directly.',
				'Click inside a table, multi-column block, image, or page break to reveal its top-right '
					+ 'options button, which opens a contextual `BrMenu` for rows/columns, arbitrary inline '
					+ 'CSS Grid column counts & per-column `1fr` / `px` track widths, block-relative image '
					+ 'positioning (`In front of text` / `Behind text` with direct drag & arrow-key nudging '
					+ 'for signatures/stamps), or deletion. Selected images also show 4 corner resize handles '
					+ 'for proportional drag resizing. '
					+ 'Inside tables, `Tab` / `Shift+Tab` navigates cells and appends a new row at the end.',
			],
		},
	],
	options: [
		{
			name: 'value',
			type: 'OptionalStateData<string>',
			defaultValue: "''",
			description: 'Sanitized HTML value; accepts a writable State<string> for two-way reactive binding.',
		},
		{
			name: 'toolbar',
			type: 'OptionalStateData<BrWysiwygEditorToolbar>',
			defaultValue: "'top'",
			description: "Toolbar mode: 'top', 'floating' (selection bubble), 'both', or 'none' (headless).",
		},
		{
			name: 'toolbarScroll',
			type: 'OptionalStateData<boolean>',
			defaultValue: 'false',
			description: 'When true, keeps the top toolbar on a single horizontal row inside a BrScrollArea with automatic overflow arrows, edge fades, and horizontal wheel scrolling.',
		},
		{
			name: 'toolbarItems',
			type: 'readonly BrWysiwygToolbarItem[]',
			defaultValue: 'DEFAULT_TOOLBAR_ITEMS',
			description: 'Custom ordered list of controls rendered in the top toolbar.',
		},
		{
			name: 'floatingItems',
			type: 'readonly BrWysiwygToolbarItem[]',
			defaultValue: 'DEFAULT_FLOATING_ITEMS',
			description: 'Custom ordered list of controls rendered in the floating selection toolbar.',
		},
		{
			name: 'variant',
			type: 'OptionalStateData<BrWysiwygEditorVariant>',
			defaultValue: "'outlined'",
			description: "Visual container variant: 'outlined', 'tonal', or 'transparent'.",
		},
		{
			name: 'placeholder',
			type: 'OptionalStateData<string>',
			description: 'Placeholder text shown when the editable surface is empty.',
		},
		{
			name: 'ruler',
			type: 'OptionalStateData<boolean>',
			defaultValue: "true (when toolbar !== 'none')",
			description: 'Shows the MS Word-style top ruler with First-line indent (text-indent), Hanging/continuation-line indent, Left indent, and Right margin handles for the selected block(s).',
		},
		{
			name: 'paper',
			type: 'OptionalStateData<boolean>',
			defaultValue: 'false',
			description: 'Renders the editable document surface as a white paper sheet (#fff / #0f172a) regardless of BrConfig dark/light theme.',
		},
		{
			name: 'minHeight / maxHeight',
			type: 'OptionalStateData<string>',
			defaultValue: "'14rem' / none",
			description: 'CSS length bounds applied to the scrollable editable content surface.',
		},
		{
			name: 'onImageUpload',
			type: '(file: File) => string | Promise<string>',
			description: 'Optional upload hook for pasted, dropped, or file-picked images (defaults to data URL fallback).',
		},
		{
			name: 'onChange',
			type: '(html: string) => unknown',
			description: 'Invoked with sanitized HTML whenever user edits or commands change the document.',
		},
		{
			name: 'labels',
			type: "Partial<Locale['wysiwygEditor']>",
			description: 'Optional per-instance overrides for localized toolbar, dialog, menu, ruler, and page-break labels (defaults to active BrConfig locale).',
		},
		{
			name: 'disabled / readOnly',
			type: 'OptionalStateData<boolean>',
			defaultValue: 'false',
			description: 'Disables interaction or switches the editor into non-editable read-only viewing mode.',
		},
		{
			name: 'parts',
			type: 'BrWysiwygEditorParts',
			description: 'Optional overrides for internal toolbar, floatingToolbar, contextBar, and content elements.',
		},
	],
	methods: [
		{ name: 'getHtml(style?) / setHtml(html)', signature: 'getHtml(style = true): string', description: 'Returns sanitized HTML with a self-contained hash-prefixed <style> block by default (pass false for body HTML only), or replaces the editor HTML.' },
		{ name: 'getText()', signature: 'getText(): string', description: 'Returns plain text content from the editor surface.' },
		{ name: 'exec(command, arg?)', signature: 'exec(command: BrWysiwygCommand, arg?: unknown): boolean', description: 'Runs any formatting, link, image, table, column, page-break, history, or print command.' },
		{ name: 'insertTable(rows?, cols?, header?)', signature: 'insertTable(rows = 3, cols = 3, header = true): boolean', description: 'Inserts a semantic HTML table at the caret.' },
		{ name: 'insertColumns(count?)', signature: 'insertColumns(count = 2): boolean', description: 'Inserts a 2, 3, or 4-column responsive CSS Grid block.' },
		{ name: 'insertPageBreak()', signature: 'insertPageBreak(): boolean', description: 'Inserts a printable page-break divider.' },
		{ name: 'undo() / redo()', signature: 'undo(): boolean', description: 'Steps backward or forward through the snapshot history stack.' },
		{ name: 'openHtmlDialog()', signature: 'openHtmlDialog(): void', description: 'Opens the modal HTML source viewer/editor dialog.' },
		{ name: 'print()', signature: 'print(): void', description: 'Marks this editor as the print target and invokes window.print().' },
	],
	constants: [
		{
			name: 'BrWysiwygEditor.Toolbar',
			entries: [
				{ key: 'Top', value: "'top'", note: 'Docked top formatting toolbar' },
				{ key: 'Floating', value: "'floating'", note: 'Selection bubble toolbar' },
				{ key: 'Both', value: "'both'", note: 'Top toolbar + floating selection bubble' },
				{ key: 'None', value: "'none'", note: 'Headless surface for custom toolbars' },
			],
		},
		{
			name: 'BrWysiwygEditor.Variant',
			entries: [
				{ key: 'Outlined', value: "'outlined'" },
				{ key: 'Tonal', value: "'tonal'" },
				{ key: 'Transparent', value: "'transparent'" },
			],
		},
		{
			name: 'BrWysiwygEditor.Classes',
			entries: [
				{ key: 'Editor', value: "'br:wysiwyg-editor'" },
				{ key: 'Content', value: "'br:wysiwyg-content'" },
			],
		},
	],
	accessibility: {
		aria: [
			{ attr: 'role="textbox"', description: 'Applied to the contenteditable surface alongside aria-multiline="true".' },
			{ attr: 'role="toolbar"', description: 'Applied to the top, floating, and contextual formatting bars.' },
			{ attr: 'aria-disabled / aria-readonly', description: 'Reflected on both the editor host and content surface.' },
		],
		keyboard: [
			{ keys: ['Ctrl/Cmd', 'B / I / U'], description: 'Toggle bold, italic, or underline formatting' },
			{ keys: ['Ctrl/Cmd', 'Shift', 'X'], description: 'Toggle strikethrough formatting' },
			{ keys: ['Ctrl/Cmd', 'E'], description: 'Toggle inline code formatting' },
			{ keys: ['Ctrl/Cmd', 'K'], description: 'Open insert/edit link popover' },
			{ keys: ['Ctrl/Cmd', 'Z / Y'], description: 'Undo / redo editing history' },
			{ keys: ['Tab / Shift+Tab'], description: 'Navigate table cells (appends row on last cell) or indent/outdent list items' },
		],
	},
	related: ['multi-line-input', 'toolbar', 'tooltip', 'popover', 'color-picker', 'menu'],
	render() {
		const html = new State(SAMPLE_HTML)
		const variant = new State<BrWysiwygEditorVariant>(BrWysiwygEditor.Variant.Outlined)
		const toolbar = new State<BrWysiwygEditorToolbar>(BrWysiwygEditor.Toolbar.Both)
		const toolbarScroll = new State(false)
		const paper = new State(false)
		const showRuler = new State(true)
		const disabled = new State(false)
		const readOnly = new State(false)
		const showRawHtml = new State(false)

		const editor = new BrWysiwygEditor({
			value: html,
			variant,
			toolbar,
			toolbarScroll,
			paper,
			ruler: showRuler,
			disabled,
			readOnly,
			placeholder: 'Start writing your rich-text document...',
			minHeight: '16rem',
			style: { width: '100%' },
		})

		const variantRadios = VARIANT_OPTIONS.map(opt => new BrRadioButton({
			name: 'demo-wysiwyg-variant',
			value: opt.value,
			checked: State.computed(() => variant.value === opt.value),
			events: { change: () => variant.set(opt.value) },
		}, [opt.label]))

		const toolbarRadios = TOOLBAR_OPTIONS.map(opt => new BrRadioButton({
			name: 'demo-wysiwyg-toolbar',
			value: opt.value,
			checked: State.computed(() => toolbar.value === opt.value),
			events: { change: () => toolbar.set(opt.value) },
		}, [opt.label]))

		return el('div', { attrs: { 'data-demo': 'stack' } }, [
			playground({
				preview: [editor],
				status: [
					new BrElement('p', {}, [
						State.computed(() => (
							`toolbar=${toolbar.value} • variant=${variant.value} • `
							+ `ruler=${showRuler.value} • `
							+ `htmlLength=${html.value.length}`
						)),
					]),
				],
				controls: [
					controlField('Toolbar Mode', toolbarRadios),
					controlField('Variant', variantRadios),
					controlField('Quick Insertions', [
						new BrButton({
							size: BrButton.Size.Small,
							variant: [BrButton.Variant.Outlined],
							events: { click: () => editor.insertTable(3, 3, true) },
						}, ['Insert Table']),
						new BrButton({
							size: BrButton.Size.Small,
							variant: [BrButton.Variant.Outlined],
							events: { click: () => editor.insertColumns(2) },
						}, ['Insert 2 Columns']),
						new BrButton({
							size: BrButton.Size.Small,
							variant: [BrButton.Variant.Outlined],
							events: { click: () => editor.insertPageBreak() },
						}, ['Insert Page Break']),
						new BrButton({
							size: BrButton.Size.Small,
							variant: [BrButton.Variant.Outlined],
							events: { click: () => editor.setHtml(SAMPLE_HTML) },
						}, ['Reset Sample']),
					]),
					controlField('Flags', [
						new BrSwitch({
							name: 'demo-wysiwyg-toolbar-scroll',
							checked: toolbarScroll,
						}, ['Horizontal scroll toolbar']),
						new BrSwitch({
							name: 'demo-wysiwyg-paper',
							checked: paper,
						}, ['Paper mode']),
						new BrSwitch({
							name: 'demo-wysiwyg-ruler',
							checked: showRuler,
						}, ['Show ruler']),
						new BrSwitch({
							name: 'demo-wysiwyg-disabled',
							checked: disabled,
						}, ['Disabled']),
						new BrSwitch({
							name: 'demo-wysiwyg-readonly',
							checked: readOnly,
						}, ['Read-only']),
						new BrSwitch({
							name: 'demo-wysiwyg-raw-html',
							checked: showRawHtml,
						}, ['Show HTML output']),
					]),
				],
			}),
			sectionBlock('Sanitized HTML Output', [
				new BrElement('pre', {
					attributes: {
						hidden: State.computed(() => !showRawHtml.value),
					},
					style: {
						'overflow-x': 'auto',
						'white-space': 'pre-wrap',
						'word-break': 'break-word',
						padding: '0.75rem',
						'border-radius': '0.5rem',
						'background-color': 'rgba(var(--br-config-color-on-surface), 0.05)',
					},
				}, [
					new BrElement('code', {}, [html]),
				]),
				new BrElement('p', {
					attributes: {
						hidden: State.computed(() => showRawHtml.value),
					},
				}, ['Toggle "Show HTML output" above to inspect the live sanitized HTML string.']),
			]),
		])
	},
}
