import type { OptionalStateData, StateData } from '../utils/state'
import type { Router } from '../router'
import type { BrComponent } from '../components/component/component'
import type {
	BrElementAttributesOption,
	BrElementOptions,
} from '../components/element/element'
import type {
	DemoAccessibilityDoc,
	DemoApiSummary,
	DemoCallout,
	DemoConstantGroup,
	DemoExampleDoc,
	DemoGuideSection,
	DemoMethodDoc,
	DemoOptionDoc,
	DemoPage,
} from './types'
import {
	Check,
	ContentCopy,
	InfoFilled,
	StarShine,
	WarningFilled,
} from '../enums/icons.enum'
import { State } from '../utils/state'
import { BrButton } from '../components/button/button'
import { BrElement } from '../components/element/element'
import { BrHeading } from '../components/heading/heading'
import { BrIcon } from '../components/icon/icon'
import { BrLink } from '../components/link/link'
import { BrLinkButton } from '../components/link-button/link-button'
import type { ComponentChildren, OptionalComponentChildren } from '../components/_utils'

/** Options accepted by the `el()` DOM wrapper helper. */
export type DemoElementOptions<K extends keyof HTMLElementTagNameMap> =
	BrElementOptions<K> & {
		attrs?: BrElementAttributesOption
	}

/**
 * Wraps any HTML tag in a reopen-safe `BrElement` supporting reactive child lists,
 * CSS class names, and reactive attributes.
 */
export function el<K extends keyof HTMLElementTagNameMap>(
	tag: K,
	options?: DemoElementOptions<K>,
	children?: OptionalComponentChildren,
): BrComponent<HTMLElementTagNameMap[K]> {
	const { attrs, attributes, ...rest } = options ?? {}
	return new BrElement(
		tag,
		options ? { ...rest, attributes: attributes ?? attrs } : undefined,
		children
	) as unknown as BrComponent<HTMLElementTagNameMap[K]>
}

/** Creates an inline `<code>` badge component. */
export function codeTag(text: StateData<string>): BrComponent<HTMLElement> {
	return el('code', {}, [text])
}

/** Creates a labeled `<fieldset>` group for interactive playground controls. */
export function controlField(
	label: string,
	controls: BrComponent<any>[]
): BrComponent<HTMLFieldSetElement> {
	return el('fieldset', {attrs: { 'data-demo': 'field' }}, [
		el('legend', {}, [label]),
		el('div', { attrs: { 'data-demo': 'field-items' } }, controls),
	])
}

/** Renders an interactive playground card with preview stage, status bar, and controls. */
export function playground(opts: {
	preview  : StateData<BrComponent<any>>[]
	controls?: BrComponent<any>[]
	status  ?: BrComponent<any>[]
}): BrComponent<HTMLElement> {
	const items: BrComponent<any>[] = [
		el('div', {attrs: { 'data-demo': 'stage' }}, opts.preview),
	]

	if (opts.status && opts.status.length > 0) {
		items.push(el('div', { attrs: { 'data-demo': 'status' } }, opts.status))
	}

	if (opts.controls && opts.controls.length > 0) {
		items.push(el('div', { attrs: { 'data-demo': 'controls' } }, opts.controls))
	}

	return el('section', {
		attrs: { 'data-demo': 'playground' },
	}, items)
}

/** Converts section headings into clean anchor IDs. */
export function slugify(text: string): string {
	return text
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, '-')
		.replace(/^-+|-+$/g, '')
}

/** Creates an inline `<kbd>` keyboard key cap component. */
export function kbd(key: string): BrComponent<HTMLElement> {
	return el('kbd', {}, [key])
}

/** Renders a titled content section with optional lead description and anchor `id`. */
export function sectionBlock(
	title: string,
	children: BrComponent<any>[],
	description?: string,
	id?: string
): BrComponent<HTMLElement> {
	const items: BrComponent<any>[] = [
		new BrHeading({ level: BrHeading.Level.H3 }, [title]),
	]

	if (description) {
		items.push(new BrElement('p', {}, [description]))
	}

	items.push(...children)
	const attrs: Record<string, OptionalStateData<string | undefined>> = {
		'data-demo': 'section',
		...(id ? { id } : {}),
	}
	return el('section', { attrs }, items)
}

/** Options accepted by `optionsSection()` for customizing heading, anchor, and inheritance. */
export type OptionsSectionConfig = {
	title      ?: string
	id         ?: string
	inherits   ?: string
	description?: string
	router     ?: Router
}

