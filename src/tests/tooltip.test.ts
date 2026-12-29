import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import type { ComponentChildren } from "../components/_utils"
import type { MockComment } from "./_mock-dom"
import { MockElement } from "./_mock-dom"
import { Info } from "../enums/icons.enum"
import { State } from "../utils/state"
import { BrButton } from "../components/button/button"
import { BrElement } from "../components/element/element"
import { BrIcon } from "../components/icon/icon"
import { BrMenu, BrMenuItem } from "../components/menu/menu"
import { BrPopover } from "../components/popover/popover"
import { BrTooltip } from "../components/tooltip/tooltip"

function setRect(el: MockElement, left: number, top: number, width: number, height: number): void {
	el.rect = {
		left,
		right: left + width,
		top,
		bottom: top + height,
	}
	el.offsetWidth = width
	el.offsetHeight = height
}

function setViewport(width: number, height: number): void {
	window.innerWidth = width
	window.innerHeight = height
	const docEl = document.documentElement as unknown as {
		clientWidth: number
		clientHeight: number
	}
	docEl.clientWidth = width
	docEl.clientHeight = height
}

function findTooltipElements(): MockElement[] {
	const body = document.body as unknown as MockElement
	return body.children.filter(
		c => c instanceof MockElement && c.classList.contains(BrTooltip.Classes.Tooltip)
	) as MockElement[]
}

function mountToBody(tooltip: BrTooltip): void {
	document.body.append(...(tooltip.nodes() as unknown as Node[]))
}

function dispatchPointer(
	el: MockElement,
	type: "pointerover" | "pointerout" | "pointermove" | "pointerdown" | "pointerup" | "pointercancel",
	extra: Record<string, unknown> = {}
): void {
	el.dispatchEvent({ type, bubbles: true, pointerType: "mouse", ...extra })
}

function getDocumentListenerCount(type: string): number {
	const doc = document as unknown as { eventListeners: Map<string, Set<EventListener>> }
	return doc.eventListeners.get(type)?.size ?? 0
}

