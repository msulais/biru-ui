import { beforeEach, describe, expect, it } from "vitest"
import type { StateData } from "../utils/state"
import type { BrPopoverAnchor, BrPopoverPosition } from "../components/popover"
import type { MockTextNode } from "./_mock-dom"
import { MockElement } from "./_mock-dom"
import { BrButton } from "../components/button"
import { BrComponent } from "../components/component"
import { BrText } from "../components/text"
import { BrPopover } from "../components/popover"
import { State } from "../utils/state"

function deferredPromise() {
	let resolve!: () => void
	const promise = new Promise<void>((res) => {
		resolve = res
	})
	return { promise, resolve }
}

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

function getCoords(el: MockElement) {
	return {
		x: el.style.getPropertyValue(BrPopover.CSSVars.X),
		y: el.style.getPropertyValue(BrPopover.CSSVars.Y),
		margin: el.style.getPropertyValue(BrPopover.CSSVars.Margin),
	}
}

function dispatchPointer(
	type: "pointermove" | "pointerdown",
	clientX: number,
	clientY: number
): void {
	const doc = document as unknown as {
		dispatchEvent: (ev: Record<string, unknown> & { type: string }) => boolean
	}
	doc.dispatchEvent({ type, clientX, clientY })
}

function dispatchWindowEvent(type: "resize" | "scroll", target?: unknown): void {
	const win = window as unknown as {
		dispatchEvent: (ev: Record<string, unknown> & { type: string }) => boolean
	}
	win.dispatchEvent(target === undefined ? { type } : { type, target })
}