/** Renders a responsive options reference table for a component or API page. */
export function optionsSection(
	options: DemoOptionDoc[],
	config?: OptionsSectionConfig
): BrComponent<HTMLElement> {
	const rows = options.map(opt => (
		el('tr', {}, [
			el('td', {}, [codeTag(opt.name)]),
			el('td', {}, [codeTag(opt.type)]),
			el('td', {}, [
				opt.defaultValue !== undefined
					? codeTag(opt.defaultValue)
					: '—',
			]),
			el('td', {}, [opt.description]),
		])
	))

	const table = el('table', {
		attrs: { 'data-demo': 'options-table' },
	}, [
		el('thead', {}, [
			el('tr', {}, [
				el('th', { attrs: { scope: 'col' } }, ['Option']),
				el('th', { attrs: { scope: 'col' } }, ['Type']),
				el('th', { attrs: { scope: 'col' } }, ['Default']),
				el('th', { attrs: { scope: 'col' } }, ['Description']),
			]),
		]),
		el('tbody', {}, rows),
	])

	const body: BrComponent<any>[] = []
	if (config?.inherits) {
		body.push(
			new BrElement('p', {}, [
				'Extends ',
				codeTag(config.inherits),
				' — see ',
				new BrLink({
					router: config.router,
					href: '/component',
				}, ['Component Base']),
				' for base lifecycle, reactive styles, effects, and DOM events.',
			])
		)
	}

	body.push(el('div', { attrs: { 'data-demo': 'table-wrap' } }, [table]))

	const title = config?.title ?? 'Options'
	return sectionBlock(title, body, config?.description, config?.id ?? slugify(title))
}

type _ButtonVariant = (typeof BrButton.Variant)[keyof typeof BrButton.Variant]

function _dedent(raw: string): string {
	const lines = raw.replace(/\r\n/g, '\n').split('\n')
	while (lines.length > 0 && lines[0]!.trim() === '') {
		lines.shift()
	}
	while (lines.length > 0 && lines[lines.length - 1]!.trim() === '') {
		lines.pop()
	}

	let minIndent: number | undefined
	for (const line of lines) {
		if (line.trim() === '') {
			continue
		}

		const indentMatch = line.match(/^[ \t]*/)
		const indentLen = indentMatch ? indentMatch[0].length : 0
		if (minIndent === undefined || indentLen < minIndent) {
			minIndent = indentLen
		}
	}

	const stripLen = minIndent ?? 0
	return lines
		.map(line => line.trim() === '' ? '' : line.slice(stripLen))
		.join('\n')
}

function _createCopyButton(source: string): {
	button : BrButton
	cleanup: () => void
} {
	const copied = new State(false)
	let resetTimer: ReturnType<typeof setTimeout> | undefined

	const markCopied = () => {
		copied.set(true)
		if (resetTimer !== undefined) {
			clearTimeout(resetTimer)
		}
		resetTimer = setTimeout(() => {
			resetTimer = undefined
			copied.set(false)
		}, 1800)
	}

	const handleCopy = () => {
		const clipboard = typeof navigator !== 'undefined'
			? navigator.clipboard
			: undefined
		if (!clipboard?.writeText) {
			return
		}

		try {
			const result = clipboard.writeText(source) as unknown
			const maybePromise = result as Promise<unknown> | null | undefined
			if (maybePromise && typeof maybePromise.then === 'function') {
				maybePromise.then(
					() => markCopied(),
					() => undefined
				)
			}
			else {
				markCopied()
			}
		}
		catch {
			// Ignore clipboard permission errors in restricted contexts.
		}
	}

	const button = new BrButton({
		variant: State.computed<_ButtonVariant[]>(() => (
			copied.value
				? [BrButton.Variant.Tonal, BrButton.Variant.Colored]
				: [BrButton.Variant.Outlined]
		)),
		events: {
			click: handleCopy,
		},
	}, [
		new BrIcon(State.computed<string>(() => copied.value ? Check : ContentCopy)),
		State.computed<string>(() => copied.value ? 'Copied' : 'Copy'),
	])

	const cleanup = () => {
		if (resetTimer !== undefined) {
			clearTimeout(resetTimer)
			resetTimer = undefined
		}
		copied.set(false)
	}

	return { button, cleanup }
}

/** Renders a formatted `<pre><code>` snippet block with a Copy to clipboard button. */
export function codeBlock(
	code: string,
	options?: { title?: string, language?: string }
): BrComponent<HTMLDivElement> {
	const source = _dedent(code)
	const label = options?.title ?? options?.language ?? 'TypeScript'
	const { button, cleanup } = _createCopyButton(source)

	return el('div', {
		attrs: { 'data-demo': 'code-block' },
		onRemove: cleanup,
	}, [
		el('div', {
			attrs: { 'data-demo': 'code-header' },
		}, [
			el('span', {
				attrs: { 'data-demo': 'code-label' },
			}, [label]),
			button,
		]),
		el('pre', {}, [
			el('code', {}, [source]),
		]),
	])
}