describe("BrTooltip", () => {
	beforeEach(() => {
		document.body.replaceChildren()
		setViewport(1024, 768)
	})

	afterEach(() => {
		vi.useRealTimers()
		document.body.replaceChildren()
	})

	it("exports Classes, Attributes, Target, AriaMode, and Position constants", () => {
		expect(BrTooltip.Classes.Popover).toBe("br:popover")
		expect(BrTooltip.Classes.Tooltip).toBe("br:tooltip")
		expect(BrTooltip.Attributes.Interactive).toBe("br:interactive")
		expect(BrTooltip.Attributes.Rich).toBe("br:rich")
		expect(BrTooltip.Attributes.Target).toBe("br:target")
		expect(BrTooltip.Target.Pointer).toBe("pointer")
		expect(BrTooltip.Target.Anchor).toBe("anchor")
		expect(BrTooltip.AriaMode.DescribedBy).toBe("describedby")
		expect(BrTooltip.AriaMode.LabelledBy).toBe("labelledby")
		expect(BrTooltip.AriaMode.None).toBe("none")
		expect(BrTooltip.Position.CenterTop).toBe("center-top")
	})

	it("renders zero-wrapper fragment markers and mounts popover lazily only on open", () => {
		const btn = new BrButton({}, ["Save"])
		const tooltip = new BrTooltip({ content: "Save changes" }, [btn])
		mountToBody(tooltip)

		const body = document.body as unknown as MockElement
		expect(body.children.length).toBe(3)
		expect((body.children[0] as MockComment).data).toBe("br:tooltip")
		expect(body.children[1]).toBe(btn.element())
		expect((body.children[2] as MockComment).data).toBe("/br:tooltip")
		expect(tooltip.isOpen).toBe(false)
		expect(tooltip.popover).toBeUndefined()
		expect(findTooltipElements().length).toBe(0)

		tooltip.remove()
	})

	it("defaults to plain text and pointer positioning after openDelay", () => {
		vi.useFakeTimers()
		vi.setSystemTime(Date.now() + 1000)

		const btn = new BrButton({}, ["Save"])
		const btnEl = btn.element() as unknown as MockElement
		setRect(btnEl, 100, 300, 120, 40)

		const tooltip = new BrTooltip({ content: "Save changes" }, [btn])
		mountToBody(tooltip)

		dispatchPointer(btnEl, "pointerover", { clientX: 250, clientY: 320 })
		expect(tooltip.isOpen).toBe(false)
		expect(findTooltipElements().length).toBe(0)

		vi.advanceTimersByTime(449)
		expect(tooltip.isOpen).toBe(false)

		vi.advanceTimersByTime(1)
		expect(tooltip.isOpen).toBe(true)

		const tips = findTooltipElements()
		expect(tips.length).toBe(1)
		const tipEl = tips[0]!
		expect(tipEl.getAttribute("role")).toBe("tooltip")
		expect(tipEl.getAttribute(BrTooltip.Attributes.Target)).toBe("pointer")
		expect(tipEl.getAttribute(BrTooltip.Attributes.Rich)).toBeNull()
		expect(tipEl.textContent).toBe("Save changes")

		// CenterTop pointer positioning (MockElement default tip rect is 200x200):
		// x = 250 - 200/2 = 150, y = 320 - 200 - 16 = 104
		expect(tipEl.style.getPropertyValue(BrPopover.CSSVars.X)).toBe("150px")
		expect(tipEl.style.getPropertyValue(BrPopover.CSSVars.Y)).toBe("104px")

		dispatchPointer(btnEl, "pointerout", { relatedTarget: document.body })
		expect(tooltip.isOpen).toBe(false)

		tooltip.remove()
	})

	it("supports opt-in anchor positioning on hover", () => {
		vi.useFakeTimers()
		vi.setSystemTime(Date.now() + 1000)

		const btn = new BrButton({}, ["Edit"])
		const btnEl = btn.element() as unknown as MockElement
		setRect(btnEl, 100, 300, 80, 40)

		const tooltip = new BrTooltip({
			content: "Edit item",
			target: BrTooltip.Target.Anchor,
		}, [btn])
		mountToBody(tooltip)

		dispatchPointer(btnEl, "pointerover", { clientX: 110, clientY: 310 })
		vi.advanceTimersByTime(450)

		expect(tooltip.isOpen).toBe(true)
		const tipEl = findTooltipElements()[0]!
		expect(tipEl.getAttribute(BrTooltip.Attributes.Target)).toBe("anchor")
		// CenterTop anchor positioning (MockElement default tip rect is 200x200):
		// x = 100 + 80/2 - 200/2 = 40, y = 300 - 200 - 8 = 92
		expect(tipEl.style.getPropertyValue(BrPopover.CSSVars.X)).toBe("40px")
		expect(tipEl.style.getPropertyValue(BrPopover.CSSVars.Y)).toBe("92px")
		expect(tipEl.style.getPropertyValue(BrPopover.CSSVars.MinWidth)).toBe("")

		tooltip.remove()
	})

	it("updates coordinates on pointermove only when followPointer is enabled", () => {
		vi.useFakeTimers()
		vi.setSystemTime(Date.now() + 1000)

		const follow = new State(false)
		const btn = new BrButton({}, ["Canvas"])
		const btnEl = btn.element() as unknown as MockElement
		const tooltip = new BrTooltip({
			content: "Coordinates",
			openDelay: 0,
			followPointer: follow,
		}, [btn])
		mountToBody(tooltip)

		dispatchPointer(btnEl, "pointerover", { clientX: 200, clientY: 300 })
		const tipEl = findTooltipElements()[0]!
		expect(tipEl.style.getPropertyValue(BrPopover.CSSVars.X)).toBe("100px")
		expect(tipEl.style.getPropertyValue(BrPopover.CSSVars.Y)).toBe("84px")

		dispatchPointer(btnEl, "pointermove", { clientX: 260, clientY: 340 })
		expect(tipEl.style.getPropertyValue(BrPopover.CSSVars.X)).toBe("100px")

		follow.set(true)
		dispatchPointer(btnEl, "pointermove", { clientX: 260, clientY: 340 })
		expect(tipEl.style.getPropertyValue(BrPopover.CSSVars.X)).toBe("160px")
		expect(tipEl.style.getPropertyValue(BrPopover.CSSVars.Y)).toBe("124px")

		tooltip.remove()
	})

	it("opens immediately anchored on :focus-visible, ignores non-visible focus, and handles composite focus", () => {
		const wrapper = new BrElement("div", {}, [
			new BrElement("input", { attributes: { type: "text" } }),
		])
		const wrapperEl = wrapper.element() as unknown as MockElement
		const inputEl = wrapperEl.children[0] as MockElement
		setRect(wrapperEl, 120, 300, 100, 32)

		const tooltip = new BrTooltip({ content: "Field hint" }, [wrapper])
		mountToBody(tooltip)

		// Mouse focus (focusVisible = false) does not open
		inputEl.focusVisible = false
		inputEl.dispatchEvent({ type: "focusin", bubbles: true })
		expect(tooltip.isOpen).toBe(false)

		// Keyboard focus (:focus-visible) opens immediately using anchor positioning even in pointer mode
		inputEl.focusVisible = true
		inputEl.dispatchEvent({ type: "focusin", bubbles: true })
		expect(tooltip.isOpen).toBe(true)

		const tipEl = findTooltipElements()[0]!
		expect(tipEl.getAttribute(BrTooltip.Attributes.Target)).toBe("anchor")
		// CenterTop anchor: x = 120 + 50 - 100 = 70, y = 300 - 200 - 8 = 92
		expect(tipEl.style.getPropertyValue(BrPopover.CSSVars.X)).toBe("70px")
		expect(tipEl.style.getPropertyValue(BrPopover.CSSVars.Y)).toBe("92px")
		expect(inputEl.getAttribute("aria-describedby")).toBe(tipEl.getAttribute("id"))

		// Internal focus movement inside wrapper keeps tooltip open
		inputEl.dispatchEvent({ type: "focusout", bubbles: true, relatedTarget: inputEl })
		expect(tooltip.isOpen).toBe(true)

		// Leaving wrapper closes tooltip and removes ARIA link
		inputEl.dispatchEvent({ type: "focusout", bubbles: true, relatedTarget: document.body })
		expect(tooltip.isOpen).toBe(false)
		expect(inputEl.getAttribute("aria-describedby")).toBeNull()

		tooltip.remove()
	})

	it("supports optional rich content, reactive content updates, and suppresses empty content", () => {
		const content = new State<string | ComponentChildren | undefined>([
			"Save ",
			new BrElement("kbd", {}, ["Ctrl+S"]),
		])
		const btn = new BrButton({}, ["Save"])
		const tooltip = new BrTooltip({ content }, [btn])
		mountToBody(tooltip)

		tooltip.show()
		expect(tooltip.isOpen).toBe(true)
		const tipEl = findTooltipElements()[0]!
		expect(tipEl.getAttribute(BrTooltip.Attributes.Rich)).toBe("")
		expect(tipEl.textContent).toBe("Save Ctrl+S")

		// Switch reactively to plain text
		content.set("Saved!")
		expect(tipEl.getAttribute(BrTooltip.Attributes.Rich)).toBeNull()
		expect(tipEl.textContent).toBe("Saved!")

		// Empty string closes active tooltip and blocks reopening
		content.set("")
		expect(tooltip.isOpen).toBe(false)
		tooltip.show()
		expect(tooltip.isOpen).toBe(false)

		tooltip.remove()
	})

	it("always waits full openDelay when moving to another tooltip and enforces single active tooltip", () => {
		vi.useFakeTimers()

		const btnA = new BrButton({}, ["A"])
		const btnB = new BrButton({}, ["B"])
		const elA = btnA.element() as unknown as MockElement
		const elB = btnB.element() as unknown as MockElement

		const tipA = new BrTooltip({ content: "Tooltip A", openDelay: 450 }, [btnA])
		const tipB = new BrTooltip({ content: "Tooltip B", openDelay: 450 }, [btnB])
		mountToBody(tipA)
		mountToBody(tipB)

		dispatchPointer(elA, "pointerover", { clientX: 50, clientY: 100 })
		vi.advanceTimersByTime(450)
		expect(tipA.isOpen).toBe(true)

		// Leave A and move to B within 100ms -> B must still wait the full 450ms openDelay
		dispatchPointer(elA, "pointerout", { relatedTarget: elB })
		expect(tipA.isOpen).toBe(false)

		vi.advanceTimersByTime(100)
		dispatchPointer(elB, "pointerover", { clientX: 150, clientY: 100 })
		expect(tipB.isOpen).toBe(false)

		vi.advanceTimersByTime(449)
		expect(tipB.isOpen).toBe(false)

		vi.advanceTimersByTime(1)
		expect(tipB.isOpen).toBe(true)

		// Opening A directly while B is open closes B immediately
		tipA.show()
		expect(tipA.isOpen).toBe(true)
		expect(tipB.isOpen).toBe(false)

		tipA.remove()
		tipB.remove()
	})

	it("ignores touch hover events and keeps quick taps working normally", () => {
		vi.useFakeTimers()

		const clicks = vi.fn()
		const btn = new BrButton({ events: { click: clicks } }, ["Tap"])
		const btnEl = btn.element() as unknown as MockElement
		const tooltip = new BrTooltip({ content: "Tap hint", openDelay: 0 }, [btn])
		mountToBody(tooltip)

		dispatchPointer(btnEl, "pointerover", { clientX: 100, clientY: 100, pointerType: "touch" })
		expect(tooltip.isOpen).toBe(false)

		// Quick tap (< 450ms) does not open tooltip and runs normal click
		dispatchPointer(btnEl, "pointerdown", {
			clientX: 100,
			clientY: 100,
			pointerType: "touch",
			pointerId: 1,
		})
		vi.advanceTimersByTime(120)
		dispatchPointer(btnEl, "pointerup", {
			clientX: 100,
			clientY: 100,
			pointerType: "touch",
			pointerId: 1,
		})
		btnEl.click()
		vi.advanceTimersByTime(500)

		expect(tooltip.isOpen).toBe(false)
		expect(clicks).toHaveBeenCalledTimes(1)

		tooltip.remove()
	})

	it("opens anchored on touch long-press, suppresses contextmenu/click, and auto-closes after 1500ms on release when non-interactive", () => {
		vi.useFakeTimers()

		const baseline = {
			pointermove  : getDocumentListenerCount("pointermove"),
			pointerup    : getDocumentListenerCount("pointerup"),
			pointercancel: getDocumentListenerCount("pointercancel"),
			contextmenu  : getDocumentListenerCount("contextmenu"),
			click        : getDocumentListenerCount("click"),
		}

		const open = new State(false)
		const btn = new BrButton({}, ["Save"])
		const btnEl = btn.element() as unknown as MockElement
		setRect(btnEl, 120, 300, 100, 40)

		const tooltip = new BrTooltip({
			content: "Save changes",
			open,
			openDelay: 0,
		}, [btn])
		mountToBody(tooltip)

		dispatchPointer(btnEl, "pointerdown", {
			clientX: 150,
			clientY: 320,
			pointerType: "touch",
			pointerId: 7,
		})
		expect(tooltip.isOpen).toBe(false)
		expect(getDocumentListenerCount("pointerup")).toBe(baseline.pointerup + 1)
		expect(getDocumentListenerCount("pointermove")).toBe(baseline.pointermove + 1)

		// Small finger jitter (<= 10px) does not cancel long-press
		dispatchPointer(btnEl, "pointermove", {
			clientX: 155,
			clientY: 324,
			pointerType: "touch",
			pointerId: 7,
		})

		// Uses at least 450ms on touch even when openDelay is 0
		vi.advanceTimersByTime(449)
		expect(tooltip.isOpen).toBe(false)

		vi.advanceTimersByTime(1)
		expect(tooltip.isOpen).toBe(true)
		expect(open.value).toBe(true)

		const tipEl = findTooltipElements()[0]!
		expect(tipEl.getAttribute(BrTooltip.Attributes.Target)).toBe("anchor")
		expect(tipEl.getAttribute("popover")).toBe("manual")
		// CenterTop anchor: x = 120 + 50 - 100 = 70, y = 300 - 200 - 8 = 92
		expect(tipEl.style.getPropertyValue(BrPopover.CSSVars.X)).toBe("70px")
		expect(tipEl.style.getPropertyValue(BrPopover.CSSVars.Y)).toBe("92px")
		expect(btnEl.getAttribute("aria-describedby")).toBe(tipEl.getAttribute("id"))

		// Native contextmenu during long-press is prevented
		const ctxEv: Record<string, unknown> & { type: string } = {
			type: "contextmenu",
			bubbles: true,
		}
		btnEl.dispatchEvent(ctxEv)
		expect(ctxEv.defaultPrevented).toBe(true)

		// Releasing finger schedules 1500ms auto-close and suppresses trailing synthetic click
		dispatchPointer(btnEl, "pointerup", {
			clientX: 155,
			clientY: 324,
			pointerType: "touch",
			pointerId: 7,
		})
		expect(tooltip.isOpen).toBe(true)

		const synthClick: Record<string, unknown> & { type: string } = {
			type: "click",
			bubbles: true,
		}
		btnEl.dispatchEvent(synthClick)
		expect(synthClick.defaultPrevented).toBe(true)
		expect(tooltip.isOpen).toBe(true)

		// Temporary touch listeners are detached after suppression consumes synthetic click
		expect(getDocumentListenerCount("pointerup")).toBe(baseline.pointerup)
		expect(getDocumentListenerCount("pointercancel")).toBe(baseline.pointercancel)
		expect(getDocumentListenerCount("contextmenu")).toBe(baseline.contextmenu)
		expect(getDocumentListenerCount("pointermove")).toBe(baseline.pointermove)
		expect(getDocumentListenerCount("click")).toBe(baseline.click + 1)

		// Remains visible for 1500ms (Android-like touch auto-close delay), then closes automatically
		vi.advanceTimersByTime(1499)
		expect(tooltip.isOpen).toBe(true)
		vi.advanceTimersByTime(1)
		expect(tooltip.isOpen).toBe(false)
		expect(open.value).toBe(false)
		expect(btnEl.getAttribute("aria-describedby")).toBeNull()

		tooltip.remove()
	})

	it("cancels touch long-press on drag, pointercancel, or multi-touch and respects longer openDelay", () => {
		vi.useFakeTimers()

		const btn = new BrButton({}, ["Hold"])
		const btnEl = btn.element() as unknown as MockElement
		const tooltip = new BrTooltip({ content: "Hold hint", openDelay: 600 }, [btn])
		mountToBody(tooltip)

		// Dragging beyond 10px cancels long-press
		dispatchPointer(btnEl, "pointerdown", {
			clientX: 100,
			clientY: 100,
			pointerType: "touch",
			pointerId: 1,
		})
		dispatchPointer(btnEl, "pointermove", {
			clientX: 115,
			clientY: 100,
			pointerType: "touch",
			pointerId: 1,
		})
		vi.advanceTimersByTime(700)
		expect(tooltip.isOpen).toBe(false)

		// pointercancel cancels long-press
		dispatchPointer(btnEl, "pointerdown", {
			clientX: 100,
			clientY: 100,
			pointerType: "touch",
			pointerId: 2,
		})
		dispatchPointer(btnEl, "pointercancel", { pointerType: "touch", pointerId: 2 })
		vi.advanceTimersByTime(700)
		expect(tooltip.isOpen).toBe(false)

		// Secondary touch pointer cancels long-press
		dispatchPointer(btnEl, "pointerdown", {
			clientX: 100,
			clientY: 100,
			pointerType: "touch",
			pointerId: 3,
			isPrimary: true,
		})
		dispatchPointer(btnEl, "pointerdown", {
			clientX: 200,
			clientY: 200,
			pointerType: "touch",
			pointerId: 4,
			isPrimary: false,
		})
		vi.advanceTimersByTime(700)
		expect(tooltip.isOpen).toBe(false)

		// Respects openDelay > 450ms
		dispatchPointer(btnEl, "pointerdown", {
			clientX: 100,
			clientY: 100,
			pointerType: "touch",
			pointerId: 5,
		})
		vi.advanceTimersByTime(599)
		expect(tooltip.isOpen).toBe(false)
		vi.advanceTimersByTime(1)
		expect(tooltip.isOpen).toBe(true)

		tooltip.remove()
	})

	it("keeps touch-opened tooltips open for interactive taps and closeOnClick=false trigger taps", () => {
		vi.useFakeTimers()

		const text = new State("Copy snippet")
		const btn = new BrButton({
			events: {
				click: () => text.set("Copied!"),
			},
		}, ["Copy"])
		const btnEl = btn.element() as unknown as MockElement
		const tooltip = new BrTooltip({
			content: text,
			interactive: true,
			closeOnClick: false,
		}, [btn])
		mountToBody(tooltip)

		// Long-press opens tooltip
		dispatchPointer(btnEl, "pointerdown", {
			clientX: 100,
			clientY: 100,
			pointerType: "touch",
			pointerId: 1,
		})
		vi.advanceTimersByTime(450)
		dispatchPointer(btnEl, "pointerup", {
			clientX: 100,
			clientY: 100,
			pointerType: "touch",
			pointerId: 1,
		})
		expect(tooltip.isOpen).toBe(true)

		// Tapping inside the interactive tooltip keeps it open even after touch pointerleave
		const tipEl = findTooltipElements()[0]!
		tipEl.dispatchEvent({ type: "pointerenter", pointerType: "touch" })
		dispatchPointer(tipEl, "pointerdown", { clientX: 110, clientY: 60, pointerType: "touch" })
		dispatchPointer(tipEl, "pointerup", { clientX: 110, clientY: 60, pointerType: "touch" })
		tipEl.dispatchEvent({ type: "pointerleave", pointerType: "touch" })
		vi.advanceTimersByTime(300)
		expect(tooltip.isOpen).toBe(true)

		// Subsequent tap on trigger with closeOnClick=false keeps tooltip open and runs click
		dispatchPointer(btnEl, "pointerdown", {
			clientX: 100,
			clientY: 100,
			pointerType: "touch",
			pointerId: 2,
		})
		dispatchPointer(btnEl, "pointerup", {
			clientX: 100,
			clientY: 100,
			pointerType: "touch",
			pointerId: 2,
		})
		btnEl.click()
		expect(tooltip.isOpen).toBe(true)
		expect(tipEl.textContent).toBe("Copied!")

		// Tapping outside dismisses it
		dispatchPointer(document.body as unknown as MockElement, "pointerdown", {
			clientX: 5,
			clientY: 5,
			pointerType: "touch",
			pointerId: 3,
		})
		expect(tooltip.isOpen).toBe(false)

		tooltip.remove()
	})

	it("cleans up temporary touch listeners on removal mid-hold and after suppression timeout", () => {
		vi.useFakeTimers()

		const baseline = {
			pointermove  : getDocumentListenerCount("pointermove"),
			pointerup    : getDocumentListenerCount("pointerup"),
			pointercancel: getDocumentListenerCount("pointercancel"),
			contextmenu  : getDocumentListenerCount("contextmenu"),
			click        : getDocumentListenerCount("click"),
		}

		const btnA = new BrButton({}, ["Hold A"])
		const elA = btnA.element() as unknown as MockElement
		const tipA = new BrTooltip({ content: "Tip A" }, [btnA])
		mountToBody(tipA)

		// Remove while touch hold is pending -> cleans up all listeners
		dispatchPointer(elA, "pointerdown", {
			clientX: 50,
			clientY: 50,
			pointerType: "touch",
			pointerId: 1,
		})
		expect(getDocumentListenerCount("pointerup")).toBe(baseline.pointerup + 1)
		tipA.remove()

		expect(getDocumentListenerCount("pointermove")).toBe(baseline.pointermove)
		expect(getDocumentListenerCount("pointerup")).toBe(baseline.pointerup)
		expect(getDocumentListenerCount("pointercancel")).toBe(baseline.pointercancel)
		expect(getDocumentListenerCount("contextmenu")).toBe(baseline.contextmenu)
		expect(getDocumentListenerCount("click")).toBe(baseline.click)

		// Long-press without trailing synthetic click expires suppression after 400ms
		const btnB = new BrButton({}, ["Hold B"])
		const elB = btnB.element() as unknown as MockElement
		const tipB = new BrTooltip({ content: "Tip B" }, [btnB])
		mountToBody(tipB)

		dispatchPointer(elB, "pointerdown", {
			clientX: 50,
			clientY: 50,
			pointerType: "touch",
			pointerId: 2,
		})
		vi.advanceTimersByTime(450)
		expect(tipB.isOpen).toBe(true)

		dispatchPointer(elB, "pointerup", {
			clientX: 50,
			clientY: 50,
			pointerType: "touch",
			pointerId: 2,
		})
		expect(tipB.isOpen).toBe(true)
		expect(getDocumentListenerCount("contextmenu")).toBe(baseline.contextmenu + 1)

		vi.advanceTimersByTime(400)
		expect(getDocumentListenerCount("contextmenu")).toBe(baseline.contextmenu)
		expect(getDocumentListenerCount("click")).toBe(baseline.click + 1)
		expect(tipB.isOpen).toBe(true)

		vi.advanceTimersByTime(1100)
		expect(tipB.isOpen).toBe(false)

		tipB.remove()
		expect(getDocumentListenerCount("click")).toBe(baseline.click)
	})

	it("supports interactive hover bridge with closeDelay", () => {
		vi.useFakeTimers()
		vi.setSystemTime(Date.now() + 1000)

		const btn = new BrButton({}, ["Info"])
		const btnEl = btn.element() as unknown as MockElement
		const tooltip = new BrTooltip({
			content: "Interactive text",
			openDelay: 0,
			interactive: true,
		}, [btn])
		mountToBody(tooltip)

		dispatchPointer(btnEl, "pointerover", { clientX: 100, clientY: 100 })
		expect(tooltip.isOpen).toBe(true)

		const tipEl = findTooltipElements()[0]!
		expect(tipEl.getAttribute(BrTooltip.Attributes.Interactive)).toBe("")

		// Leave trigger -> stays open during 100ms default closeDelay, then entering tooltip keeps it open
		dispatchPointer(btnEl, "pointerout", { relatedTarget: tipEl })
		vi.advanceTimersByTime(50)
		expect(tooltip.isOpen).toBe(true)

		tipEl.dispatchEvent({ type: "pointerenter", pointerType: "mouse" })
		vi.advanceTimersByTime(200)
		expect(tooltip.isOpen).toBe(true)

		// Leaving tooltip schedules close and hides after 100ms
		tipEl.dispatchEvent({ type: "pointerleave", pointerType: "mouse" })
		vi.advanceTimersByTime(100)
		expect(tooltip.isOpen).toBe(false)

		tooltip.remove()
	})

	it("dismisses on Escape without moving focus and respects closeOnClick", () => {
		const btn = new BrButton({}, ["Copy"])
		const btnEl = btn.element() as unknown as MockElement
		const closeOnClick = new State(false)
		const tooltip = new BrTooltip({
			content: "Copy",
			closeOnClick,
		}, [btn])
		mountToBody(tooltip)

		tooltip.show()
		expect(tooltip.isOpen).toBe(true)

		// closeOnClick=false keeps tooltip open when clicked
		btnEl.click()
		expect(tooltip.isOpen).toBe(true)

		// closeOnClick=true closes on click
		closeOnClick.set(true)
		btnEl.click()
		expect(tooltip.isOpen).toBe(false)

		// Escape closes active tooltip without calling blur/focus
		tooltip.show()
		expect(tooltip.isOpen).toBe(true)
		document.dispatchEvent({ type: "keydown", key: "Escape" } as unknown as Event)
		expect(tooltip.isOpen).toBe(false)
		expect(btnEl.blurCalls).toBe(0)

		tooltip.remove()
	})

	it("links ARIA token-safely across describedby, labelledby, and none", () => {
		const btn = new BrButton({
			attributes: { "aria-describedby": "existing-help" },
		}, ["Save"])
		const btnEl = btn.element() as unknown as MockElement
		const ariaMode = new State<"describedby" | "labelledby" | "none">("describedby")
		const tooltip = new BrTooltip({
			content: "Save file",
			ariaMode,
		}, [btn])
		mountToBody(tooltip)

		tooltip.show()
		const tipId = findTooltipElements()[0]!.getAttribute("id")!
		expect(btnEl.getAttribute("aria-describedby")).toBe(`existing-help ${tipId}`)

		tooltip.hide()
		expect(btnEl.getAttribute("aria-describedby")).toBe("existing-help")

		ariaMode.set("labelledby")
		tooltip.show()
		expect(btnEl.getAttribute("aria-describedby")).toBe("existing-help")
		expect(btnEl.getAttribute("aria-labelledby")).toBe(tipId)

		ariaMode.set("none")
		expect(btnEl.getAttribute("aria-labelledby")).toBeNull()
		expect(btnEl.getAttribute("aria-describedby")).toBe("existing-help")

		tooltip.remove()
	})

	it("handles disabled state, two-way open State, reactive trigger swap, and clean remove/reopen", () => {
		const open = new State(false)
		const disabled = new State(false)
		const trigger = new State<BrButton>(new BrButton({}, ["First"]))
		const tooltip = new BrTooltip({
			content: "Action hint",
			open,
			disabled,
		}, [trigger])
		mountToBody(tooltip)

		open.set(true)
		expect(tooltip.isOpen).toBe(true)

		// Disabling closes immediately and syncs open State
		disabled.set(true)
		expect(tooltip.isOpen).toBe(false)
		expect(open.value).toBe(false)

		open.set(true)
		expect(tooltip.isOpen).toBe(false)

		// Re-enabling and swapping trigger element attaches listeners to new trigger
		disabled.set(false)
		const secondBtn = new BrButton({}, ["Second"])
		const secondEl = secondBtn.element() as unknown as MockElement
		trigger.set(secondBtn)

		secondEl.focusVisible = true
		secondEl.dispatchEvent({ type: "focusin", bubbles: true })
		expect(tooltip.isOpen).toBe(true)
		expect(open.value).toBe(true)

		// Remove tears down popover and ARIA links cleanly, and reopen works
		const popRef = tooltip.popover!.popoverElement as unknown as MockElement
		tooltip.remove()
		expect(tooltip.isOpen).toBe(false)
		expect(popRef.removed).toBe(true)
		expect(secondEl.getAttribute("aria-describedby")).toBeNull()

		mountToBody(tooltip)
		tooltip.show()
		expect(tooltip.isOpen).toBe(true)
		expect(findTooltipElements().length).toBe(1)

		tooltip.remove()
	})

	it("renders rich icon content cleanly via BrTooltip", () => {
		const icon = new BrIcon(Info)
		const btn = new BrButton({}, ["Info"])
		const tooltip = new BrTooltip({
			content: [icon, " Details"],
		}, [btn])
		mountToBody(tooltip)

		tooltip.show()
		const tipEl = findTooltipElements()[0]!
		expect(tipEl.getAttribute(BrTooltip.Attributes.Rich)).toBe("")
		expect(tipEl.textContent).toBe(" Details")
		expect((icon.element() as unknown as MockElement).tagName).toBe("SVG")

		tooltip.remove()
	})

	it("mounts lazy tooltip inside custom container when provided", () => {
		const container = document.createElement("div")
		document.body.append(container)

		const btn = new BrButton({}, ["Fullscreen Hint"])
		const tooltip = new BrTooltip({
			content: "Mounted in container",
			container,
		}, [btn])
		container.append(...tooltip.nodes())

		tooltip.show()
		expect(findTooltipElements().length).toBe(0)
		const mockContainer = container as unknown as MockElement
		const mountedInContainer = mockContainer.children.filter(
			c => c instanceof MockElement && c.classList.contains(BrTooltip.Classes.Tooltip)
		) as MockElement[]
		expect(mountedInContainer.length).toBe(1)
		expect(mountedInContainer[0]!.textContent).toBe("Mounted in container")

		tooltip.remove()
	})

	it("delegates trigger events through shared document listeners without attaching to trigger elements", () => {
		const baseline = {
			pointerover: getDocumentListenerCount("pointerover"),
			pointerout : getDocumentListenerCount("pointerout"),
			focusin    : getDocumentListenerCount("focusin"),
			focusout   : getDocumentListenerCount("focusout"),
			pointerdown: getDocumentListenerCount("pointerdown"),
			click      : getDocumentListenerCount("click"),
			pointermove: getDocumentListenerCount("pointermove"),
		}

		const tooltips: BrTooltip[] = []
		const triggerEls: MockElement[] = []

		for (let i = 0; i < 20; i++) {
			const btn = new BrButton({}, [`Item ${i}`])
			const btnEl = btn.element() as unknown as MockElement
			const tip = new BrTooltip({ content: `Tip ${i}`, openDelay: 0 }, [btn])
			mountToBody(tip)
			tooltips.push(tip)
			triggerEls.push(btnEl)
		}

		// No trigger element receives any direct event listeners
		for (const el of triggerEls) {
			expect(el.eventListeners.size).toBe(0)
		}

		// Document receives exactly one shared listener per delegated event type, and no idle pointermove
		expect(getDocumentListenerCount("pointerover")).toBe(baseline.pointerover + 1)
		expect(getDocumentListenerCount("pointerout")).toBe(baseline.pointerout + 1)
		expect(getDocumentListenerCount("focusin")).toBe(baseline.focusin + 1)
		expect(getDocumentListenerCount("focusout")).toBe(baseline.focusout + 1)
		expect(getDocumentListenerCount("pointerdown")).toBe(baseline.pointerdown + 1)
		expect(getDocumentListenerCount("click")).toBe(baseline.click + 1)
		expect(getDocumentListenerCount("pointermove")).toBe(baseline.pointermove)

		// Hovering attaches the single shared pointermove listener; leaving detaches it
		const targetEl = triggerEls[5]!
		dispatchPointer(targetEl, "pointerover", { clientX: 120, clientY: 160 })
		expect(tooltips[5]!.isOpen).toBe(true)
		expect(getDocumentListenerCount("pointermove")).toBe(baseline.pointermove + 1)

		dispatchPointer(targetEl, "pointerout", { relatedTarget: document.body })
		expect(tooltips[5]!.isOpen).toBe(false)
		expect(getDocumentListenerCount("pointermove")).toBe(baseline.pointermove)

		// Removing all tooltips cleans up every shared document listener
		for (const tip of tooltips) {
			tip.remove()
		}

		expect(getDocumentListenerCount("pointerover")).toBe(baseline.pointerover)
		expect(getDocumentListenerCount("pointerout")).toBe(baseline.pointerout)
		expect(getDocumentListenerCount("focusin")).toBe(baseline.focusin)
		expect(getDocumentListenerCount("focusout")).toBe(baseline.focusout)
		expect(getDocumentListenerCount("pointerdown")).toBe(baseline.pointerdown)
		expect(getDocumentListenerCount("click")).toBe(baseline.click)
		expect(getDocumentListenerCount("pointermove")).toBe(baseline.pointermove)
	})

	it("ignores internal pointerover/pointerout transitions between descendant nodes of a trigger", () => {
		const icon = new BrElement("span", {}, ["*"])
		const label = new BrElement("span", {}, ["Action"])
		const wrapper = new BrElement("div", {}, [icon, label])
		const wrapperEl = wrapper.element() as unknown as MockElement
		const iconEl = icon.element() as unknown as MockElement
		const labelEl = label.element() as unknown as MockElement

		const tooltip = new BrTooltip({ content: "Action tip", openDelay: 0 }, [wrapper])
		mountToBody(tooltip)

		// Enter wrapper via icon child
		dispatchPointer(iconEl, "pointerover", { clientX: 100, clientY: 120, relatedTarget: document.body })
		expect(tooltip.isOpen).toBe(true)

		// Move from icon to sibling label inside the same wrapper -> must remain open
		dispatchPointer(iconEl, "pointerout", { relatedTarget: labelEl })
		dispatchPointer(labelEl, "pointerover", { clientX: 110, clientY: 120, relatedTarget: iconEl })
		expect(tooltip.isOpen).toBe(true)

		// Leave label to outside -> closes tooltip
		dispatchPointer(labelEl, "pointerout", { relatedTarget: document.body })
		expect(tooltip.isOpen).toBe(false)

		tooltip.remove()
		expect(wrapperEl.eventListeners.size).toBe(0)
	})

	it("automatically hides active tooltip before BrPopover or BrMenu opens without queueMicrotask", () => {
		const btn = new BrButton({}, ["More"])
		const btnEl = btn.element() as unknown as MockElement
		const menu = new BrMenu({}, [
			new BrMenuItem({}, ["Edit"]),
		])
		const popover = new BrPopover({}, ["Popover body"])
		const tooltip = new BrTooltip({
			content: "More actions",
			openDelay: 0,
			closeOnClick: false,
		}, [btn])

		mountToBody(tooltip)
		document.body.append(...menu.nodes())
		document.body.append(...popover.nodes())

		// Open tooltip via hover
		dispatchPointer(btnEl, "pointerover", { clientX: 50, clientY: 50 })
		expect(tooltip.isOpen).toBe(true)

		// Opening BrMenu directly hides tooltip first
		void menu.open({ anchor: btn })
		expect(tooltip.isOpen).toBe(false)
		expect(menu.isOpen).toBe(true)
		menu.close()

		// Open tooltip again and open BrPopover directly
		tooltip.show()
		expect(tooltip.isOpen).toBe(true)
		void popover.open({ anchor: btn })
		expect(tooltip.isOpen).toBe(false)
		expect(popover.isOpen).toBe(true)
		popover.close()

		tooltip.remove()
		menu.remove()
		popover.remove()
	})
})