describe("BrPopover", () => {
	beforeEach(() => {
		document.body.replaceChildren()
		setViewport(1024, 768)
		dispatchPointer("pointermove", 0, 0)
	})

	it("exports Classes, Mode, and Role constants", () => {
		expect(BrPopover.Classes.Popover).toBe("br:popover")
		expect(BrPopover.Mode.Auto).toBe("auto")
		expect(BrPopover.Mode.Manual).toBe("manual")
		expect(BrPopover.Mode.Hint).toBe("hint")
		expect(BrPopover.Role.Dialog).toBe("dialog")
		expect(BrPopover.Role.Menu).toBe("menu")
		expect(BrPopover.Role.Listbox).toBe("listbox")
		expect(BrPopover.Role.Tooltip).toBe("tooltip")
		expect(BrPopover.Role.Region).toBe("region")
		expect(BrPopover.Role.Status).toBe("status")
	})

	it("renders div with br:popover, popover=auto, and omitted unset attributes", () => {
		const popover = new BrPopover({}, [new BrText("Menu item")])
		const el = popover.element() as unknown as MockElement

		expect(el.tagName).toBe("DIV")
		expect(el.classList.contains("br:popover")).toBe(true)
		expect(el.getAttribute("popover")).toBe("auto")
		expect(el.getAttribute("id")).toBeNull()
		expect(el.getAttribute("role")).toBeNull()
		expect(el.getAttribute("aria-label")).toBeNull()
		expect(el.getAttribute("aria-labelledby")).toBeNull()
		expect(el.getAttribute("aria-describedby")).toBeNull()
		expect(popover.isOpen).toBe(false)
		expect(el.children.length).toBe(1)
		expect((el.children[0] as MockTextNode).nodeValue).toBe("Menu item")
	})

	it("applies static and reactive mode, id, role, and aria-* attributes", () => {
		type PopoverMode = (typeof BrPopover.Mode)[keyof typeof BrPopover.Mode]
		const mode = new State<PopoverMode | undefined>(BrPopover.Mode.Manual)
		const id = new State<string | undefined>("actions-popover")
		const role = new State<string | undefined>(BrPopover.Role.Menu)
		const ariaLabel = new State<string | undefined>("Actions menu")
		const ariaLabelledBy = new State<string | undefined>("actions-heading")
		const ariaDescribedBy = new State<string | undefined>("actions-desc")

		const popover = new BrPopover({
			mode,
			id,
			role,
			ariaLabel,
			ariaLabelledBy,
			ariaDescribedBy,
		}, [new BrText("Action")])
		const el = popover.element() as unknown as MockElement

		expect(el.getAttribute("popover")).toBe("manual")
		expect(el.getAttribute("id")).toBe("actions-popover")
		expect(el.getAttribute("role")).toBe("menu")
		expect(el.getAttribute("aria-label")).toBe("Actions menu")
		expect(el.getAttribute("aria-labelledby")).toBe("actions-heading")
		expect(el.getAttribute("aria-describedby")).toBe("actions-desc")

		mode.set(BrPopover.Mode.Hint)
		expect(el.getAttribute("popover")).toBe("hint")

		mode.set("invalid" as PopoverMode)
		expect(el.getAttribute("popover")).toBe("auto")

		mode.set(undefined)
		id.set(undefined)
		role.set("")
		ariaLabel.set(undefined)
		ariaLabelledBy.set(undefined)
		ariaDescribedBy.set(undefined)

		expect(el.getAttribute("popover")).toBe("auto")
		expect(el.getAttribute("id")).toBeNull()
		expect(el.getAttribute("role")).toBeNull()
		expect(el.getAttribute("aria-label")).toBeNull()
		expect(el.getAttribute("aria-labelledby")).toBeNull()
		expect(el.getAttribute("aria-describedby")).toBeNull()
	})

	it("supports imperative show(), hide(), and toggle() with optional source", () => {
		const trigger = new MockElement("button")
		const popover = new BrPopover({}, [new BrText("Details")])
		const el = popover.element() as unknown as MockElement
		document.body.append(el as unknown as Node)

		popover.show({ source: trigger as unknown as HTMLElement })
		expect(popover.isOpen).toBe(true)
		expect(el.popoverOpen).toBe(true)
		expect(el.lastPopoverSource).toBe(trigger)

		popover.hide()
		expect(popover.isOpen).toBe(false)
		expect(el.popoverOpen).toBe(false)

		expect(popover.toggle()).toBe(true)
		expect(popover.isOpen).toBe(true)
		expect(el.popoverOpen).toBe(true)

		expect(popover.toggle(true)).toBe(true)
		expect(popover.isOpen).toBe(true)

		expect(popover.toggle({ force: false })).toBe(false)
		expect(popover.isOpen).toBe(false)
		expect(el.popoverOpen).toBe(false)
	})

	it("two-way syncs reactive open state with methods and native toggle events", () => {
		const open = new State(false)
		const popover = new BrPopover({ open }, [new BrText("Sync")])
		const el = popover.element() as unknown as MockElement
		document.body.append(el as unknown as Node)

		expect(popover.isOpen).toBe(false)
		expect(el.popoverOpen).toBe(false)

		open.set(true)
		expect(popover.isOpen).toBe(true)
		expect(el.popoverOpen).toBe(true)

		// Simulate browser light-dismiss closing via native toggle event
		el.popoverOpen = false
		el.dispatchEvent({ type: "toggle", oldState: "open", newState: "closed" })
		expect(popover.isOpen).toBe(false)
		expect(open.value).toBe(false)

		popover.show()
		expect(open.value).toBe(true)
		expect(popover.isOpen).toBe(true)

		popover.toggle()
		expect(open.value).toBe(false)
		expect(popover.isOpen).toBe(false)

		popover.show()
		popover.hide()
		expect(open.value).toBe(false)
		expect(popover.isOpen).toBe(false)
	})

	it("defers showPopover() via microtask when created disconnected and open is true", async () => {
		const popover = new BrPopover({ open: true }, [new BrText("Deferred")])
		const el = popover.element() as unknown as MockElement

		expect(el.isConnected).toBe(false)
		expect(el.popoverOpen).toBe(false)
		expect(popover.isOpen).toBe(false)

		document.body.append(el as unknown as Node)
		await Promise.resolve()

		expect(el.popoverOpen).toBe(true)
		expect(popover.isOpen).toBe(true)
	})

	it("updates reactive children and cleans up listeners and subscriptions on remove()", () => {
		const label = new State("Initial")
		const open = new State(false)
		const role = new State<string | undefined>(BrPopover.Role.Tooltip)
		const child = new BrText(label)
		let childRemoved = false
		child.onRemove(() => {
			childRemoved = true
		})

		const list = new State<StateData<BrComponent<any>>[]>([child])
		const popover = new BrPopover({ open, role }, list)
		const el = popover.element() as unknown as MockElement
		document.body.append(el as unknown as Node)
		const textNode = el.children[0] as MockTextNode

		expect(textNode.nodeValue).toBe("Initial")
		label.set("Updated")
		expect(textNode.nodeValue).toBe("Updated")

		popover.show()
		expect(popover.isOpen).toBe(true)

		popover.remove()
		expect(el.removed).toBe(true)
		expect(childRemoved).toBe(true)
		expect(textNode.removed).toBe(true)
		expect(popover.isOpen).toBe(false)
		expect(el.eventListeners.get("toggle")?.size ?? 0).toBe(0)

		role.set(BrPopover.Role.Dialog)
		expect(el.getAttribute("role")).toBe("tooltip")

		open.set(true)
		expect(popover.isOpen).toBe(false)

		label.set("After remove")
		expect(textNode.nodeValue).toBe("Updated")
	})

	it("BrPopover.open() lazily mounts to body/container, cleans up on close, and reopens", async () => {
		let childCreates = 0
		let childRemoves = 0
		const label = new State("Lazy")
		const child = new BrComponent(() => {
			childCreates++
			return document.createElement("span")
		}, {
			onRemove: () => {
				childRemoves++
			},
		})
		const trigger = new MockElement("button")
		const popover = new BrPopover({}, [child, new BrText(label)])

		expect(childCreates).toBe(0)

		const firstPromise = BrPopover.open(popover, {
			source: trigger as unknown as HTMLElement,
		})
		const firstEl = popover.element() as unknown as MockElement

		expect(childCreates).toBe(1)
		expect(firstEl.parentNode).toBe(document.body)
		expect(firstEl.isConnected).toBe(true)
		expect(firstEl.lastPopoverSource).toBe(trigger)
		expect(popover.isOpen).toBe(true)

		popover.hide()
		await firstPromise

		expect(childRemoves).toBe(1)
		expect(firstEl.removed).toBe(true)
		expect(firstEl.isConnected).toBe(false)
		expect(document.body.children.length).toBe(0)

		// Reopen the same BrPopover instance into a custom container
		const container = new MockElement("section")
		document.body.append(container as unknown as Node)
		const secondPromise = BrPopover.open(popover, {
			container: container as unknown as ParentNode,
		})
		const secondEl = popover.element() as unknown as MockElement

		expect(secondEl).not.toBe(firstEl)
		expect(childCreates).toBe(2)
		expect(secondEl.parentNode).toBe(container)
		expect(popover.isOpen).toBe(true)

		popover.hide()
		await secondPromise

		expect(childRemoves).toBe(2)
		expect(secondEl.removed).toBe(true)
		expect(container.children.length).toBe(0)
	})

	it("BrPopover.open() keeps pre-mounted popovers in DOM and is idempotent while open", async () => {
		const popover = new BrPopover({}, [new BrText("Pre-mounted")])
		const el = popover.element() as unknown as MockElement
		document.body.append(el as unknown as Node)

		const p1 = BrPopover.open(popover)
		const p2 = BrPopover.open(popover)

		const body = document.body as unknown as MockElement
		expect(p2).toBe(p1)
		expect(body.children.filter(c => c === el).length).toBe(1)
		expect(popover.isOpen).toBe(true)

		popover.hide()
		await p1

		expect(el.removed).toBe(false)
		expect(el.isConnected).toBe(true)
		expect(el.parentNode).toBe(document.body)
	})

	it("BrPopover.open() waits for closing animations and cancels removal if reopened", async () => {
		const anim1 = deferredPromise()
		const popover = new BrPopover({}, [new BrText("Animated")])
		const p1 = BrPopover.open(popover)
		const el = popover.element() as unknown as MockElement

		el.animations = [{ finished: anim1.promise }]
		popover.hide()

		expect(popover.isOpen).toBe(false)
		expect(el.removed).toBe(false)
		expect(el.isConnected).toBe(true)

		// Reopen mid-animation: must resolve p1 and cancel removal of el
		el.animations = []
		const p2 = BrPopover.open(popover)
		await p1

		expect(el.removed).toBe(false)
		expect(el.isConnected).toBe(true)
		expect(popover.isOpen).toBe(true)

		anim1.resolve()
		await Promise.resolve()
		expect(el.removed).toBe(false)
		expect(popover.isOpen).toBe(true)

		popover.hide()
		await p2
		expect(el.removed).toBe(true)
		expect(el.isConnected).toBe(false)
	})

	it("BrPopover.open() settles if popover.remove() is called externally while open", async () => {
		const popover = new BrPopover({}, [new BrText("External")])
		const openPromise = BrPopover.open(popover)

		expect(popover.isOpen).toBe(true)
		popover.remove()

		await openPromise
		expect(popover.isOpen).toBe(false)
		expect(document.body.children.length).toBe(0)
	})

	it("exports Position (25 presets) and CSSVars constants", () => {
		expect(BrPopover.CSSVars.X).toBe("--br-popover-x")
		expect(BrPopover.CSSVars.Y).toBe("--br-popover-y")
		expect(BrPopover.CSSVars.Margin).toBe("--br-popover-margin")
		expect(Object.keys(BrPopover.Position).length).toBe(25)
		expect(BrPopover.Position.LeftTop).toBe("left-top")
		expect(BrPopover.Position.LeftCenterToBottom).toBe("left-center-to-bottom")
		expect(BrPopover.Position.LeftCenter).toBe("left-center")
		expect(BrPopover.Position.LeftCenterToTop).toBe("left-center-to-top")
		expect(BrPopover.Position.LeftBottom).toBe("left-bottom")
		expect(BrPopover.Position.RightTop).toBe("right-top")
		expect(BrPopover.Position.RightCenterToBottom).toBe("right-center-to-bottom")
		expect(BrPopover.Position.RightCenter).toBe("right-center")
		expect(BrPopover.Position.RightCenterToTop).toBe("right-center-to-top")
		expect(BrPopover.Position.RightBottom).toBe("right-bottom")
		expect(BrPopover.Position.CenterTopToRight).toBe("center-top-to-right")
		expect(BrPopover.Position.CenterTop).toBe("center-top")
		expect(BrPopover.Position.CenterTopToLeft).toBe("center-top-to-left")
		expect(BrPopover.Position.CenterBottomToRight).toBe("center-bottom-to-right")
		expect(BrPopover.Position.CenterBottom).toBe("center-bottom")
		expect(BrPopover.Position.CenterBottomToLeft).toBe("center-bottom-to-left")
		expect(BrPopover.Position.CenterCenterLeftTop).toBe("center-center-left-top")
		expect(BrPopover.Position.CenterCenterLeft).toBe("center-center-left")
		expect(BrPopover.Position.CenterCenterLeftBottom).toBe("center-center-left-bottom")
		expect(BrPopover.Position.CenterCenterTop).toBe("center-center-top")
		expect(BrPopover.Position.CenterCenter).toBe("center-center")
		expect(BrPopover.Position.CenterCenterBottom).toBe("center-center-bottom")
		expect(BrPopover.Position.CenterCenterRightTop).toBe("center-center-right-top")
		expect(BrPopover.Position.CenterCenterRight).toBe("center-center-right")
		expect(BrPopover.Position.CenterCenterRightBottom).toBe("center-center-right-bottom")
	})

	it("anchors to raw Element and BrComponent via show(), toggle(), open(), and constructor", async () => {
		const rawAnchor = new MockElement("button")
		setRect(rawAnchor, 400, 300, 100, 40)

		const popover = new BrPopover({}, [new BrText("Anchored")])
		const el = popover.element() as unknown as MockElement
		setRect(el, 0, 0, 200, 100)
		document.body.append(el as unknown as Node)

		popover.show({ anchor: rawAnchor as unknown as Element })
		expect(getCoords(el)).toEqual({ x: "350px", y: "348px", margin: "" })
		expect(el.lastPopoverSource).toBe(rawAnchor)

		popover.hide()
		setRect(rawAnchor, 200, 150, 80, 30)
		popover.show({ source: rawAnchor as unknown as HTMLElement })
		expect(getCoords(el)).toEqual({ x: "140px", y: "188px", margin: "" })

		popover.hide()
		setRect(rawAnchor, 300, 200, 60, 20)
		expect(popover.toggle({ anchor: rawAnchor as unknown as Element })).toBe(true)
		expect(getCoords(el)).toEqual({ x: "230px", y: "228px", margin: "" })

		const btn = new BrButton({}, [new BrText("Btn")])
		const btnEl = btn.element() as unknown as MockElement
		setRect(btnEl, 500, 250, 120, 40)

		const ctorPopover = new BrPopover({ anchor: btn }, [new BrText("Ctor")])
		const ctorEl = ctorPopover.element() as unknown as MockElement
		setRect(ctorEl, 0, 0, 160, 80)
		const openPromise = BrPopover.open(ctorPopover)
		expect(getCoords(ctorEl)).toEqual({ x: "480px", y: "298px", margin: "" })

		ctorPopover.hide()
		await openPromise

		const lazyPopover = new BrPopover({}, [new BrText("Lazy")])
		const lazyEl = lazyPopover.element() as unknown as MockElement
		setRect(lazyEl, 0, 0, 100, 50)
		const p2 = BrPopover.open(lazyPopover, { anchor: btn })
		expect(getCoords(lazyEl)).toEqual({ x: "510px", y: "298px", margin: "" })
		lazyPopover.hide()
		await p2
	})

	it("anchors to native popovertarget invoker via beforetoggle and toggle source", async () => {
		const invoker = new MockElement("button")
		setRect(invoker, 200, 100, 80, 32)

		const popover = new BrPopover({ id: "native-pop" }, [new BrText("Native")])
		const el = popover.element() as unknown as MockElement
		setRect(el, 0, 0, 200, 100)
		document.body.append(el as unknown as Node)

		// Simulate native invoker: beforetoggle fires before :popover-open entry
		el.dispatchEvent({
			type: "beforetoggle",
			oldState: "closed",
			newState: "open",
			source: invoker,
		})
		el.popoverOpen = true
		await Promise.resolve()

		expect(popover.isOpen).toBe(true)
		expect(getCoords(el)).toEqual({ x: "140px", y: "140px", margin: "" })

		el.dispatchEvent({
			type: "toggle",
			oldState: "closed",
			newState: "open",
			source: invoker,
		})
		expect(popover.isOpen).toBe(true)
		expect(getCoords(el)).toEqual({ x: "140px", y: "140px", margin: "" })

		el.popoverOpen = false
		el.dispatchEvent({
			type: "toggle",
			oldState: "open",
			newState: "closed",
			source: null,
		})
		expect(popover.isOpen).toBe(false)

		const invoker2 = new MockElement("button")
		setRect(invoker2, 420, 220, 100, 40)
		el.showPopover({ source: invoker2 })
		expect(popover.isOpen).toBe(true)
		expect(getCoords(el)).toEqual({ x: "370px", y: "268px", margin: "" })
	})

	it("falls back to snapshotted pointer position when no anchor is provided", () => {
		const popover = new BrPopover({}, [new BrText("Pointer")])
		const el = popover.element() as unknown as MockElement
		setRect(el, 0, 0, 200, 100)
		document.body.append(el as unknown as Node)

		dispatchPointer("pointermove", 200, 150)
		popover.show()
		expect(getCoords(el)).toEqual({ x: "100px", y: "158px", margin: "" })

		// Moving pointer while open must not move the popover
		dispatchPointer("pointermove", 800, 600)
		popover.reposition()
		expect(getCoords(el)).toEqual({ x: "100px", y: "158px", margin: "" })

		popover.hide()
		dispatchPointer("pointerdown", 500, 260)
		popover.show()
		expect(getCoords(el)).toEqual({ x: "400px", y: "268px", margin: "" })
	})

	it("supports custom explicit pointer coordinate and per-open overrides", () => {
		const anchor = new MockElement("button")
		setRect(anchor, 400, 300, 100, 40)

		const popover = new BrPopover({
			anchor: anchor as unknown as Element,
			pointer: { x: 150, y: 120 },
		}, [new BrText("Custom pointer")])
		const el = popover.element() as unknown as MockElement
		setRect(el, 0, 0, 200, 100)
		document.body.append(el as unknown as Node)

		// Constructor anchor takes precedence over constructor pointer
		popover.show()
		expect(getCoords(el)).toEqual({ x: "350px", y: "348px", margin: "" })

		// Per-open pointer overrides constructor anchor
		popover.hide()
		popover.show({ pointer: { x: 250, y: 200 } })
		expect(getCoords(el)).toEqual({ x: "150px", y: "208px", margin: "" })

		const ptrOnly = new BrPopover({
			pointer: { x: 300, y: 180 },
		}, [new BrText("Ptr only")])
		const ptrEl = ptrOnly.element() as unknown as MockElement
		setRect(ptrEl, 0, 0, 120, 60)
		document.body.append(ptrEl as unknown as Node)
		ptrOnly.show()
		expect(getCoords(ptrEl)).toEqual({ x: "240px", y: "188px", margin: "" })
	})

	it("computes all 25 Position presets and falls back for invalid positions", () => {
		const anchor = new MockElement("button")
		setRect(anchor, 400, 300, 100, 40)

		const popover = new BrPopover({
			anchor: anchor as unknown as Element,
			gap: 8,
			padding: 4,
		}, [new BrText("Grid")])
		const el = popover.element() as unknown as MockElement
		setRect(el, 0, 0, 200, 100)
		document.body.append(el as unknown as Node)
		popover.show()

		const cases: [BrPopoverPosition, number, number][] = [
			[BrPopover.Position.LeftTop, 192, 192],
			[BrPopover.Position.LeftCenterToBottom, 192, 296],
			[BrPopover.Position.LeftCenter, 192, 270],
			[BrPopover.Position.LeftCenterToTop, 192, 244],
			[BrPopover.Position.LeftBottom, 192, 348],
			[BrPopover.Position.CenterTopToRight, 396, 192],
			[BrPopover.Position.CenterCenterLeftTop, 396, 296],
			[BrPopover.Position.CenterCenterLeft, 396, 270],
			[BrPopover.Position.CenterCenterLeftBottom, 396, 244],
			[BrPopover.Position.CenterBottomToRight, 396, 348],
			[BrPopover.Position.CenterTop, 350, 192],
			[BrPopover.Position.CenterCenterTop, 350, 296],
			[BrPopover.Position.CenterCenter, 350, 270],
			[BrPopover.Position.CenterCenterBottom, 350, 244],
			[BrPopover.Position.CenterBottom, 350, 348],
			[BrPopover.Position.CenterTopToLeft, 304, 192],
			[BrPopover.Position.CenterCenterRightTop, 304, 296],
			[BrPopover.Position.CenterCenterRight, 304, 270],
			[BrPopover.Position.CenterCenterRightBottom, 304, 244],
			[BrPopover.Position.CenterBottomToLeft, 304, 348],
			[BrPopover.Position.RightTop, 508, 192],
			[BrPopover.Position.RightCenterToBottom, 508, 296],
			[BrPopover.Position.RightCenter, 508, 270],
			[BrPopover.Position.RightCenterToTop, 508, 244],
			[BrPopover.Position.RightBottom, 508, 348],
		]

		for (const [position, expectedX, expectedY] of cases) {
			popover.show({ position })
			expect(getCoords(el)).toEqual({
				x: `${expectedX}px`,
				y: `${expectedY}px`,
				margin: "",
			})
		}

		popover.show({ position: "not-a-position" as BrPopoverPosition })
		expect(getCoords(el)).toEqual({ x: "350px", y: "348px", margin: "" })
	})

	it("applies custom gap, padding, and margin and normalizes invalid numbers", () => {
		const anchor = new MockElement("button")
		setRect(anchor, 400, 300, 100, 40)

		const popover = new BrPopover({
			anchor: anchor as unknown as Element,
			position: BrPopover.Position.CenterBottomToRight,
			gap: 12,
			padding: 6,
			margin: 16,
		}, [new BrText("Spacing")])
		const el = popover.element() as unknown as MockElement
		setRect(el, 0, 0, 200, 100)
		document.body.append(el as unknown as Node)

		popover.show()
		expect(getCoords(el)).toEqual({ x: "394px", y: "352px", margin: "16px" })

		// Explicit 0 values are respected; default margin clears inline CSS variable
		popover.show({ gap: 0, padding: 0, margin: 8 })
		expect(getCoords(el)).toEqual({ x: "400px", y: "340px", margin: "" })

		// Invalid numeric options fall back to defaults (gap=8, padding=0, margin=8)
		popover.show({ gap: -4, padding: Number.NaN, margin: Number.POSITIVE_INFINITY })
		expect(getCoords(el)).toEqual({ x: "400px", y: "348px", margin: "" })
	})

	it("flips across opposite edges on overflow and clamps oversized popovers to viewport", () => {
		const anchor = new MockElement("button")
		const popover = new BrPopover({
			anchor: anchor as unknown as Element,
		}, [new BrText("Flip")])
		const el = popover.element() as unknown as MockElement
		setRect(el, 0, 0, 200, 100)
		document.body.append(el as unknown as Node)

		// Bottom overflow -> flips above
		setRect(anchor, 400, 700, 100, 40)
		popover.show({ position: BrPopover.Position.CenterBottom })
		expect(getCoords(el)).toEqual({ x: "350px", y: "592px", margin: "" })

		// Top overflow -> flips below
		setRect(anchor, 400, 20, 100, 40)
		popover.show({ position: BrPopover.Position.CenterTop })
		expect(getCoords(el)).toEqual({ x: "350px", y: "68px", margin: "" })

		// Left overflow -> flips right
		setRect(anchor, 20, 300, 100, 40)
		popover.show({ position: BrPopover.Position.LeftCenter })
		expect(getCoords(el)).toEqual({ x: "128px", y: "270px", margin: "" })

		// Right overflow -> flips left
		setRect(anchor, 900, 300, 100, 40)
		popover.show({ position: BrPopover.Position.RightCenter })
		expect(getCoords(el)).toEqual({ x: "692px", y: "270px", margin: "" })

		// Edge-aligned flip (center-bottom-to-right overflowing right edge)
		setRect(anchor, 900, 300, 80, 40)
		popover.show({ position: BrPopover.Position.CenterBottomToRight, padding: 4 })
		expect(getCoords(el)).toEqual({ x: "784px", y: "348px", margin: "" })

		// Popover larger than viewport clamps cleanly to [margin, margin]
		setViewport(300, 200)
		setRect(el, 0, 0, 400, 300)
		setRect(anchor, 140, 90, 20, 20)
		popover.show({ position: BrPopover.Position.CenterBottom, padding: 0 })
		expect(getCoords(el)).toEqual({ x: "8px", y: "8px", margin: "" })
	})

	it("repositions reactively on positioning State and children changes while open", () => {
		const a1 = new MockElement("button")
		const a2 = new MockElement("button")
		setRect(a1, 200, 200, 100, 40)
		setRect(a2, 600, 200, 100, 40)

		const anchor = new State<BrPopoverAnchor | undefined>(a1 as unknown as Element)
		const pointer = new State<{ x: number, y: number } | undefined>(undefined)
		const position = new State<BrPopoverPosition>(BrPopover.Position.CenterBottom)
		const gap = new State(8)
		const padding = new State(0)
		const margin = new State(8)
		const children = new State<StateData<BrComponent<any>>[]>([new BrText("One")])

		const popover = new BrPopover({
			anchor,
			pointer,
			position,
			gap,
			padding,
			margin,
		}, children)
		const el = popover.element() as unknown as MockElement
		setRect(el, 0, 0, 200, 100)
		document.body.append(el as unknown as Node)

		popover.show()
		expect(getCoords(el)).toEqual({ x: "150px", y: "248px", margin: "" })

		anchor.set(a2 as unknown as Element)
		expect(getCoords(el)).toEqual({ x: "550px", y: "248px", margin: "" })

		position.set(BrPopover.Position.RightCenterToBottom)
		expect(getCoords(el)).toEqual({ x: "708px", y: "200px", margin: "" })

		gap.set(16)
		padding.set(4)
		margin.set(12)
		expect(getCoords(el)).toEqual({ x: "716px", y: "196px", margin: "12px" })

		// Simulate child growth triggering resize + reposition
		setRect(el, 0, 0, 240, 140)
		children.set([new BrText("Two"), new BrText("Lines")])
		expect(getCoords(el)).toEqual({ x: "716px", y: "196px", margin: "12px" })

		// Clearing anchor falls back to reactive pointer State
		anchor.set(undefined)
		pointer.set({ x: 300, y: 100 })
		expect(getCoords(el)).toEqual({ x: "316px", y: "96px", margin: "12px" })
	})

	it("re-anchors an already-open popover via show() and BrPopover.open()", async () => {
		const a1 = new MockElement("button")
		const a2 = new MockElement("button")
		setRect(a1, 100, 100, 80, 30)
		setRect(a2, 500, 300, 80, 30)

		const popover = new BrPopover({}, [new BrText("Re-anchor")])
		const el = popover.element() as unknown as MockElement
		setRect(el, 0, 0, 160, 80)

		const p1 = BrPopover.open(popover, { anchor: a1 as unknown as Element })
		expect(getCoords(el)).toEqual({ x: "60px", y: "138px", margin: "" })

		const p2 = BrPopover.open(popover, { anchor: a2 as unknown as Element })
		expect(p2).toBe(p1)
		expect(getCoords(el)).toEqual({ x: "460px", y: "338px", margin: "" })

		popover.show({ pointer: { x: 200, y: 200 } })
		expect(getCoords(el)).toEqual({ x: "120px", y: "208px", margin: "" })

		popover.hide()
		await p1
	})

	it("repositions on window resize and external scroll, ignoring internal scroll, and cleans up", () => {
		const anchor = new MockElement("button")
		setRect(anchor, 400, 300, 100, 40)

		const innerChild = new BrComponent(() => document.createElement("div"))
		const popover = new BrPopover({}, [innerChild])
		const el = popover.element() as unknown as MockElement
		const innerEl = innerChild.element() as unknown as MockElement
		setRect(el, 0, 0, 200, 100)
		document.body.append(el as unknown as Node)

		popover.show({ anchor: anchor as unknown as Element })
		expect(getCoords(el)).toEqual({ x: "350px", y: "348px", margin: "" })

		// Scroll inside popover or on popover itself should not trigger reposition
		setRect(anchor, 420, 320, 100, 40)
		dispatchWindowEvent("scroll", el)
		dispatchWindowEvent("scroll", innerEl)
		expect(getCoords(el)).toEqual({ x: "350px", y: "348px", margin: "" })

		// External scroll repositions
		dispatchWindowEvent("scroll", document.body)
		expect(getCoords(el)).toEqual({ x: "370px", y: "368px", margin: "" })

		// Resize near bottom triggers flip above
		setRect(anchor, 420, 420, 100, 40)
		setViewport(1024, 500)
		dispatchWindowEvent("resize")
		expect(getCoords(el)).toEqual({ x: "370px", y: "312px", margin: "" })

		const win = window as unknown as {
			eventListeners: Map<string, Set<EventListener>>
		}
		expect(win.eventListeners.get("resize")?.size).toBe(1)
		expect(win.eventListeners.get("scroll")?.size).toBe(1)

		popover.hide()
		expect(win.eventListeners.get("resize")?.size ?? 0).toBe(0)
		expect(win.eventListeners.get("scroll")?.size ?? 0).toBe(0)

		// Opening again then removing cleans up both window and element listeners
		popover.show({ anchor: anchor as unknown as Element })
		expect(win.eventListeners.get("resize")?.size).toBe(1)
		popover.remove()
		expect(win.eventListeners.get("resize")?.size ?? 0).toBe(0)
		expect(win.eventListeners.get("scroll")?.size ?? 0).toBe(0)
		expect(el.eventListeners.get("beforetoggle")?.size ?? 0).toBe(0)
		expect(el.eventListeners.get("toggle")?.size ?? 0).toBe(0)
	})

	it("preserves coordinates on hide() so closing animations fade out in place", () => {
		const anchor = new MockElement("button")
		setRect(anchor, 300, 200, 100, 40)

		const popover = new BrPopover({}, [new BrText("Fade")])
		const el = popover.element() as unknown as MockElement
		setRect(el, 0, 0, 160, 80)
		document.body.append(el as unknown as Node)

		popover.show({ anchor: anchor as unknown as Element })
		expect(getCoords(el)).toEqual({ x: "270px", y: "248px", margin: "" })

		popover.hide()
		expect(popover.isOpen).toBe(false)
		expect(getCoords(el)).toEqual({ x: "270px", y: "248px", margin: "" })
	})
})