/** Renders the Implementation Example section for one or more code snippets. */
export function exampleSection(
	example: string | DemoExampleDoc | DemoExampleDoc[],
	heading = 'Implementation Example',
	id = 'examples'
): BrComponent<HTMLElement> {
	const items: DemoExampleDoc[] = typeof example === 'string'
		? [{ code: example }]
		: Array.isArray(example)
			? example
			: [example]

	const children: BrComponent<any>[] = []
	for (const item of items) {
		if (item.description) {
			children.push(new BrElement('p', {}, [item.description]))
		}
		children.push(codeBlock(item.code, { title: item.title }))
	}

	return sectionBlock(heading, children, undefined, id)
}

const CALLOUT_ICONS: Record<DemoCallout['variant'], string> = {
	info: InfoFilled,
	tip: StarShine,
	warning: WarningFilled,
}

/** Renders a documentation callout (`info`, `tip`, or `warning`) with icon and title. */
export function calloutBox(callout: DemoCallout): BrComponent<HTMLElement> {
	return el('aside', {
		attrs: {
			'data-demo': 'callout',
			'data-variant': callout.variant,
		},
	}, [
		el('div', {
			attrs: { 'data-demo': 'callout-head' },
		}, [
			new BrIcon(CALLOUT_ICONS[callout.variant]),
			el('strong', {}, [callout.title]),
		]),
		new BrElement('p', {}, [callout.text]),
	])
}

function _formatImportFilename(importFrom: string): string {
	const segment = importFrom.split('/').pop() ?? importFrom
	if (/\.[a-z0-9]+$/i.test(segment)) {
		return segment
	}

	return `${segment}.ts`
}

/**
 * Renders an API summary card with a file header, copyable runtime import,
 * exported type chips, wrapped signatures, and a 2-column DOM anatomy grid.
 */
export function apiSummaryCard(
	api: DemoApiSummary,
	router?: Router,
	id = 'api-summary'
): BrComponent<HTMLElement> {
	const runtimeExports: string[] = []
	const typeExports: string[] = []
	for (const exp of api.exports) {
		if (exp.startsWith('type ')) {
			typeExports.push(exp.slice(5).trim())
		}
		else {
			runtimeExports.push(exp)
		}
	}

	const importLine = runtimeExports.length > 0
		? `import { ${runtimeExports.join(', ')} } from '${api.importFrom}'`
		: typeExports.length > 0
			? `import type { ${typeExports.join(', ')} } from '${api.importFrom}'`
			: `import '${api.importFrom}'`
	const { button, cleanup } = _createCopyButton(importLine)

	const cardItems: BrComponent<any>[] = [
		el('div', {
			attrs: { 'data-demo': 'api-header' },
		}, [
			el('span', {
				attrs: { 'data-demo': 'code-label' },
			}, [_formatImportFilename(api.importFrom)]),
			button,
		]),
		el('pre', {
			attrs: { 'data-demo': 'api-import' },
		}, [
			el('code', {}, [importLine]),
		]),
	]

	const metaPairs: [string, BrComponent<any>][] = []
	if (typeExports.length > 0) {
		metaPairs.push([
			'Types',
			el('div', {
				attrs: { 'data-demo': 'api-chips' },
			}, typeExports.map(t => codeTag(t))),
		])
	}
	if (api.signatures.length > 0) {
		metaPairs.push([
			'Signatures',
			el('div', {
				attrs: { 'data-demo': 'api-signatures' },
			}, api.signatures.map(sig => el('pre', {}, [el('code', {}, [sig])]))),
		])
	}
	if (api.extends) {
		const extValue = api.extendsPageId
			? new BrLink({
				router,
				href: `/${api.extendsPageId}`,
			}, [api.extends])
			: codeTag(api.extends)
		metaPairs.push(['Extends', extValue])
	}
	if (api.domElement) {
		metaPairs.push(['DOM Node', codeTag(api.domElement)])
	}
	if (api.rootClass && api.stylesheet) {
		metaPairs.push([
			'Class / CSS',
			el('div', {
				attrs: { 'data-demo': 'api-inline-pair' },
			}, [
				codeTag(api.rootClass),
				el('span', { attrs: { 'aria-hidden': 'true' } }, ['·']),
				codeTag(api.stylesheet),
			]),
		])
	}
	else if (api.rootClass) {
		metaPairs.push(['Root Class', codeTag(api.rootClass)])
	}
	else if (api.stylesheet) {
		metaPairs.push(['Stylesheet', codeTag(api.stylesheet)])
	}

	if (metaPairs.length > 0) {
		const metaRows = metaPairs.map(([label, val]) => (
			el('div', {
				attrs: { 'data-demo': 'api-meta-item' },
			}, [
				el('dt', {}, [label]),
				el('dd', {}, [val]),
			])
		))
		cardItems.push(
			el('dl', {
				attrs: { 'data-demo': 'api-meta' },
			}, metaRows)
		)
	}

	return el('section', {
		attrs: {
			id,
			'data-demo': 'section',
		},
	}, [
		el('div', {
			attrs: { 'data-demo': 'api-card' },
			onRemove: cleanup,
		}, cardItems),
	])
}

