import { beforeEach, describe, expect, it, vi } from "vitest"
import { MockElement } from "./_mock-dom"
import {
	ArrowKeyboardDown,
	ArrowKeyboardUp,
	ChevronLeft,
	ChevronRight,
} from "../enums/icons.enum"
import { BrButton } from "../components/button/button"
import {
	BrScrollArea,
	type BrScrollAreaControls,
	type BrScrollAreaControlsPlacement,
	type BrScrollAreaOrientation,
	type BrScrollAreaScrollbar,
} from "../components/scroll-area/scroll-area"
import { css as scrollAreaCss } from "../components/scroll-area/scroll-area.css"
import { State } from "../utils/state"

function _findChildByAttr(parent: MockElement, attr: string, value?: string): MockElement | undefined {
	for (const child of parent.children) {
		if (child instanceof MockElement) {
			const actual = child.getAttribute(attr)
			if (value === undefined ? actual !== null : actual === value) {
				return child
			}
		}
	}

	return undefined
}

function _findControlButton(parent: MockElement, direction: "start" | "end"): MockElement | undefined {
	const wrap = _findChildByAttr(parent, "br:control", direction)
	const btn = wrap?.children[0]
	return btn instanceof MockElement ? btn : undefined
}
function _getIconPath(btn: MockElement | undefined): string | null {
	if (!btn) {
		return null
	}

	const svg = btn.children[0] as MockElement | undefined
	const path = svg?.children[0] as MockElement | undefined
	return path?.getAttribute("d") ?? null
}

