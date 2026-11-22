import type { OptionalStateData, StateData } from '../utils/state'
import type { ComponentArgs } from '../components/component'
import type { DemoExampleDoc, DemoOptionDoc } from './types'
import { Check, FileCopy } from '../enums/icons.enum'
import { State } from '../utils/state'
import { manageChildren, renderChildren } from '../components/_utils'
import { BrButton } from '../components/button'
import { BrComponent } from '../components/component'
import { BrHeading } from '../components/heading'
import { BrIcon } from '../components/icon'
import { BrParagraph } from '../components/paragraph'
import { BrText } from '../components/text'

/** Options accepted by the `el()` DOM wrapper helper. */
export type DemoElementOptions<K extends keyof HTMLElementTagNameMap> =
	ComponentArgs<HTMLElementTagNameMap[K]> & {
		className?: string
		attrs    ?: Record<string, OptionalStateData<string | undefined>>
	}

/**
 * Wraps any HTML tag in a reopen-safe `BrComponent` supporting reactive child lists,
 * CSS class names, and reactive attributes.
 */
export function el<K extends keyof HTMLElementTagNameMap>(
	tag: K,
	children?: OptionalStateData<StateData<BrComponent<any>>[]>,
	options?: DemoElementOptions<K>
): BrComponent<HTMLElementTagNameMap[K]> {
	const refChildren: BrComponent<any>[] = []
	const subscribers: (() => void)[] = []
	const childSubscribers = new Map<State<BrComponent<any>>, () => void>()
	let currentRef: HTMLElementTagNameMap[K] | undefined

	const updateStructure = () => {
		if (!currentRef) {
			return
		}

		renderChildren(currentRef, refChildren)
	}

	const applyAttrs = () => {
		if (!currentRef || !options?.attrs) {
			return
		}

		for (const [name, attr] of Object.entries(options.attrs)) {
			const val = attr instanceof State ? attr.value : attr
			if (val === undefined) {
				currentRef.removeAttribute(name)
			}
			else {
				currentRef.setAttribute(name, val)
			}
		}
	}

	const comp = new BrComponent(() => document.createElement(tag), options)
	comp.onCreate((ref) => {
		currentRef = ref
		if (options?.className) {
			for (const cls of options.className.split(/\s+/)) {
				if (cls) {
					ref.classList.add(cls)
				}
			}
		}

		if (options?.attrs) {
			for (const attr of Object.values(options.attrs)) {
				if (attr instanceof State) {
					subscribers.push(attr.subscribe(() => applyAttrs()))
				}
			}
		}

		if (children !== undefined) {
			manageChildren(
				children,
				refChildren,
				subscribers,
				childSubscribers,
				updateStructure
			)
		}

		applyAttrs()
		updateStructure()
	})

	comp.onRemove(() => {
		currentRef = undefined
		subscribers.forEach(fn => fn())
		subscribers.length = 0
		refChildren.forEach(c => c.remove())
		refChildren.length = 0
		for (const fn of childSubscribers.values()) {
			fn()
		}
		childSubscribers.clear()
	})

	return comp
}

/** Creates an inline `<code>` badge component. */
export function codeTag(text: StateData<string>): BrComponent<HTMLElement> {
	return el('code', [new BrText(text)])
}

/** Creates a labeled `<fieldset>` group for interactive playground controls. */
export function controlField(
	label: string,
	controls: BrComponent<any>[]
): BrComponent<HTMLFieldSetElement> {
	return el('fieldset', [
		el('legend', [new BrText(label)]),
		el('div', controls, { attrs: { 'data-demo': 'field-items' } }),
	], {
		attrs: { 'data-demo': 'field' },
	})
}

/** Renders an interactive playground card with preview stage, status bar, and controls. */
export function playground(opts: {
	preview  : StateData<BrComponent<any>>[]
	controls?: BrComponent<any>[]
	status  ?: BrComponent<any>[]
}): BrComponent<HTMLElement> {
	const items: BrComponent<any>[] = [
		el('div', opts.preview, { attrs: { 'data-demo': 'stage' } }),
	]

	if (opts.status && opts.status.length > 0) {
		items.push(el('div', opts.status, { attrs: { 'data-demo': 'status' } }))
	}

	if (opts.controls && opts.controls.length > 0) {
		items.push(el('div', opts.controls, { attrs: { 'data-demo': 'controls' } }))
	}

	return el('section', items, {
		attrs: { 'data-demo': 'playground' },
	})
}