function _buildDocTable(headers: string[], rows: string[][]): BrComponent<HTMLDivElement> {
	const table = el('table', {
		attrs: { 'data-demo': 'doc-table' },
	}, [
		el('thead', {}, [
			el('tr', {}, headers.map(h => (
				el('th', { attrs: { scope: 'col' } }, [h])
			))),
		]),
		el('tbody', {}, rows.map(row => (
			el('tr', {}, row.map((cell, idx) => (
				el('td', {}, [idx === 0 ? codeTag(cell) : cell])
			)))
		))),
	])

	return el('div', { attrs: { 'data-demo': 'table-wrap' } }, [table])
}

/** Renders a structured guide section containing prose, bullets, callouts, tables, and code. */
export function guideSection(guide: DemoGuideSection): BrComponent<HTMLElement> {
	const children: BrComponent<any>[] = []

	if (guide.paragraphs) {
		for (const p of guide.paragraphs) {
			children.push(new BrElement('p', {}, [p]))
		}
	}

	if (guide.bullets && guide.bullets.length > 0) {
		const listItems = guide.bullets.map(item => (
			item.term
				? el('li', {}, [codeTag(item.term), ` — ${item.text}`])
				: el('li', {}, [item.text])
		))
		children.push(el('ul', { attrs: { 'data-demo': 'doc-list' } }, listItems))
	}

	if (guide.callouts) {
		for (const c of guide.callouts) {
			children.push(calloutBox(c))
		}
	}

	if (guide.table) {
		children.push(_buildDocTable(guide.table.headers, guide.table.rows))
	}

	if (guide.code) {
		const snippets = Array.isArray(guide.code) ? guide.code : [guide.code]
		for (const snippet of snippets) {
			if (snippet.description) {
				children.push(new BrElement('p', {}, [snippet.description]))
			}
			children.push(codeBlock(snippet.code, { title: snippet.title }))
		}
	}

	return sectionBlock(
		guide.title,
		children,
		undefined,
		guide.id ?? slugify(guide.title)
	)
}

/** Renders a Methods & Getters reference table section. */
export function methodsSection(
	methods: DemoMethodDoc[],
	id = 'methods'
): BrComponent<HTMLElement> {
	const rows = methods.map(m => {
		const memberChildren: BrComponent<any>[] = []
		if (m.isStatic) {
			memberChildren.push(
				el('span', {
					attrs: { 'data-demo': 'static-badge' },
				}, ['static'])
			)
		}
		memberChildren.push(codeTag(m.signature))

		return el('tr', {}, [
			el('td', {}, [
				el('div', { attrs: { 'data-demo': 'method-sig' } }, memberChildren),
			]),
			el('td', {}, [m.returns ? codeTag(m.returns) : '—']),
			el('td', {}, [m.description]),
		])
	})

	const table = el('table', {
		attrs: { 'data-demo': 'methods-table' },
	}, [
		el('thead', {}, [
			el('tr', {}, [
				el('th', { attrs: { scope: 'col' } }, ['Member']),
				el('th', { attrs: { scope: 'col' } }, ['Returns']),
				el('th', { attrs: { scope: 'col' } }, ['Description']),
			]),
		]),
		el('tbody', {}, rows),
	])

	return sectionBlock('Methods & Getters', [
		el('div', { attrs: { 'data-demo': 'table-wrap' } }, [table]),
	], undefined, id)
}

