import { compile } from "sass"
import { beforeEach, describe, expect, it } from "vitest"
import type { ComponentChildren } from "../components/_utils"
import type { BrPopoverAnchor, BrPopoverPosition } from "../components/popover/popover"
import type { MockTextNode } from "./_mock-dom"
import { MockElement } from "./_mock-dom"
import { BrButton } from "../components/button/button"
import { BrComponent } from "../components/component/component"
import { BrConfig } from "../components/config/config"
import { BrPopover } from "../components/popover/popover"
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

	it("renders only comment markers while closed and mounts div with br:popover on open", () => {
		const popover = new BrPopover({}, ["Menu item"])
		document.body.append(...(popover.nodes() as unknown as Node[]))

		expect(popover.popoverElement).toBeUndefined()
		expect(popover.isOpen).toBe(false)

		void popover.open()
		const el = popover.popoverElement as unknown as MockElement
		expect(el.tagName).toBe("DIV")
		expect(el.classList.contains("br:popover")).toBe(true)
		expect(el.getAttribute("popover")).toBe("auto")
		expect(el.getAttribute("id")).toBeNull()
		expect(el.getAttribute("role")).toBeNull()
		expect(el.getAttribute("aria-label")).toBeNull()
		expect(el.getAttribute("aria-labelledby")).toBeNull()
		expect(el.getAttribute("aria-describedby")).toBeNull()
		expect(popover.isOpen).toBe(true)
		expect(el.children.length).toBe(1)
		expect((el.children[0] as MockTextNode).nodeValue).toBe("Menu item")

		popover.close()
		expect(popover.popoverElement).toBeUndefined()
		popover.remove()
	})

	it("applies static and reactive mode, id, role, and aria-* attributes while open", () => {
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
		}, ["Action"])
		document.body.append(...(popover.nodes() as unknown as Node[]))
		void popover.open()
		const el = popover.popoverElement as unknown as MockElement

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

		popover.remove()
	})

	it("supports open(), close(), and toggle() with optional source", async () => {
		const trigger = new MockElement("button")
		const popover = new BrPopover({}, ["Details"])
		document.body.append(...(popover.nodes() as unknown as Node[]))

		const p = popover.open({ source: trigger as unknown as HTMLElement })
		const el = popover.popoverElement as unknown as MockElement
		expect(popover.isOpen).toBe(true)
		expect(el.popoverOpen).toBe(true)
		expect(el.lastPopoverSource).toBe(trigger)

		popover.close()
		await p
		expect(popover.isOpen).toBe(false)
		expect(el.popoverOpen).toBe(false)
		expect(popover.popoverElement).toBeUndefined()

		expect(popover.toggle()).toBe(true)
		expect(popover.isOpen).toBe(true)
		expect((popover.popoverElement as unknown as MockElement).popoverOpen).toBe(true)

		expect(popover.toggle(true)).toBe(true)
		expect(popover.isOpen).toBe(true)

		expect(popover.toggle({ force: false })).toBe(false)
		expect(popover.isOpen).toBe(false)
		expect(popover.popoverElement).toBeUndefined()

		popover.remove()
	})

	it("two-way syncs reactive open state with methods and native toggle events", () => {
		const open = new State(false)
		const popover = new BrPopover({ open }, ["Sync"])
		document.body.append(...(popover.nodes() as unknown as Node[]))

		expect(popover.isOpen).toBe(false)
		expect(popover.popoverElement).toBeUndefined()

		open.set(true)
		const el = popover.popoverElement as unknown as MockElement
		expect(popover.isOpen).toBe(true)
		expect(el.popoverOpen).toBe(true)

		// Simulate browser light-dismiss closing via native toggle event
		el.popoverOpen = false
		el.dispatchEvent({ type: "toggle", oldState: "open", newState: "closed" })
		expect(popover.isOpen).toBe(false)
		expect(open.value).toBe(false)
		expect(popover.popoverElement).toBeUndefined()

		void popover.open()
		expect(open.value).toBe(true)
		expect(popover.isOpen).toBe(true)

		popover.toggle()
		expect(open.value).toBe(false)
		expect(popover.isOpen).toBe(false)

		void popover.open()
		popover.close()
		expect(open.value).toBe(false)
		expect(popover.isOpen).toBe(false)

		popover.remove()
	})

	it("defers showPopover() via microtask when created disconnected and open is true", async () => {
		const popover = new BrPopover({ open: true }, ["Deferred"])
		const nodes = popover.nodes()
		const el = popover.popoverElement as unknown as MockElement

		expect(el.isConnected).toBe(false)
		expect(el.popoverOpen).toBe(false)
		expect(popover.isOpen).toBe(false)

		document.body.append(...(nodes as unknown as Node[]))
		await Promise.resolve()

		expect(el.popoverOpen).toBe(true)
		expect(popover.isOpen).toBe(true)
		popover.remove()
	})

	it("updates reactive children and cleans up listeners and subscriptions on remove()", () => {
		const label = new State("Initial")
		const open = new State(false)
		const role = new State<string | undefined>(BrPopover.Role.Tooltip)
		const child = new BrComponent(() => document.createTextNode(label.value), {
			effect: (ref) => {
				ref.nodeValue = label.value
			},
		})
		let childRemoved = false
		child.onRemove(() => {
			childRemoved = true
		})

		const list = new State<ComponentChildren>([child])
		const popover = new BrPopover({ open, role }, list)
		document.body.append(...(popover.nodes() as unknown as Node[]))

		void popover.open()
		const el = popover.popoverElement as unknown as MockElement
		const textNode = el.children[0] as MockTextNode

		expect(textNode.nodeValue).toBe("Initial")
		label.set("Updated")
		expect(textNode.nodeValue).toBe("Updated")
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

	it("popover.open() lazily mounts children, cleans up on close, and reopens", async () => {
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
		const popover = new BrPopover({}, [child, label])
		document.body.append(...(popover.nodes() as unknown as Node[]))

		expect(childCreates).toBe(0)
		expect(popover.popoverElement).toBeUndefined()

		const firstPromise = popover.open({
			source: trigger as unknown as HTMLElement,
		})
		const firstEl = popover.popoverElement as unknown as MockElement

		expect(childCreates).toBe(1)
		expect(firstEl.parentNode).toBe(document.body)
		expect(firstEl.isConnected).toBe(true)
		expect(firstEl.lastPopoverSource).toBe(trigger)
		expect(popover.isOpen).toBe(true)

		popover.close()
		await firstPromise

		expect(childRemoves).toBe(1)
		expect(firstEl.removed).toBe(true)
		expect(firstEl.isConnected).toBe(false)
		expect(popover.popoverElement).toBeUndefined()

		const secondPromise = popover.open()
		const secondEl = popover.popoverElement as unknown as MockElement

		expect(secondEl).not.toBe(firstEl)
		expect(childCreates).toBe(2)
		expect(popover.isOpen).toBe(true)

		popover.close()
		await secondPromise

		expect(childRemoves).toBe(2)
		expect(secondEl.removed).toBe(true)
		popover.remove()
	})

	it("popover.open() is idempotent while open", async () => {
		const popover = new BrPopover({}, ["Idempotent"])
		document.body.append(...(popover.nodes() as unknown as Node[]))

		const p1 = popover.open()
		const p2 = popover.open()
		const el = popover.popoverElement as unknown as MockElement

		const body = document.body as unknown as MockElement
		expect(p2).toBe(p1)
		expect(body.children.filter(c => c === el).length).toBe(1)
		expect(popover.isOpen).toBe(true)

		popover.close()
		await p1
		popover.remove()
	})

	it("popover.open() waits for closing animations and handles reopening mid-animation", async () => {
		const anim1 = deferredPromise()
		const popover = new BrPopover({}, ["Animated"])
		document.body.append(...(popover.nodes() as unknown as Node[]))

		const p1 = popover.open()
		const el1 = popover.popoverElement as unknown as MockElement

		el1.animations = [{ finished: anim1.promise }]
		popover.close()

		expect(popover.isOpen).toBe(false)
		expect(el1.removed).toBe(false)
		expect(el1.isConnected).toBe(true)

		const p2 = popover.open()
		await p1
		const el2 = popover.popoverElement as unknown as MockElement
		expect(el2.isConnected).toBe(true)
		expect(popover.isOpen).toBe(true)

		anim1.resolve()
		await Promise.resolve()
		expect(el2.removed).toBe(false)
		expect(popover.isOpen).toBe(true)

		popover.close()
		await p2
		expect(el2.removed).toBe(true)
		expect(el2.isConnected).toBe(false)
		popover.remove()
	})

	it("popover.open() settles if popover.remove() is called externally while open", async () => {
		const popover = new BrPopover({}, ["External"])
		document.body.append(...(popover.nodes() as unknown as Node[]))
		const openPromise = popover.open()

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
		expect(BrPopover.CSSVars.MinWidth).toBe("--br-popover-min-width")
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

	it("anchors to raw Element and BrComponent via open(), toggle(), and constructor", async () => {
		const rawAnchor = new MockElement("button")
		setRect(rawAnchor, 400, 300, 100, 40)

		const popover = new BrPopover({
			onCreate: (ref) => setRect(ref as unknown as MockElement, 0, 0, 200, 100),
		}, ["Anchored"])
		document.body.append(...(popover.nodes() as unknown as Node[]))

		void popover.open({ anchor: rawAnchor as unknown as Element })
		let el = popover.popoverElement as unknown as MockElement
		expect(getCoords(el)).toEqual({ x: "350px", y: "348px", margin: "" })
		expect(el.lastPopoverSource).toBe(rawAnchor)

		popover.close()
		setRect(rawAnchor, 200, 150, 80, 30)
		void popover.open({ source: rawAnchor as unknown as HTMLElement })
		el = popover.popoverElement as unknown as MockElement
		expect(getCoords(el)).toEqual({ x: "140px", y: "188px", margin: "" })

		popover.close()
		setRect(rawAnchor, 300, 200, 60, 20)
		expect(popover.toggle({ anchor: rawAnchor as unknown as Element })).toBe(true)
		el = popover.popoverElement as unknown as MockElement
		expect(getCoords(el)).toEqual({ x: "230px", y: "228px", margin: "" })
		popover.remove()

		const btn = new BrButton({}, ["Btn"])
		const btnEl = btn.element() as unknown as MockElement
		setRect(btnEl, 500, 250, 120, 40)

		const ctorPopover = new BrPopover({
			anchor: btn,
			onCreate: (ref) => setRect(ref as unknown as MockElement, 0, 0, 160, 80),
		}, ["Ctor"])
		document.body.append(...(ctorPopover.nodes() as unknown as Node[]))
		const openPromise = ctorPopover.open()
		const ctorEl = ctorPopover.popoverElement as unknown as MockElement
		expect(getCoords(ctorEl)).toEqual({ x: "480px", y: "298px", margin: "" })

		ctorPopover.close()
		await openPromise
		ctorPopover.remove()

		const lazyPopover = new BrPopover({
			onCreate: (ref) => setRect(ref as unknown as MockElement, 0, 0, 100, 50),
		}, ["Lazy"])
		document.body.append(...(lazyPopover.nodes() as unknown as Node[]))
		const p2 = lazyPopover.open({ anchor: btn })
		const lazyEl = lazyPopover.popoverElement as unknown as MockElement
		expect(getCoords(lazyEl)).toEqual({ x: "510px", y: "298px", margin: "" })
		lazyPopover.close()
		await p2
		lazyPopover.remove()
	})

	it("falls back to snapshotted pointer position when no anchor is provided", () => {
		const popover = new BrPopover({
			onCreate: (ref) => setRect(ref as unknown as MockElement, 0, 0, 200, 100),
		}, ["Pointer"])
		document.body.append(...(popover.nodes() as unknown as Node[]))

		dispatchPointer("pointermove", 200, 150)
		void popover.open()
		let el = popover.popoverElement as unknown as MockElement
		expect(getCoords(el)).toEqual({ x: "100px", y: "158px", margin: "" })

		// Moving pointer while open must not move the popover
		dispatchPointer("pointermove", 800, 600)
		popover.reposition()
		expect(getCoords(el)).toEqual({ x: "100px", y: "158px", margin: "" })

		popover.close()
		dispatchPointer("pointerdown", 500, 260)
		void popover.open()
		el = popover.popoverElement as unknown as MockElement
		expect(getCoords(el)).toEqual({ x: "400px", y: "268px", margin: "" })
		popover.remove()
	})

	it("supports custom explicit pointer coordinate and per-open overrides", () => {
		const anchor = new MockElement("button")
		setRect(anchor, 400, 300, 100, 40)

		const popover = new BrPopover({
			anchor: anchor as unknown as Element,
			pointer: { x: 150, y: 120 },
			onCreate: (ref) => setRect(ref as unknown as MockElement, 0, 0, 200, 100),
		}, ["Custom pointer"])
		document.body.append(...(popover.nodes() as unknown as Node[]))

		// Constructor anchor takes precedence over constructor pointer
		void popover.open()
		expect(getCoords(popover.popoverElement as unknown as MockElement))
			.toEqual({ x: "350px", y: "348px", margin: "" })

		// Per-open pointer overrides constructor anchor
		popover.close()
		void popover.open({ pointer: { x: 250, y: 200 } })
		expect(getCoords(popover.popoverElement as unknown as MockElement))
			.toEqual({ x: "150px", y: "208px", margin: "" })
		popover.remove()

		const ptrOnly = new BrPopover({
			pointer: { x: 300, y: 180 },
			onCreate: (ref) => setRect(ref as unknown as MockElement, 0, 0, 120, 60),
		}, ["Ptr only"])
		document.body.append(...(ptrOnly.nodes() as unknown as Node[]))
		void ptrOnly.open()
		expect(getCoords(ptrOnly.popoverElement as unknown as MockElement))
			.toEqual({ x: "240px", y: "188px", margin: "" })
		ptrOnly.remove()
	})

	it("computes all 25 Position presets and falls back for invalid positions", () => {
		const anchor = new MockElement("button")
		setRect(anchor, 400, 300, 100, 40)

		const popover = new BrPopover({
			anchor: anchor as unknown as Element,
			gap: 8,
			padding: 4,
			onCreate: (ref) => setRect(ref as unknown as MockElement, 0, 0, 200, 100),
		}, ["Grid"])
		document.body.append(...(popover.nodes() as unknown as Node[]))
		void popover.open()
		const el = popover.popoverElement as unknown as MockElement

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
			void popover.open({ position })
			expect(getCoords(el)).toEqual({
				x: `${expectedX}px`,
				y: `${expectedY}px`,
				margin: "",
			})
		}

		void popover.open({ position: "not-a-position" as BrPopoverPosition })
		expect(getCoords(el)).toEqual({ x: "350px", y: "348px", margin: "" })
		popover.remove()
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
			onCreate: (ref) => setRect(ref as unknown as MockElement, 0, 0, 200, 100),
		}, ["Spacing"])
		document.body.append(...(popover.nodes() as unknown as Node[]))

		void popover.open()
		const el = popover.popoverElement as unknown as MockElement
		expect(getCoords(el)).toEqual({ x: "394px", y: "352px", margin: "16px" })

		// Explicit 0 values are respected; default margin clears inline CSS variable
		void popover.open({ gap: 0, padding: 0, margin: 8 })
		expect(getCoords(el)).toEqual({ x: "400px", y: "340px", margin: "" })

		// Invalid numeric options fall back to defaults (gap=8, padding=0, margin=8)
		void popover.open({ gap: -4, padding: Number.NaN, margin: Number.POSITIVE_INFINITY })
		expect(getCoords(el)).toEqual({ x: "400px", y: "348px", margin: "" })
		popover.remove()
	})

	it("flips across opposite edges on overflow and clamps oversized popovers to viewport", () => {
		const anchor = new MockElement("button")
		const popover = new BrPopover({
			anchor: anchor as unknown as Element,
			onCreate: (ref) => setRect(ref as unknown as MockElement, 0, 0, 200, 100),
		}, ["Flip"])
		document.body.append(...(popover.nodes() as unknown as Node[]))

		// Bottom overflow -> flips above
		setRect(anchor, 400, 700, 100, 40)
		void popover.open({ position: BrPopover.Position.CenterBottom })
		const el = popover.popoverElement as unknown as MockElement
		expect(getCoords(el)).toEqual({ x: "350px", y: "592px", margin: "" })

		// Top overflow -> flips below
		setRect(anchor, 400, 20, 100, 40)
		void popover.open({ position: BrPopover.Position.CenterTop })
		expect(getCoords(el)).toEqual({ x: "350px", y: "68px", margin: "" })

		// Left overflow -> flips right
		setRect(anchor, 20, 300, 100, 40)
		void popover.open({ position: BrPopover.Position.LeftCenter })
		expect(getCoords(el)).toEqual({ x: "128px", y: "270px", margin: "" })

		// Right overflow -> flips left
		setRect(anchor, 900, 300, 100, 40)
		void popover.open({ position: BrPopover.Position.RightCenter })
		expect(getCoords(el)).toEqual({ x: "692px", y: "270px", margin: "" })

		// Edge-aligned flip (center-bottom-to-right overflowing right edge)
		setRect(anchor, 900, 300, 80, 40)
		void popover.open({ position: BrPopover.Position.CenterBottomToRight, padding: 4 })
		expect(getCoords(el)).toEqual({ x: "784px", y: "348px", margin: "" })

		// Popover larger than viewport clamps cleanly to [margin, margin]
		setViewport(300, 200)
		setRect(el, 0, 0, 400, 300)
		setRect(anchor, 140, 90, 20, 20)
		void popover.open({ position: BrPopover.Position.CenterBottom, padding: 0 })
		expect(getCoords(el)).toEqual({ x: "8px", y: "8px", margin: "" })
		popover.remove()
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
		const children = new State<ComponentChildren>(["One"])

		const popover = new BrPopover({
			anchor,
			pointer,
			position,
			gap,
			padding,
			margin,
			onCreate: (ref) => setRect(ref as unknown as MockElement, 0, 0, 200, 100),
		}, children)
		document.body.append(...(popover.nodes() as unknown as Node[]))

		void popover.open()
		const el = popover.popoverElement as unknown as MockElement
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
		children.set(["Two", "Lines"])
		expect(getCoords(el)).toEqual({ x: "716px", y: "196px", margin: "12px" })

		// Clearing anchor falls back to reactive pointer State
		anchor.set(undefined)
		pointer.set({ x: 300, y: 100 })
		expect(getCoords(el)).toEqual({ x: "316px", y: "96px", margin: "12px" })
		popover.remove()
	})

	it("re-anchors an already-open popover via open()", async () => {
		const a1 = new MockElement("button")
		const a2 = new MockElement("button")
		setRect(a1, 100, 100, 80, 30)
		setRect(a2, 500, 300, 80, 30)

		const popover = new BrPopover({
			onCreate: (ref) => setRect(ref as unknown as MockElement, 0, 0, 160, 80),
		}, ["Re-anchor"])
		document.body.append(...(popover.nodes() as unknown as Node[]))

		const p1 = popover.open({ anchor: a1 as unknown as Element })
		const el = popover.popoverElement as unknown as MockElement
		expect(getCoords(el)).toEqual({ x: "60px", y: "138px", margin: "" })

		const p2 = popover.open({ anchor: a2 as unknown as Element })
		expect(p2).toBe(p1)
		expect(getCoords(el)).toEqual({ x: "460px", y: "338px", margin: "" })

		void popover.open({ pointer: { x: 200, y: 200 } })
		expect(getCoords(el)).toEqual({ x: "120px", y: "208px", margin: "" })

		popover.close()
		await p1
		popover.remove()
	})

	it("repositions on window resize and external scroll, ignoring internal scroll, and cleans up", () => {
		const anchor = new MockElement("button")
		setRect(anchor, 400, 300, 100, 40)

		const innerChild = new BrComponent(() => document.createElement("div"))
		const popover = new BrPopover({
			onCreate: (ref) => setRect(ref as unknown as MockElement, 0, 0, 200, 100),
		}, [innerChild])
		document.body.append(...(popover.nodes() as unknown as Node[]))

		void popover.open({ anchor: anchor as unknown as Element })
		const el = popover.popoverElement as unknown as MockElement
		const innerEl = innerChild.element() as unknown as MockElement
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

		popover.close()
		expect(win.eventListeners.get("resize")?.size ?? 0).toBe(0)
		expect(win.eventListeners.get("scroll")?.size ?? 0).toBe(0)

		// Opening again then removing cleans up both window and element listeners
		void popover.open({ anchor: anchor as unknown as Element })
		const el2 = popover.popoverElement as unknown as MockElement
		expect(win.eventListeners.get("resize")?.size).toBe(1)
		popover.remove()
		expect(win.eventListeners.get("resize")?.size ?? 0).toBe(0)
		expect(win.eventListeners.get("scroll")?.size ?? 0).toBe(0)
		expect(el2.eventListeners.get("beforetoggle")?.size ?? 0).toBe(0)
		expect(el2.eventListeners.get("toggle")?.size ?? 0).toBe(0)
	})

	it("preserves coordinates on close() so closing animations fade out in place", async () => {
		const anim = deferredPromise()
		const anchor = new MockElement("button")
		setRect(anchor, 300, 200, 100, 40)

		const popover = new BrPopover({
			onCreate: (ref) => setRect(ref as unknown as MockElement, 0, 0, 160, 80),
		}, ["Fade"])
		document.body.append(...(popover.nodes() as unknown as Node[]))

		const p = popover.open({ anchor: anchor as unknown as Element })
		const el = popover.popoverElement as unknown as MockElement
		expect(getCoords(el)).toEqual({ x: "270px", y: "248px", margin: "" })

		el.animations = [{ finished: anim.promise }]
		popover.close()
		expect(popover.isOpen).toBe(false)
		expect(getCoords(el)).toEqual({ x: "270px", y: "248px", margin: "" })

		anim.resolve()
		await p
		popover.remove()
	})

	it("computes dynamic transform-origin and uniform scale for anchor, flip, pointer, and sizes", () => {
		const getTransform = (el: MockElement) => ({
			originX: el.style.getPropertyValue(BrPopover.CSSVars.OriginX),
			originY: el.style.getPropertyValue(BrPopover.CSSVars.OriginY),
			scale: el.style.getPropertyValue(BrPopover.CSSVars.Scale),
		})

		const anchor = new MockElement("button")
		setRect(anchor, 400, 300, 100, 40)

		const popover = new BrPopover({
			onCreate: (ref) => setRect(ref as unknown as MockElement, 0, 0, 200, 100),
		}, ["Content"])
		document.body.append(...(popover.nodes() as unknown as Node[]))

		// Positioned below anchor: origin clamps to top-center (100px, 0px)
		void popover.open({ anchor: anchor as unknown as Element })
		const el = popover.popoverElement as unknown as MockElement
		expect(getTransform(el)).toEqual({
			originX: "100px",
			originY: "0px",
			scale: "0.92",
		})

		// Flip above anchor: origin clamps to bottom-center (100px, 100px)
		setRect(anchor, 420, 420, 100, 40)
		setViewport(1024, 500)
		popover.reposition()
		expect(getTransform(el)).toEqual({
			originX: "100px",
			originY: "100px",
			scale: "0.92",
		})

		// Pointer target with tall popover: scale caps far-edge travel to 16px (0.98)
		setViewport(1024, 900)
		setRect(el, 0, 0, 240, 800)
		popover.close()
		void popover.open({
			pointer: { x: 100, y: 50 },
			position: BrPopover.Position.CenterBottomToRight,
		})
		const tallEl = popover.popoverElement as unknown as MockElement
		setRect(tallEl, 0, 0, 240, 800)
		popover.reposition()
		expect(getTransform(tallEl)).toEqual({
			originX: "0px",
			originY: "0px",
			scale: "0.98",
		})

		// Small popover hits 0.92 minimum scale floor
		setRect(tallEl, 0, 0, 80, 32)
		popover.reposition()
		expect(getTransform(tallEl).scale).toBe("0.92")

		// Zero-size popover falls back to 0.96
		setRect(tallEl, 0, 0, 0, 0)
		popover.reposition()
		expect(getTransform(tallEl).scale).toBe("0.96")

		popover.remove()
	})

	it("reverses or disables scale based on anchor comparison along the placement axis", () => {
		const getScale = (el: MockElement) => el.style.getPropertyValue(BrPopover.CSSVars.Scale)

		const anchor = new MockElement("button")
		setRect(anchor, 400, 300, 200, 60)

		const popover = new BrPopover({
			anchor: anchor as unknown as Element,
			onCreate: (ref) => setRect(ref as unknown as MockElement, 0, 0, 260, 40),
		}, ["Axis scale"])
		document.body.append(...(popover.nodes() as unknown as Node[]))

		// Vertical placement compares width: 260 > 200 -> usual scale (< 1), even though height is smaller
		void popover.open({ position: BrPopover.Position.CenterBottom })
		const el = popover.popoverElement as unknown as MockElement
		expect(getScale(el)).toBe("0.9385")

		// Vertical placement: popover width < anchor width (120 < 200) -> reversed scale (> 1)
		setRect(el, 0, 0, 120, 180)
		popover.reposition()
		expect(getScale(el)).toBe("1.08")

		// Vertical placement with large popover: reversed scale caps travel to 16px (1.02)
		setViewport(1024, 900)
		setRect(el, 0, 0, 120, 800)
		popover.reposition()
		expect(getScale(el)).toBe("1.02")

		// Vertical placement: same width (200 === 200) -> no scale transition (1)
		setRect(el, 0, 0, 200, 140)
		popover.reposition()
		expect(getScale(el)).toBe("1")

		// Vertical placement: sub-pixel rounding within 0.5px still counts as same size
		setRect(anchor, 400, 300, 199.6, 60)
		popover.reposition()
		expect(getScale(el)).toBe("1")

		// Horizontal placement compares height (anchor height = 60)
		setRect(anchor, 400, 300, 200, 60)

		// Horizontal: popover height > anchor height (120 > 60) -> usual scale (< 1), even though width is smaller
		setRect(el, 0, 0, 100, 120)
		void popover.open({ position: BrPopover.Position.RightCenter })
		expect(getScale(el)).toBe("0.92")

		// Horizontal: popover height < anchor height (36 < 60) -> reversed scale (> 1), even though width is larger
		setRect(el, 0, 0, 300, 36)
		void popover.open({ position: BrPopover.Position.LeftCenter })
		expect(getScale(el)).toBe("1.0533")

		// Horizontal: same height (60 === 60) -> no scale transition (1)
		setRect(el, 0, 0, 300, 60)
		void popover.open({ position: BrPopover.Position.RightCenterToBottom })
		expect(getScale(el)).toBe("1")

		// Horizontal: sub-pixel rounding within 1px still counts as same size
		setRect(anchor, 400, 300, 200, 60.4)
		popover.reposition()
		expect(getScale(el)).toBe("1")
		expect(el.getAttribute("br:ready")).toBe("")

		popover.remove()

		// Verify opening transitions stay disabled until br:ready commits computed scale & origin
		const scssUrl = new URL("../components/popover/popover.scss", import.meta.url)
		const scssPath = decodeURIComponent(scssUrl.pathname).replace(/^\/([A-Za-z]:)/, "$1")
		const { css } = compile(scssPath)
		expect(css).toContain("transition-property: none;")
		expect(css).toContain(":popover-open[br\\:ready]")
		expect(css).not.toContain("@starting-style")
	})

	it("positions an imperative BrPopover inside BrConfig synchronously on first open", async () => {
		const anchor = new BrButton({}, ["Open"])
		const config = new BrConfig({}, [anchor])
		const configEl = config.element() as unknown as MockElement
		document.body.append(configEl as unknown as Node)

		const anchorEl = anchor.element() as unknown as MockElement
		setRect(anchorEl, 400, 300, 100, 40)

		const popover = new BrPopover({
			onCreate: (ref) => setRect(ref as unknown as MockElement, 0, 0, 200, 100),
		}, ["Imperative"])

		const p = popover.open({ anchor })
		const el = popover.popoverElement as unknown as MockElement
		expect(popover.isOpen).toBe(true)
		expect(el.isConnected).toBe(true)
		expect(el.popoverOpen).toBe(true)
		expect(config.overlayHost).toBeDefined()
		expect(el.parentNode).toBe(config.overlayHost)
		expect(getCoords(el)).toEqual({ x: "350px", y: "348px", margin: "" })

		popover.close()
		await p
		config.remove()
	})

	it("avoids leaving coordinates at 0px when anchor measurement is unready and retries on rAF", () => {
		const frames: FrameRequestCallback[] = []
		const origRAF = globalThis.requestAnimationFrame
		globalThis.requestAnimationFrame = (cb) => {
			frames.push(cb)
			return frames.length
		}

		try {
			const anchor = new MockElement("button")
			setRect(anchor, 400, 300, 100, 40)

			const popover = new BrPopover({
				onCreate: (ref) => setRect(ref as unknown as MockElement, 0, 0, 200, 100),
			}, ["Retry"])
			document.body.append(...(popover.nodes() as unknown as Node[]))

			void popover.open({ anchor: anchor as unknown as Element })
			const el = popover.popoverElement as unknown as MockElement
			expect(getCoords(el)).toEqual({ x: "350px", y: "348px", margin: "" })

			// Simulate temporarily unready anchor rect during layout
			setRect(anchor, 0, 0, 0, 0)
			popover.reposition()
			expect(getCoords(el)).toEqual({ x: "350px", y: "348px", margin: "" })
			expect(frames.length).toBe(1)

			// Once layout completes, the scheduled rAF repositions to the new rect
			setRect(anchor, 200, 100, 100, 40)
			frames.shift()!(0)
			expect(getCoords(el)).toEqual({ x: "150px", y: "148px", margin: "" })

			popover.remove()
		}
		finally {
			if (origRAF === undefined) {
				delete (globalThis as { requestAnimationFrame?: unknown }).requestAnimationFrame
			}
			else {
				globalThis.requestAnimationFrame = origRAF
			}
		}
	})

	it("defaults matchAnchorWidth to false and matches anchor min-width on above, center, and bottom placements when enabled", () => {
		const anchor = new MockElement("button")
		setRect(anchor, 400, 300, 260, 40)

		// Default BrPopover leaves --br-popover-min-width unset
		const defaultOff = new BrPopover({
			anchor: anchor as unknown as Element,
			position: BrPopover.Position.CenterBottom,
			onCreate: (ref) => setRect(ref as unknown as MockElement, 0, 0, 160, 80),
		}, ["DefaultOff"])
		document.body.append(...(defaultOff.nodes() as unknown as Node[]))
		void defaultOff.open()
		expect(
			(defaultOff.popoverElement as unknown as MockElement)
				.style.getPropertyValue(BrPopover.CSSVars.MinWidth)
		).toBe("")
		defaultOff.remove()

		const matchAnchorWidth = new State<boolean>(true)
		const popover = new BrPopover({
			anchor: anchor as unknown as Element,
			matchAnchorWidth,
			onCreate: (ref) => setRect(ref as unknown as MockElement, 0, 0, 160, 80),
		}, ["Width"])
		document.body.append(...(popover.nodes() as unknown as Node[]))

		const verticalAndCenterPositions: BrPopoverPosition[] = [
			BrPopover.Position.CenterTopToRight,
			BrPopover.Position.CenterTop,
			BrPopover.Position.CenterTopToLeft,
			BrPopover.Position.CenterCenterLeftTop,
			BrPopover.Position.CenterCenterLeft,
			BrPopover.Position.CenterCenterLeftBottom,
			BrPopover.Position.CenterCenterTop,
			BrPopover.Position.CenterCenter,
			BrPopover.Position.CenterCenterBottom,
			BrPopover.Position.CenterCenterRightTop,
			BrPopover.Position.CenterCenterRight,
			BrPopover.Position.CenterCenterRightBottom,
			BrPopover.Position.CenterBottomToRight,
			BrPopover.Position.CenterBottom,
			BrPopover.Position.CenterBottomToLeft,
		]
		const sidePositions: BrPopoverPosition[] = [
			BrPopover.Position.LeftTop,
			BrPopover.Position.LeftCenterToBottom,
			BrPopover.Position.LeftCenter,
			BrPopover.Position.LeftCenterToTop,
			BrPopover.Position.LeftBottom,
			BrPopover.Position.RightTop,
			BrPopover.Position.RightCenterToBottom,
			BrPopover.Position.RightCenter,
			BrPopover.Position.RightCenterToTop,
			BrPopover.Position.RightBottom,
		]

		void popover.open()
		const el = popover.popoverElement as unknown as MockElement

		for (const position of verticalAndCenterPositions) {
			void popover.open({ position })
			expect(el.style.getPropertyValue(BrPopover.CSSVars.MinWidth)).toBe("260px")
		}

		for (const position of sidePositions) {
			void popover.open({ position })
			expect(el.style.getPropertyValue(BrPopover.CSSVars.MinWidth)).toBe("")
		}

		// Window resize updates --br-popover-min-width while open
		void popover.open({ position: BrPopover.Position.CenterBottom })
		expect(el.style.getPropertyValue(BrPopover.CSSVars.MinWidth)).toBe("260px")
		setRect(anchor, 400, 300, 320, 40)
		dispatchWindowEvent("resize")
		expect(el.style.getPropertyValue(BrPopover.CSSVars.MinWidth)).toBe("320px")

		// Reactive matchAnchorWidth State toggles --br-popover-min-width live
		matchAnchorWidth.set(false)
		expect(el.style.getPropertyValue(BrPopover.CSSVars.MinWidth)).toBe("")
		matchAnchorWidth.set(true)
		expect(el.style.getPropertyValue(BrPopover.CSSVars.MinWidth)).toBe("320px")

		// Per-open matchAnchorWidth override takes precedence
		void popover.open({ position: BrPopover.Position.CenterTop, matchAnchorWidth: false })
		expect(el.style.getPropertyValue(BrPopover.CSSVars.MinWidth)).toBe("")

		// Pointer-only opens clear --br-popover-min-width
		void popover.open({ pointer: { x: 200, y: 200 }, position: BrPopover.Position.CenterBottom })
		expect(el.style.getPropertyValue(BrPopover.CSSVars.MinWidth)).toBe("")

		popover.remove()

		// Scoped BrPopover.Default propagates matchAnchorWidth: true
		const defaultPopover = new BrPopover({
			anchor: anchor as unknown as Element,
			position: BrPopover.Position.CenterBottom,
			onCreate: (ref) => setRect(ref as unknown as MockElement, 0, 0, 160, 80),
		}, ["Default"])
		const scope = new BrPopover.Default({ matchAnchorWidth: true }, {}, [defaultPopover])
		document.body.append(...(scope.nodes() as unknown as Node[]))
		void defaultPopover.open()
		const defaultEl = defaultPopover.popoverElement as unknown as MockElement
		expect(defaultEl.style.getPropertyValue(BrPopover.CSSVars.MinWidth)).toBe("320px")
		scope.remove()
	})
})