/** Renders a titled content section with optional lead description. */
export function sectionBlock(
	title: string,
	children: BrComponent<any>[],
	description?: string
): BrComponent<HTMLElement> {
	const items: BrComponent<any>[] = [
		new BrHeading([new BrText(title)], { level: BrHeading.Level.H3 }),
	]

	if (description) {
		items.push(new BrParagraph([new BrText(description)]))
	}

	items.push(...children)
	return el('section', items, {
		attrs: { 'data-demo': 'section' },
	})
}

/** Renders a responsive options reference table for a component demo page. */
export function optionsSection(options: DemoOptionDoc[]): BrComponent<HTMLElement> {
	const rows = options.map(opt => (
		el('tr', [
			el('td', [codeTag(opt.name)]),
			el('td', [codeTag(opt.type)]),
			el('td', [
				opt.defaultValue !== undefined
					? codeTag(opt.defaultValue)
					: new BrText('—'),
			]),
			el('td', [new BrText(opt.description)]),
		])
	))

	const table = el('table', [
		el('thead', [
			el('tr', [
				el('th', [new BrText('Option')], { attrs: { scope: 'col' } }),
				el('th', [new BrText('Type')], { attrs: { scope: 'col' } }),
				el('th', [new BrText('Default')], { attrs: { scope: 'col' } }),
				el('th', [new BrText('Description')], { attrs: { scope: 'col' } }),
			]),
		]),
		el('tbody', rows),
	], {
		attrs: { 'data-demo': 'options-table' },
	})

	return sectionBlock('Options', [
		el('div', [table], { attrs: { 'data-demo': 'table-wrap' } }),
	])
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

/** Renders a formatted `<pre><code>` snippet block with a Copy to clipboard button. */
export function codeBlock(
	code: string,
	options?: { title?: string, language?: string }
): BrComponent<HTMLDivElement> {
	const source = _dedent(code)
	const label = options?.title ?? options?.language ?? 'TypeScript'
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

	const copyBtn = new BrButton([
		new BrIcon(State.merge<string>(() => copied.value ? Check : FileCopy)),
		new BrText(State.merge<string>(() => copied.value ? 'Copied' : 'Copy')),
	], {
		variant: State.merge<_ButtonVariant[]>(() => (
			copied.value
				? [BrButton.Variant.Tonal, BrButton.Variant.Colored]
				: [BrButton.Variant.Outlined]
		)),
		size: BrButton.Size.Small,
		events: {
			click: handleCopy,
		},
	})

	return el('div', [
		el('div', [
			el('span', [new BrText(label)], {
				attrs: { 'data-demo': 'code-label' },
			}),
			copyBtn,
		], {
			attrs: { 'data-demo': 'code-header' },
		}),
		el('pre', [
			el('code', [new BrText(source)]),
		]),
	], {
		attrs: { 'data-demo': 'code-block' },
		onRemove: () => {
			if (resetTimer !== undefined) {
				clearTimeout(resetTimer)
				resetTimer = undefined
			}
			copied.set(false)
		},
	})
}

/** Renders the Implementation Example section for one or more code snippets. */
export function exampleSection(
	example: string | DemoExampleDoc | DemoExampleDoc[],
	heading = 'Implementation Example'
): BrComponent<HTMLElement> {
	const items: DemoExampleDoc[] = typeof example === 'string'
		? [{ code: example }]
		: Array.isArray(example)
			? example
			: [example]

	const children: BrComponent<any>[] = []
	for (const item of items) {
		if (item.description) {
			children.push(new BrParagraph([new BrText(item.description)]))
		}
		children.push(codeBlock(item.code, { title: item.title }))
	}

	return sectionBlock(heading, children)
}