/** Renders static constant and CSS design-token reference cards. */
export function constantsSection(
	groups: DemoConstantGroup[],
	id = 'constants'
): BrComponent<HTMLElement> {
	const cards = groups.map(group => {
		const cardBody: BrComponent<any>[] = [
			new BrHeading({ level: BrHeading.Level.H5 }, [group.name]),
		]
		if (group.description) {
			cardBody.push(new BrElement('p', {}, [group.description]))
		}

		const hasNotes = group.entries.some(e => e.note !== undefined)
		const headerCells = [
			el('th', { attrs: { scope: 'col' } }, ['Key']),
			el('th', { attrs: { scope: 'col' } }, ['Value']),
		]
		if (hasNotes) {
			headerCells.push(el('th', { attrs: { scope: 'col' } }, ['Note']))
		}

		const rows = group.entries.map(entry => {
			const cells = [
				el('td', {}, [codeTag(entry.key)]),
				el('td', {}, [codeTag(entry.value)]),
			]
			if (hasNotes) {
				cells.push(el('td', {}, [entry.note ?? '—']))
			}
			return el('tr', {}, cells)
		})

		const table = el('table', {
			attrs: { 'data-demo': 'doc-table' },
		}, [
			el('thead', {}, [el('tr', {}, headerCells)]),
			el('tbody', {}, rows),
		])

		cardBody.push(el('div', { attrs: { 'data-demo': 'table-wrap' } }, [table]))
		return el('div', { attrs: { 'data-demo': 'constant-card' } }, cardBody)
	})

	return sectionBlock('Static Constants & Tokens', [
		el('div', { attrs: { 'data-demo': 'constants-grid' } }, cards),
	], undefined, id)
}

/** Renders Accessibility & Keyboard reference tables. */
export function accessibilitySection(
	a11y: DemoAccessibilityDoc,
	id = 'accessibility'
): BrComponent<HTMLElement> {
	const children: BrComponent<any>[] = []

	if (a11y.aria && a11y.aria.length > 0) {
		const rows = a11y.aria.map(item => (
			el('tr', {}, [
				el('td', {}, [codeTag(item.attr)]),
				el('td', {}, [item.description]),
			])
		))
		const table = el('table', {
			attrs: { 'data-demo': 'doc-table' },
		}, [
			el('thead', {}, [
				el('tr', {}, [
					el('th', { attrs: { scope: 'col' } }, ['Attribute / Role']),
					el('th', { attrs: { scope: 'col' } }, ['Behavior']),
				]),
			]),
			el('tbody', {}, rows),
		])
		children.push(el('div', { attrs: { 'data-demo': 'table-wrap' } }, [table]))
	}

	if (a11y.keyboard && a11y.keyboard.length > 0) {
		const hasContext = a11y.keyboard.some(k => k.context !== undefined)
		const headers = [
			el('th', { attrs: { scope: 'col' } }, ['Key(s)']),
		]
		if (hasContext) {
			headers.push(el('th', { attrs: { scope: 'col' } }, ['Context']))
		}
		headers.push(el('th', { attrs: { scope: 'col' } }, ['Action']))

		const rows = a11y.keyboard.map(item => {
			const keyEls: ComponentChildren = []
			item.keys.forEach((k, idx) => {
				if (idx > 0) {
					keyEls.push(' + ')
				}
				keyEls.push(kbd(k))
			})

			const cells = [
				el('td', {}, [el('span', { attrs: { 'data-demo': 'kbd-combo' } }, keyEls)]),
			]
			if (hasContext) {
				cells.push(el('td', {}, [item.context ? codeTag(item.context) : '—']))
			}
			cells.push(el('td', {}, [item.description]))
			return el('tr', {}, cells)
		})

		const table = el('table', {
			attrs: { 'data-demo': 'kbd-table' },
		}, [
			el('thead', {}, [el('tr', {}, headers)]),
			el('tbody', {}, rows),
		])
		children.push(el('div', { attrs: { 'data-demo': 'table-wrap' } }, [table]))
	}

	return sectionBlock('Accessibility & Keyboard', children, a11y.summary, id)
}

/** Renders cross-links to related documentation pages via `BrLinkButton`. */
export function relatedSection(
	relatedIds: string[],
	pages: DemoPage[],
	router?: Router,
	id = 'related'
): BrComponent<HTMLElement> {
	const links = relatedIds
		.map(targetId => pages.find(p => p.id === targetId))
		.filter((p): p is DemoPage => p !== undefined)
		.map(page => (
			new BrLinkButton({
				router,
				href: page.id === 'overview' ? '/' : `/${page.id}`,
				variant: [BrLinkButton.Variant.Outlined],
				size: BrLinkButton.Size.Small,
			}, [
				new BrIcon(page.icon),
				page.title,
			])
		))

	return sectionBlock('Related Documentation', [
		el('div', { attrs: { 'data-demo': 'related-list' } }, links),
	], undefined, id)
}