describe("BrScrollArea", () => {
	beforeEach(() => {
		document.body.replaceChildren()
	})

	it("exports Classes, Attributes, CSSVars, and preset constants", () => {
		expect(BrScrollArea.Classes.ScrollArea).toBe("br:scroll-area")
		expect(BrScrollArea.Attributes).toEqual({
			Viewport: "br:viewport",
			Content: "br:content",
			Control: "br:control",
			Controls: "br:controls",
			ControlsPlacement: "br:controls-placement",
			Scrollbar: "br:scrollbar",
			Fade: "br:fade",
			CanScrollStart: "br:can-scroll-start",
			CanScrollEnd: "br:can-scroll-end",
		})
		expect(BrScrollArea.CSSVars).toEqual({
			Gap: "--br-scroll-area-gap",
			ControlSize: "--br-scroll-area-control-size",
			ControlOffset: "--br-scroll-area-control-offset",
			FadeSize: "--br-scroll-area-fade-size",
		})
		expect(BrScrollArea.Orientation).toEqual({
			Horizontal: "horizontal",
			Vertical: "vertical",
		})
		expect(BrScrollArea.Controls).toEqual({
			Auto: "auto",
			Always: "always",
			Never: "never",
		})
		expect(BrScrollArea.ControlsPlacement).toEqual({
			Overlay: "overlay",
			Inline: "inline",
		})
		expect(BrScrollArea.Scrollbar).toEqual({
			Hidden: "hidden",
			Auto: "auto",
			Thin: "thin",
		})
	})

	it("renders default horizontal structure with viewport, content, and hidden auto controls", () => {
		const area = new BrScrollArea({}, [
			new BrButton({}, ["One"]),
			new BrButton({}, ["Two"]),
		])
		const el = area.element() as unknown as MockElement

		expect(el.tagName).toBe("DIV")
		expect(el.classList.contains("br:scroll-area")).toBe(true)
		expect(el.getAttribute("aria-orientation")).toBe("horizontal")
		expect(el.getAttribute("br:controls")).toBe("auto")
		expect(el.getAttribute("br:controls-placement")).toBe("overlay")
		expect(el.getAttribute("br:scrollbar")).toBe("hidden")
		expect(el.getAttribute("br:fade")).toBe("true")
		expect(el.getAttribute("br:can-scroll-start")).toBe("false")
		expect(el.getAttribute("br:can-scroll-end")).toBe("false")

		const startWrap = _findChildByAttr(el, "br:control", "start")
		const startBtn = _findControlButton(el, "start")
		const viewport = _findChildByAttr(el, "br:viewport")
		const endWrap = _findChildByAttr(el, "br:control", "end")
		const endBtn = _findControlButton(el, "end")
		expect(startWrap?.tagName).toBe("DIV")
		expect(startBtn?.tagName).toBe("BUTTON")
		expect(startBtn?.classList.contains("br:button")).toBe(true)
		expect(startBtn?.getAttribute("br:variant")).toBe("tonal outlined icon")
		expect(viewport?.tagName).toBe("DIV")
		expect(endWrap?.tagName).toBe("DIV")
		expect(endBtn?.tagName).toBe("BUTTON")
		expect(endBtn?.classList.contains("br:button")).toBe(true)
		expect(endBtn?.getAttribute("br:variant")).toBe("tonal outlined icon")
		expect(area.viewportElement).toBe(viewport as unknown as HTMLDivElement)

		expect(startBtn?.getAttribute("aria-label")).toBe("Scroll left")
		expect(endBtn?.getAttribute("aria-label")).toBe("Scroll right")
		expect(_getIconPath(startBtn)).toBe(ChevronLeft)
		expect(_getIconPath(endBtn)).toBe(ChevronRight)
		expect(startWrap?.getAttribute("aria-hidden")).toBe("true")
		expect(startBtn?.getAttribute("tabindex")).toBe("-1")
		expect(endWrap?.getAttribute("aria-hidden")).toBe("true")
		expect(endBtn?.getAttribute("tabindex")).toBe("-1")

		const content = viewport ? _findChildByAttr(viewport, "br:content") : undefined
		expect(content?.children.length).toBe(2)
	})

	it("detects horizontal overflow and scrolls via arrow buttons and imperative methods", () => {
		const onOverflowChange = vi.fn()
		const area = new BrScrollArea({ step: 120, onOverflowChange }, ["Content"])
		const el = area.element() as unknown as MockElement
		const viewport = area.viewportElement as unknown as MockElement
		const startWrap = _findChildByAttr(el, "br:control", "start")!
		const endWrap = _findChildByAttr(el, "br:control", "end")!
		const startBtn = _findControlButton(el, "start")!
		const endBtn = _findControlButton(el, "end")!

		viewport.clientWidth = 200
		viewport.scrollWidth = 500
		viewport.scrollLeft = 0
		area.refresh()

		expect(area.canScrollStart).toBe(false)
		expect(area.canScrollEnd).toBe(true)
		expect(el.getAttribute("br:can-scroll-start")).toBe("false")
		expect(el.getAttribute("br:can-scroll-end")).toBe("true")
		expect(startWrap.getAttribute("aria-hidden")).toBe("true")
		expect(endWrap.getAttribute("aria-hidden")).toBe(null)
		expect(onOverflowChange).toHaveBeenLastCalledWith({
			canScrollStart: false,
			canScrollEnd: true,
		})

		endBtn.dispatchEvent({ type: "click" })
		expect(viewport.scrollLeft).toBe(120)
		expect(area.canScrollStart).toBe(true)
		expect(area.canScrollEnd).toBe(true)
		expect(startWrap.getAttribute("aria-hidden")).toBe(null)
		expect(endWrap.getAttribute("aria-hidden")).toBe(null)

		area.scrollToEnd()
		expect(viewport.scrollLeft).toBe(300)
		expect(area.canScrollStart).toBe(true)
		expect(area.canScrollEnd).toBe(false)
		expect(endWrap.getAttribute("aria-hidden")).toBe("true")

		startBtn.dispatchEvent({ type: "click" })
		expect(viewport.scrollLeft).toBe(180)

		area.scrollToStart()
		expect(viewport.scrollLeft).toBe(0)
		expect(area.canScrollStart).toBe(false)
		expect(area.canScrollEnd).toBe(true)
	})

	it("defaults step to 75% of viewport size when step is omitted", () => {
		const area = new BrScrollArea({}, ["Items"])
		area.element()
		const viewport = area.viewportElement as unknown as MockElement
		viewport.clientWidth = 400
		viewport.scrollWidth = 1200
		viewport.scrollLeft = 0
		area.refresh()

		area.scrollNext()
		expect(viewport.scrollLeft).toBe(300)

		area.scrollPrevious()
		expect(viewport.scrollLeft).toBe(0)
	})

	it("supports vertical orientation with vertical labels, icons, and scrollTop", () => {
		const orientation = new State<BrScrollAreaOrientation>(BrScrollArea.Orientation.Vertical)
		const area = new BrScrollArea({ orientation, step: 80 }, ["Row 1", "Row 2"])
		const el = area.element() as unknown as MockElement
		const viewport = area.viewportElement as unknown as MockElement
		const startBtn = _findControlButton(el, "start")!
		const endBtn = _findControlButton(el, "end")!

		expect(el.getAttribute("aria-orientation")).toBe("vertical")
		expect(startBtn.getAttribute("aria-label")).toBe("Scroll up")
		expect(endBtn.getAttribute("aria-label")).toBe("Scroll down")
		expect(_getIconPath(startBtn)).toBe(ArrowKeyboardUp)
		expect(_getIconPath(endBtn)).toBe(ArrowKeyboardDown)

		viewport.clientHeight = 100
		viewport.scrollHeight = 300
		viewport.scrollTop = 0
		area.refresh()

		expect(area.canScrollStart).toBe(false)
		expect(area.canScrollEnd).toBe(true)

		area.scrollNext()
		expect(viewport.scrollTop).toBe(80)
		expect(area.canScrollStart).toBe(true)

		area.scrollToEnd()
		expect(viewport.scrollTop).toBe(200)
		expect(area.canScrollEnd).toBe(false)

		orientation.set(BrScrollArea.Orientation.Horizontal)
		expect(el.getAttribute("aria-orientation")).toBe("horizontal")
		expect(startBtn.getAttribute("aria-label")).toBe("Scroll left")
		expect(_getIconPath(startBtn)).toBe(ChevronLeft)
	})

	it("supports controls modes: always (disabled at edges) and never (omits buttons)", () => {
		const controls = new State<BrScrollAreaControls>(BrScrollArea.Controls.Always)
		const area = new BrScrollArea({ controls }, ["A"])
		const el = area.element() as unknown as MockElement
		const viewport = area.viewportElement as unknown as MockElement

		viewport.clientWidth = 200
		viewport.scrollWidth = 500
		viewport.scrollLeft = 0
		area.refresh()

		const startWrap = _findChildByAttr(el, "br:control", "start")!
		const startBtn = _findControlButton(el, "start")!
		const endBtn = _findControlButton(el, "end")!
		expect(startBtn.disabled).toBe(true)
		expect(startWrap.getAttribute("aria-hidden")).toBe(null)
		expect(endBtn.disabled).toBe(false)

		controls.set(BrScrollArea.Controls.Never)
		expect(_findChildByAttr(el, "br:control", "start")).toBeUndefined()
		expect(_findChildByAttr(el, "br:control", "end")).toBeUndefined()
		expect(el.children.length).toBe(1)
		expect(el.children[0]).toBe(viewport)

		controls.set(BrScrollArea.Controls.Auto)
		expect(_findChildByAttr(el, "br:control", "start")).toBeDefined()
		expect(_findChildByAttr(el, "br:control", "end")).toBeDefined()
	})

	it("updates reactive placement, scrollbar, fade, labels, icons, and ARIA attributes", () => {
		const placement = new State<BrScrollAreaControlsPlacement>(
			BrScrollArea.ControlsPlacement.Inline
		)
		const scrollbar = new State<BrScrollAreaScrollbar>(BrScrollArea.Scrollbar.Thin)
		const fade = new State(false)
		const startLabel = new State("Prev")
		const endLabel = new State("Next")
		const area = new BrScrollArea({
			controlsPlacement: placement,
			scrollbar,
			fade,
			startLabel,
			endLabel,
			role: "region",
			ariaLabel: "Gallery",
		})
		const el = area.element() as unknown as MockElement

		expect(el.getAttribute("br:controls-placement")).toBe("inline")
		expect(el.getAttribute("br:scrollbar")).toBe("thin")
		expect(el.getAttribute("br:fade")).toBe("false")
		expect(el.getAttribute("role")).toBe("region")
		expect(el.getAttribute("aria-label")).toBe("Gallery")
		expect(_findControlButton(el, "start")?.getAttribute("aria-label")).toBe("Prev")
		expect(_findControlButton(el, "end")?.getAttribute("aria-label")).toBe("Next")

		placement.set(BrScrollArea.ControlsPlacement.Overlay)
		scrollbar.set(BrScrollArea.Scrollbar.Auto)
		fade.set(true)
		expect(el.getAttribute("br:controls-placement")).toBe("overlay")
		expect(el.getAttribute("br:scrollbar")).toBe("auto")
		expect(el.getAttribute("br:fade")).toBe("true")
	})

	it("maps vertical wheel events to horizontal scroll when wheelScroll is enabled", () => {
		const area = new BrScrollArea({ wheelScroll: true }, ["Items"])
		area.element()
		const viewport = area.viewportElement as unknown as MockElement
		viewport.clientWidth = 200
		viewport.scrollWidth = 600
		viewport.scrollLeft = 0
		area.refresh()

		const preventDefault = vi.fn()
		viewport.dispatchEvent({
			type: "wheel",
			deltaY: 60,
			shiftKey: false,
			ctrlKey: false,
			preventDefault,
		})
		expect(preventDefault).toHaveBeenCalledTimes(1)
		expect(viewport.scrollLeft).toBe(60)

		// At start edge, negative deltaY does not hijack page scroll
		area.scrollToStart()
		const preventAtEdge = vi.fn()
		viewport.dispatchEvent({
			type: "wheel",
			deltaY: -60,
			shiftKey: false,
			ctrlKey: false,
			preventDefault: preventAtEdge,
		})
		expect(preventAtEdge).not.toHaveBeenCalled()
	})

	it("invokes onScroll when viewport dispatches scroll event", () => {
		const onScroll = vi.fn()
		const area = new BrScrollArea({ onScroll })
		area.element()
		const viewport = area.viewportElement as unknown as MockElement
		viewport.clientWidth = 200
		viewport.scrollWidth = 500
		viewport.scrollLeft = 50

		viewport.dispatchEvent({ type: "scroll" })
		expect(onScroll).toHaveBeenCalledTimes(1)
		expect(area.canScrollStart).toBe(true)
		expect(area.canScrollEnd).toBe(true)
	})

	it("applies parts options and scoped BrScrollArea.Default", () => {
		const captured = new BrScrollArea({
			parts: {
				viewport: { className: "custom-vp" },
				content: { className: "custom-content" },
				startControl: { className: "custom-start" },
				endControl: { className: "custom-end" },
			},
		}, ["Item"])
		const provider = new BrScrollArea.Default({
			controlsPlacement: BrScrollArea.ControlsPlacement.Inline,
			fade: false,
		}, {}, [captured])
		provider.element()
		const el = captured.element() as unknown as MockElement

		expect(el.getAttribute("br:controls-placement")).toBe("inline")
		expect(el.getAttribute("br:fade")).toBe("false")
		expect(_findChildByAttr(el, "br:viewport")?.classList.contains("custom-vp")).toBe(true)
		expect(_findControlButton(el, "start")?.classList.contains("custom-start")).toBe(true)
		expect(_findControlButton(el, "end")?.classList.contains("custom-end")).toBe(true)
	})

	it("cleans up children, listeners, and references on remove()", () => {
		const items = new State([new BrButton({}, ["A"])])
		const area = new BrScrollArea({}, items)
		const el = area.element() as unknown as MockElement
		const viewport = area.viewportElement as unknown as MockElement

		expect(viewport.eventListeners.get("scroll")?.size).toBe(1)
		area.remove()
		expect(area.viewportElement).toBeUndefined()
		expect(el.removed).toBe(true)
		expect(viewport.eventListeners.get("scroll")?.size ?? 0).toBe(0)
	})

	it("bundles compiled scroll-area stylesheet rules", () => {
		expect(scrollAreaCss).toContain(".br\\:scroll-area")
		expect(scrollAreaCss).toContain("br\\:viewport")
		expect(scrollAreaCss).toContain("br\\:control")
		expect(scrollAreaCss).toContain("mask-image")
	})
})
