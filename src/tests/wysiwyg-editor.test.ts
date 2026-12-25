import { beforeEach, describe, expect, it, vi } from "vitest"
import { MockElement } from "./_mock-dom"
import { State } from "../utils/state"
import type { BrWysiwygEditorToolbar } from "../components/wysiwyg-editor/wysiwyg-editor"
import {
	BrWysiwygEditor,
	sanitizeHtml,
} from "../components/wysiwyg-editor/wysiwyg-editor"
import {
	isLikelyUrl,
	normalizeLinkHref,
	parseGridTemplateColumns,
	plainTextToHtml,
	sanitizeColumnTrack,
	sanitizeFontFamily,
	sanitizeFontSize,
	sanitizeImageOffset,
	sanitizeImageUrl,
	sanitizeMargin,
	sanitizeTextIndent,
	sanitizeUrl,
} from "../components/wysiwyg-editor/_sanitizer"
import { EditorHistory } from "../components/wysiwyg-editor/_history"

function findFirst(
	root: MockElement,
	predicate: (el: MockElement) => boolean
): MockElement | undefined {
	if (predicate(root)) {
		return root
	}

	for (const child of root.children) {
		if (child instanceof MockElement) {
			const hit = findFirst(child, predicate)
			if (hit) {
				return hit
			}
		}
	}

	return undefined
}

