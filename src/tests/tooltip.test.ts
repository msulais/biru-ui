import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import type { ComponentChildren } from "../components/_utils"
import type { MockComment } from "./_mock-dom"
import { MockElement } from "./_mock-dom"
import { Info } from "../enums/icons.enum"
import { State } from "../utils/state"
import { BrButton } from "../components/button"
import { BrElement } from "../components/element"
import { BrIcon } from "../components/icon"
import { BrPopover } from "../components/popover"
import { BrTooltip } from "../components/tooltip"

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

		btnEl.dispatchEvent({ type: "pointerenter", clientX: 250, clientY: 320, pointerType: "mouse" })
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

		btnEl.dispatchEvent({ type: "pointerleave", pointerType: "mouse" })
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

		btnEl.dispatchEvent({ type: "pointerenter", clientX: 110, clientY: 310, pointerType: "mouse" })
		vi.advanceTimersByTime(450)

		expect(tooltip.isOpen).toBe(true)
		const tipEl = findTooltipElements()[0]!
		expect(tipEl.getAttribute(BrTooltip.Attributes.Target)).toBe("anchor")
		// CenterTop anchor positioning (MockElement default tip rect is 200x200):
		// x = 100 + 80/2 - 200/2 = 40, y = 300 - 200 - 8 = 92
		expect(tipEl.style.getPropertyValue(BrPopover.CSSVars.X)).toBe("40px")
		expect(tipEl.style.getPropertyValue(BrPopover.CSSVars.Y)).toBe("92px")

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

		btnEl.dispatchEvent({ type: "pointerenter", clientX: 200, clientY: 300, pointerType: "mouse" })
		const tipEl = findTooltipElements()[0]!
		expect(tipEl.style.getPropertyValue(BrPopover.CSSVars.X)).toBe("100px")
		expect(tipEl.style.getPropertyValue(BrPopover.CSSVars.Y)).toBe("84px")

		btnEl.dispatchEvent({ type: "pointermove", clientX: 260, clientY: 340, pointerType: "mouse" })
		expect(tipEl.style.getPropertyValue(BrPopover.CSSVars.X)).toBe("100px")

		follow.set(true)
		btnEl.dispatchEvent({ type: "pointermove", clientX: 260, clientY: 340, pointerType: "mouse" })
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
		wrapperEl.dispatchEvent({ type: "focusin", target: inputEl })
		expect(tooltip.isOpen).toBe(false)

		// Keyboard focus (:focus-visible) opens immediately using anchor positioning even in pointer mode
		inputEl.focusVisible = true
		wrapperEl.dispatchEvent({ type: "focusin", target: inputEl })
		expect(tooltip.isOpen).toBe(true)

		const tipEl = findTooltipElements()[0]!
		expect(tipEl.getAttribute(BrTooltip.Attributes.Target)).toBe("anchor")
		// CenterTop anchor: x = 120 + 50 - 100 = 70, y = 300 - 200 - 8 = 92
		expect(tipEl.style.getPropertyValue(BrPopover.CSSVars.X)).toBe("70px")
		expect(tipEl.style.getPropertyValue(BrPopover.CSSVars.Y)).toBe("92px")
		expect(inputEl.getAttribute("aria-describedby")).toBe(tipEl.getAttribute("id"))

		// Internal focus movement inside wrapper keeps tooltip open
		wrapperEl.dispatchEvent({ type: "focusout", relatedTarget: inputEl })
		expect(tooltip.isOpen).toBe(true)

		// Leaving wrapper closes tooltip and removes ARIA link
		wrapperEl.dispatchEvent({ type: "focusout", relatedTarget: document.body })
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

		elA.dispatchEvent({ type: "pointerenter", clientX: 50, clientY: 100, pointerType: "mouse" })
		vi.advanceTimersByTime(450)
		expect(tipA.isOpen).toBe(true)

		// Leave A and move to B within 100ms -> B must still wait the full 450ms openDelay
		elA.dispatchEvent({ type: "pointerleave", pointerType: "mouse" })
		expect(tipA.isOpen).toBe(false)

		vi.advanceTimersByTime(100)
		elB.dispatchEvent({ type: "pointerenter", clientX: 150, clientY: 100, pointerType: "mouse" })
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

	it("ignores touch pointer events", () => {
		const btn = new BrButton({}, ["Tap"])
		const btnEl = btn.element() as unknown as MockElement
		const tooltip = new BrTooltip({ content: "Tap hint", openDelay: 0 }, [btn])
		mountToBody(tooltip)

		btnEl.dispatchEvent({ type: "pointerenter", clientX: 100, clientY: 100, pointerType: "touch" })
		expect(tooltip.isOpen).toBe(false)

		tooltip.remove()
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

		btnEl.dispatchEvent({ type: "pointerenter", clientX: 100, clientY: 100, pointerType: "mouse" })
		expect(tooltip.isOpen).toBe(true)

		const tipEl = findTooltipElements()[0]!
		expect(tipEl.getAttribute(BrTooltip.Attributes.Interactive)).toBe("")

		// Leave trigger -> stays open during 100ms default closeDelay, then entering tooltip keeps it open
		btnEl.dispatchEvent({ type: "pointerleave", pointerType: "mouse" })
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
		btnEl.dispatchEvent({ type: "click" })
		expect(tooltip.isOpen).toBe(true)

		// closeOnClick=true closes on click
		closeOnClick.set(true)
		btnEl.dispatchEvent({ type: "click" })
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
		secondEl.dispatchEvent({ type: "focusin", target: secondEl })
		expect(tooltip.isOpen).toBe(true)
		expect(open.value).toBe(true)

		// Remove tears down popover and ARIA links cleanly, and reopen works
		const popRef = tooltip.popover!.element() as unknown as MockElement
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
})