describe("BrWysiwygEditor sanitizer", () => {
	it("strips dangerous tags, event handlers, and unsafe URL schemes", () => {
		const dirty = [
			'<p onclick="alert(1)">Hello <b>World</b></p>',
			'<script>alert("xss")</script>',
			'<style>body { color: red }</style>',
			'<a href="javascript:alert(1)">Bad Link</a>',
			'<a href="https://example.com" target="_blank">Good Link</a>',
			'<img src="data:image/svg+xml;base64,PHN2Zz4=" alt="svg">',
			'<img src="https://example.com/pic.png" alt="photo" data-br-align="center" style="width: 50%; position: fixed">',
		].join("")

		const clean = sanitizeHtml(dirty)
		expect(clean).not.toContain("<script")
		expect(clean).not.toContain("<style")
		expect(clean).not.toContain("onclick")
		expect(clean).not.toContain("javascript:")
		expect(clean).not.toContain("svg+xml")
		expect(clean).not.toContain("position: fixed")

		expect(clean).toContain('<p>Hello <span class="b7e4-bold">World</span></p>')
		expect(clean).toContain("Bad Link")
		expect(clean).toContain('<a href="https://example.com" target="_blank" rel="noopener noreferrer">Good Link</a>')
		expect(clean).toContain('<img src="https://example.com/pic.png" alt="photo" data-br-align="center" style="width: 50%">')
	})

	it("flattens nested multi-style inline tags into canonical flat <span> runs with hash classes and merges adjacent equals", () => {
		const nested = [
			'<strong><span style="color:red">AB<em>C</em></span><em>DEF</em> GHI</strong>',
			'<span style="color:blue">JKL</span>',
		].join("")

		const flat = sanitizeHtml(nested)
		expect(flat).toBe([
			'<span class="b7e4-bold" style="color: red">AB</span>',
			'<span class="b7e4-bold b7e4-italic" style="color: red">C</span>',
			'<span class="b7e4-bold b7e4-italic">DEF</span>',
			'<span class="b7e4-bold"> GHI</span>',
			'<span style="color: blue">JKL</span>',
		].join(""))

		// Combines underline + strike cleanly via hash classes and merges adjacent identical spans
		const combined = sanitizeHtml('<u><s>Hello</s></u><span style="text-decoration: underline line-through"> World</span>')
		expect(combined).toBe('<span class="b7e4-strike b7e4-underline">Hello World</span>')

		// Preserves inline code on flat span alongside bold without nesting
		const inlineCode = sanitizeHtml('<strong><code>const x</code></strong>')
		expect(inlineCode).toBe('<span class="b7e4-bold b7e4-code">const x</span>')

		// Round-trips legacy data-br-code and b7e4-doc wrapper cleanly
		expect(sanitizeHtml('<style>.x{}</style><div class="b7e4-doc"><p><span class="b7e4-bold b7e4-code">ok</span></p></div>'))
			.toBe('<p><span class="b7e4-bold b7e4-code">ok</span></p>')

		// Preserves font-family and font-size on flat spans and rejects unsafe values
		expect(sanitizeFontSize('24px')).toBe('24px')
		expect(sanitizeFontSize('22')).toBe('22px')
		expect(sanitizeFontSize('1.5rem')).toBe('1.5rem')
		expect(sanitizeFontSize('500px')).toBeNull()
		expect(sanitizeFontSize('url(x)')).toBeNull()

		expect(sanitizeFontFamily('Fira Code, monospace')).toBe("'Fira Code', monospace")
		expect(sanitizeFontFamily('Arial; color: red')).toBeNull()

		const styledFont = sanitizeHtml(
			'<strong><span style="font-family: Fira Code, monospace; font-size: 20px">Title</span></strong>'
		)
		expect(styledFont).toBe(
			'<span class="b7e4-bold" style="font-family: \'Fira Code\', monospace; font-size: 20px">Title</span>'
		)
	})

	it("preserves tables, multi-column blocks, page breaks, and safe colors", () => {
		const html = [
			'<div data-br-columns="3"><div data-br-column><p>A</p></div><div data-br-column><p>B</p></div></div>',
			'<div data-br-columns style="display: grid; grid-template-columns: 180px 1fr 240px 1fr 1fr"><div data-br-column><p>1</p></div></div>',
			'<table><thead><tr><th>H1</th></tr></thead><tbody><tr><td>D1</td></tr></tbody></table>',
			'<hr data-br-page-break="true">',
			'<p><span style="color: #01427f; background-color: #fef08a">Highlight</span></p>',
		].join("")

		const clean = sanitizeHtml(html)
		expect(clean).toContain('data-br-columns="3" style="display: grid; grid-template-columns: 1fr 1fr 1fr"')
		expect(clean).toContain('data-br-columns="5" style="display: grid; grid-template-columns: 180px 1fr 240px 1fr 1fr"')
		expect(clean).toContain("data-br-column")
		expect(clean).toContain("<table><thead><tr><th>H1</th></tr></thead><tbody><tr><td>D1</td></tr></tbody></table>")
		expect(clean).toContain('<hr data-br-page-break="true">')
		expect(clean).toContain('style="color: #01427f; background-color: #fef08a"')

		expect(sanitizeColumnTrack('200px')).toBe('200px')
		expect(sanitizeColumnTrack('1fr')).toBe('1fr')
		expect(sanitizeColumnTrack('minmax(0, 1fr)')).toBe('1fr')
		expect(sanitizeColumnTrack('url(x)')).toBeNull()
		expect(parseGridTemplateColumns('repeat(5, 1fr)')).toEqual(['1fr', '1fr', '1fr', '1fr', '1fr'])
		expect(parseGridTemplateColumns('200px 1fr 120px')).toEqual(['200px', '1fr', '120px'])
	})

	it("normalizes link URLs, validates image URLs, and converts plain text to HTML", () => {
		expect(sanitizeUrl("https://biru-ui.dev")).toBe("https://biru-ui.dev")
		expect(sanitizeUrl("mailto:hi@example.com")).toBe("mailto:hi@example.com")
		expect(sanitizeUrl("javascript:void(0)")).toBeNull()

		expect(normalizeLinkHref("example.com/docs")).toBe("https://example.com/docs")
		expect(normalizeLinkHref("user@example.com")).toBe("mailto:user@example.com")
		expect(normalizeLinkHref("javascript:alert(1)")).toBeNull()

		expect(sanitizeImageUrl("https://example.com/a.png")).toBe("https://example.com/a.png")
		expect(sanitizeImageUrl("data:image/png;base64,iVBORw0KGgo=")).toBe("data:image/png;base64,iVBORw0KGgo=")
		expect(sanitizeImageUrl("data:image/svg+xml;base64,PHN2Zz4=")).toBeNull()

		expect(sanitizeImageOffset("24px")).toBe("24px")
		expect(sanitizeImageOffset("-16px")).toBe("-16px")
		expect(sanitizeImageOffset("2000px")).toBeNull()

		const sigHtml = sanitizeHtml(
			'<p>Sincerely,<img src="https://example.com/sig.png" alt="Signature" data-br-position="front" style="width: 160px; left: 12px; top: -18px"></p>'
		)
		expect(sigHtml).toBe(
			'<p>Sincerely,<img src="https://example.com/sig.png" alt="Signature" data-br-position="front" style="width: 160px; left: 12px; top: -18px"></p>'
		)

		expect(isLikelyUrl("https://example.com/path")).toBe(true)
		expect(isLikelyUrl("not a url")).toBe(false)

		expect(plainTextToHtml("Line 1\nLine 2\n\nPara 2")).toBe("<p>Line 1<br>Line 2</p><p>Para 2</p>")
	})
})

describe("EditorHistory", () => {
	it("supports push, undo, redo, and truncating redo stack on new branch", () => {
		const history = new EditorHistory(50, 0)
		history.reset("<p>v0</p>")
		expect(history.canUndo).toBe(false)
		expect(history.canRedo).toBe(false)

		history.push("<p>v1</p>", undefined, { immediate: true })
		history.push("<p>v2</p>", undefined, { immediate: true })
		expect(history.canUndo).toBe(true)
		expect(history.canRedo).toBe(false)

		expect(history.undo()?.html).toBe("<p>v1</p>")
		expect(history.canRedo).toBe(true)
		expect(history.undo()?.html).toBe("<p>v0</p>")
		expect(history.canUndo).toBe(false)

		expect(history.redo()?.html).toBe("<p>v1</p>")
		history.push("<p>v1-branch</p>", undefined, { immediate: true })
		expect(history.canRedo).toBe(false)
		expect(history.current()?.html).toBe("<p>v1-branch</p>")
	})
})

describe("BrWysiwygEditor component", () => {
	beforeEach(() => {
		document.body.replaceChildren()
	})

	it("mounts with sanitized initial value, syncs reactive State, and supports toolbar modes", () => {
		const html = new State('<p>Hello <b>World</b></p><script>bad()</script>')
		const toolbarMode = new State<BrWysiwygEditorToolbar>(BrWysiwygEditor.Toolbar.Top)
		const toolbarScroll = new State(false)
		const paper = new State(false)
		const onChange = vi.fn()

		const editor = new BrWysiwygEditor({
			value: html,
			toolbar: toolbarMode,
			toolbarScroll,
			paper,
			placeholder: "Type here...",
			onChange,
		})

		const root = editor.element() as unknown as MockElement
		document.body.append(root as unknown as Node)

		expect(root.classList.contains("br:wysiwyg-editor")).toBe(true)
		expect(root.getAttribute("br:variant")).toBe("outlined")
		expect(root.getAttribute("br:toolbar")).toBe("top")
		expect(root.getAttribute("br:toolbar-scroll")).toBeNull()
		expect(root.getAttribute("br:paper")).toBeNull()

		paper.set(true)
		expect(root.getAttribute("br:paper")).toBe("true")
		paper.set(false)
		expect(root.getAttribute("br:paper")).toBeNull()

		const content = editor.content as unknown as MockElement
		expect(content).toBeDefined()
		expect(content.getAttribute("role")).toBe("textbox")
		expect(content.getAttribute("contenteditable")).toBe("true")
		expect(content.getAttribute("data-placeholder")).toBe("Type here...")
		expect(editor.getHtml(false)).toBe('<p>Hello <span class="b7e4-bold">World</span></p>')

		const styledHtml = editor.getHtml()
		expect(styledHtml.startsWith("<style>")).toBe(true)
		expect(styledHtml).toContain(".b7e4-doc .b7e4-bold{font-weight:700}")
		expect(styledHtml).toContain('.b7e4-doc .b7e4-code,')
		expect(styledHtml).toContain('<div class="b7e4-doc"><p>Hello <span class="b7e4-bold">World</span></p></div>')

		// Feeding getHtml(true) back into setHtml() round-trips cleanly
		editor.setHtml(styledHtml)
		expect(editor.getHtml(false)).toBe('<p>Hello <span class="b7e4-bold">World</span></p>')

		const topBar = findFirst(root, el => el.getAttribute("data-br-toolbar") !== null)!
		expect(topBar.classList.contains("br:scroll-area")).toBe(true)
		expect(topBar.getAttribute("br:controls")).toBe("never")
		expect(topBar.getAttribute("data-br-toolbar-scroll")).toBeNull()
		expect(topBar.getAttribute("hidden")).toBeNull()
		expect(findFirst(topBar, el => el.getAttribute("title") !== null)).toBeUndefined()

		// Toggle horizontal scroll toolbar on -> enables BrScrollArea controls & fade
		toolbarScroll.set(true)
		expect(root.getAttribute("br:toolbar-scroll")).toBe("true")
		expect(topBar.getAttribute("data-br-toolbar-scroll")).toBe("true")
		expect(topBar.getAttribute("br:controls")).toBe("auto")
		expect(topBar.getAttribute("br:fade")).toBe("true")

		toolbarScroll.set(false)
		expect(root.getAttribute("br:toolbar-scroll")).toBeNull()
		expect(topBar.getAttribute("br:controls")).toBe("never")

		// Switch toolbar to floating -> top toolbar hides
		toolbarMode.set(BrWysiwygEditor.Toolbar.Floating)
		expect(root.getAttribute("br:toolbar")).toBe("floating")
		expect(topBar.getAttribute("hidden")).toBe("")

		// Switch toolbar to both -> top toolbar visible again
		toolbarMode.set(BrWysiwygEditor.Toolbar.Both)
		expect(topBar.getAttribute("hidden")).toBeNull()

		// Switch toolbar to none -> top toolbar and context bar host hidden
		toolbarMode.set(BrWysiwygEditor.Toolbar.None)
		const contextHost = findFirst(root, el => el.getAttribute("data-br-context-host") !== null)!
		expect(topBar.getAttribute("hidden")).toBe("")
		expect(contextHost.getAttribute("hidden")).toBe("")

		// External reactive State update sanitizes and updates surface
		html.set("<h1>Title</h1><p>Updated</p>")
		expect(editor.getHtml(false)).toBe("<h1>Title</h1><p>Updated</p>")
		expect(editor.getText()).toBe("TitleUpdated")

		editor.remove()
	})

	it("inserts tables, multi-column blocks, page breaks, and supports undo/redo", () => {
		const html = new State("<p>Start</p>")
		const editor = new BrWysiwygEditor({ value: html })
		const root = editor.element() as unknown as MockElement
		document.body.append(root as unknown as Node)

		expect(editor.insertTable(2, 3, true)).toBe(true)
		expect(editor.getHtml(false)).toContain("<table><thead><tr><th>Header 1</th>")
		expect(editor.canUndo).toBe(true)

		expect(editor.insertColumns(5)).toBe(true)
		expect(editor.getHtml(false)).toContain(
			'data-br-columns="5" style="display: grid; grid-template-columns: 1fr 1fr 1fr 1fr 1fr"'
		)

		expect(editor.insertColumns([{ unit: 'px', value: 180 }, { unit: '1fr' }])).toBe(true)
		expect(editor.getHtml(false)).toContain(
			'data-br-columns="2" style="display: grid; grid-template-columns: 180px 1fr"'
		)

		expect(editor.insertPageBreak()).toBe(true)
		expect(editor.getHtml(false)).toContain('<hr data-br-page-break="true">')

		// Undo page break
		expect(editor.undo()).toBe(true)
		expect(editor.getHtml(false)).not.toContain("data-br-page-break")
		expect(editor.canRedo).toBe(true)

		// Redo page break
		expect(editor.redo()).toBe(true)
		expect(editor.getHtml(false)).toContain('<hr data-br-page-break="true">')

		editor.remove()
	})

	it("respects disabled and readOnly states and BrWysiwygEditor.Default scope", () => {
		const disabled = new State(false)
		const readOnly = new State(false)

		const scoped = new BrWysiwygEditor.Default(
			{
				variant: BrWysiwygEditor.Variant.Tonal,
				toolbar: BrWysiwygEditor.Toolbar.Both,
			},
			{},
			[
				new BrWysiwygEditor({
					value: "<p>Scoped</p>",
					disabled,
					readOnly,
				}),
			]
		)

		const nodes = scoped.nodes()
		const root = nodes.find(n => n instanceof MockElement) as unknown as MockElement
		expect(root.getAttribute("br:variant")).toBe("tonal")
		expect(root.getAttribute("br:toolbar")).toBe("both")

		const content = findFirst(root, el => el.classList.contains("br:wysiwyg-content"))!
		expect(content.getAttribute("contenteditable")).toBe("true")

		readOnly.set(true)
		expect(root.getAttribute("aria-readonly")).toBe("true")
		expect(content.getAttribute("contenteditable")).toBe("false")

		readOnly.set(false)
		disabled.set(true)
		expect(root.getAttribute("aria-disabled")).toBe("true")
		expect(content.getAttribute("contenteditable")).toBe("false")
		expect(content.getAttribute("tabindex")).toBe("-1")

		scoped.remove()
	})

	it("renders margin ruler and applies margin-left/margin-right only to selected blocks", () => {
		expect(sanitizeMargin("48px")).toBe("48px")
		expect(sanitizeMargin("2rem")).toBe("2rem")
		expect(sanitizeMargin("0px")).toBeNull()
		expect(sanitizeMargin("-12px")).toBeNull()
		expect(sanitizeMargin("900px")).toBeNull()

		expect(sanitizeTextIndent("32px")).toBe("32px")
		expect(sanitizeTextIndent("-24px")).toBe("-24px")
		expect(sanitizeTextIndent("0px")).toBeNull()
		expect(sanitizeTextIndent("-900px")).toBeNull()

		const clean = sanitizeHtml('<p style="text-align: center; margin-left: 48px; margin-right: 32px; text-indent: -24px">Indented</p><p>Normal</p>')
		expect(clean).toBe('<p style="text-align: center; margin-left: 48px; margin-right: 32px; text-indent: -24px">Indented</p><p>Normal</p>')

		const showRuler = new State(true)
		const editor = new BrWysiwygEditor({
			value: "<p>First block</p><p>Second block</p>",
			ruler: showRuler,
		})

		const root = editor.element() as unknown as MockElement
		document.body.append(root as unknown as Node)

		const rulerHost = findFirst(root, el => el.getAttribute("data-br-ruler-host") !== null)!
		expect(rulerHost.getAttribute("hidden")).toBeNull()

		const firstLineHandle = findFirst(root, el => el.getAttribute("data-br-ruler-handle") === "firstLine")!
		const hangingHandle = findFirst(root, el => el.getAttribute("data-br-ruler-handle") === "hanging")!
		const leftHandle = findFirst(root, el => el.getAttribute("data-br-ruler-handle") === "left")!
		const rightHandle = findFirst(root, el => el.getAttribute("data-br-ruler-handle") === "right")!
		expect(firstLineHandle).toBeDefined()
		expect(hangingHandle).toBeDefined()
		expect(leftHandle).toBeDefined()
		expect(rightHandle).toBeDefined()

		showRuler.set(false)
		expect(rulerHost.getAttribute("hidden")).toBe("")

		editor.remove()
	})
})
