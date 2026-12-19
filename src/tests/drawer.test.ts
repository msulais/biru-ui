import { beforeEach, describe, expect, it } from "vitest"
import type { ComponentChildren } from "../components/_utils"
import type { BrDrawerSide } from "../components/drawer/drawer"
import type { MockTextNode } from "./_mock-dom"
import { MockElement } from "./_mock-dom"
import { BrComponent } from "../components/component/component"
import { BrDrawer } from "../components/drawer/drawer"
import { State } from "../utils/state"

function deferredPromise() {
	let resolve!: () => void
	const promise = new Promise<void>((res) => {
		resolve = res
	})
	return { promise, resolve }
}

describe("BrDrawer", () => {
	beforeEach(() => {
		document.body.replaceChildren()
	})

	it("exports Attributes, Classes, CSSVars, Side, and Role constants", () => {
		expect(BrDrawer.Attributes.Side).toBe("br:side")
		expect(BrDrawer.Classes.Drawer).toBe("br:drawer")
		expect(BrDrawer.CSSVars.Size).toBe("--br-drawer-size")
		expect(BrDrawer.Side.Left).toBe("left")
		expect(BrDrawer.Side.Right).toBe("right")
		expect(BrDrawer.Side.Top).toBe("top")
		expect(BrDrawer.Side.Bottom).toBe("bottom")
		expect(BrDrawer.Role.Dialog).toBe("dialog")
		expect(BrDrawer.Role.AlertDialog).toBe("alertdialog")
	})

	it("renders only comment markers while closed and mounts modal <dialog> on open", () => {
		const drawer = new BrDrawer({}, ["Navigation"])
		document.body.append(...(drawer.nodes() as unknown as Node[]))

		expect(drawer.drawerElement).toBeUndefined()
		expect(drawer.isOpen).toBe(false)
		expect(drawer.returnValue).toBe("")
		expect(drawer.side).toBe("left")

		void drawer.open()
		const el = drawer.drawerElement as unknown as MockElement
		expect(el.tagName).toBe("DIALOG")
		expect(el.classList.contains("br:drawer")).toBe(true)
		expect(el.getAttribute("aria-modal")).toBe("true")
		expect(el.getAttribute("br:side")).toBe("left")
		expect(el.getAttribute("id")).toBeNull()
		expect(el.getAttribute("role")).toBeNull()
		expect(el.getAttribute("aria-label")).toBeNull()
		expect(el.getAttribute("aria-labelledby")).toBeNull()
		expect(el.getAttribute("aria-describedby")).toBeNull()
		expect(drawer.isOpen).toBe(true)
		expect(el.children.length).toBe(1)
		const section = el.children[0] as MockElement
		expect(section.tagName).toBe("SECTION")
		expect(section.children.length).toBe(1)
		expect((section.children[0] as MockTextNode).nodeValue).toBe("Navigation")

		drawer.close()
		expect(drawer.drawerElement).toBeUndefined()
		drawer.remove()
	})

	it("applies static and reactive side, id, role, and aria-* attributes while open", () => {
		type DrawerRole = (typeof BrDrawer.Role)[keyof typeof BrDrawer.Role]
		const side = new State<BrDrawerSide | undefined>(BrDrawer.Side.Right)
		const id = new State<string | undefined>("nav-drawer")
		const role = new State<DrawerRole | undefined>(BrDrawer.Role.AlertDialog)
		const ariaLabel = new State<string | undefined>("Sidebar drawer")
		const ariaLabelledBy = new State<string | undefined>("drawer-title")
		const ariaDescribedBy = new State<string | undefined>("drawer-desc")

		const drawer = new BrDrawer({
			side,
			id,
			role,
			ariaLabel,
			ariaLabelledBy,
			ariaDescribedBy,
		}, ["Body"])
		document.body.append(...(drawer.nodes() as unknown as Node[]))
		void drawer.open()
		const el = drawer.drawerElement as unknown as MockElement

		expect(el.getAttribute("br:side")).toBe("right")
		expect(drawer.side).toBe("right")
		expect(el.getAttribute("id")).toBe("nav-drawer")
		expect(el.getAttribute("role")).toBe("alertdialog")
		expect(el.getAttribute("aria-label")).toBe("Sidebar drawer")
		expect(el.getAttribute("aria-labelledby")).toBe("drawer-title")
		expect(el.getAttribute("aria-describedby")).toBe("drawer-desc")

		side.set(BrDrawer.Side.Top)
		expect(el.getAttribute("br:side")).toBe("top")
		expect(drawer.side).toBe("top")

		side.set(BrDrawer.Side.Bottom)
		expect(el.getAttribute("br:side")).toBe("bottom")

		side.set("invalid" as BrDrawerSide)
		expect(el.getAttribute("br:side")).toBe("left")
		expect(drawer.side).toBe("left")

		role.set(BrDrawer.Role.Dialog)
		expect(el.getAttribute("role")).toBe("dialog")

		role.set("invalid" as DrawerRole)
		expect(el.getAttribute("role")).toBeNull()

		id.set(undefined)
		ariaLabel.set(undefined)
		ariaLabelledBy.set("")
		ariaDescribedBy.set(undefined)

		expect(el.getAttribute("id")).toBeNull()
		expect(el.getAttribute("aria-label")).toBeNull()
		expect(el.getAttribute("aria-labelledby")).toBeNull()
		expect(el.getAttribute("aria-describedby")).toBeNull()

		drawer.remove()
	})

	it("supports open(), close(returnValue), toggle(force?), and getters", async () => {
		const drawer = new BrDrawer({}, ["Panel"])
		document.body.append(...(drawer.nodes() as unknown as Node[]))

		const promise = drawer.open()
		const el = drawer.drawerElement as unknown as MockElement
		expect(el.showModalCalls).toBe(1)
		expect(el.open).toBe(true)
		expect(drawer.isOpen).toBe(true)

		drawer.close("saved")
		expect(await promise).toBe("saved")
		expect(el.open).toBe(false)
		expect(drawer.isOpen).toBe(false)
		expect(drawer.returnValue).toBe("saved")
		expect(drawer.drawerElement).toBeUndefined()

		expect(drawer.toggle()).toBe(true)
		expect(drawer.isOpen).toBe(true)

		expect(drawer.toggle(true)).toBe(true)
		expect(drawer.isOpen).toBe(true)

		expect(drawer.toggle()).toBe(false)
		expect(drawer.isOpen).toBe(false)

		expect(drawer.toggle(false)).toBe(false)
		expect(drawer.isOpen).toBe(false)

		drawer.remove()
	})

	it("two-way syncs reactive open state with methods and native close events", () => {
		const open = new State(false)
		const drawer = new BrDrawer({ open }, ["Sync"])
		document.body.append(...(drawer.nodes() as unknown as Node[]))

		expect(drawer.isOpen).toBe(false)

		open.set(true)
		const el = drawer.drawerElement as unknown as MockElement
		expect(el.showModalCalls).toBe(1)
		expect(drawer.isOpen).toBe(true)

		el.close("esc")
		expect(drawer.isOpen).toBe(false)
		expect(open.value).toBe(false)
		expect(drawer.returnValue).toBe("esc")
		expect(drawer.drawerElement).toBeUndefined()

		void drawer.open()
		expect(open.value).toBe(true)
		expect(drawer.isOpen).toBe(true)

		drawer.close()
		expect(open.value).toBe(false)
		expect(drawer.isOpen).toBe(false)

		drawer.remove()
	})

	it("respects dismissible on cancel events", async () => {
		const dismissible = new State(false)
		const drawer = new BrDrawer({
			open: true,
			dismissible,
		}, ["Locked"])
		document.body.append(...(drawer.nodes() as unknown as Node[]))
		await Promise.resolve()

		const el = drawer.drawerElement as unknown as MockElement
		const blocked = { type: "cancel", defaultPrevented: false }
		const notCancelled = el.dispatchEvent(blocked)
		expect(notCancelled).toBe(false)
		expect(blocked.defaultPrevented).toBe(true)
		expect(drawer.isOpen).toBe(true)

		dismissible.set(true)
		const allowed = { type: "cancel", defaultPrevented: false }
		const proceeded = el.dispatchEvent(allowed)
		expect(proceeded).toBe(true)
		expect(allowed.defaultPrevented).toBe(false)

		drawer.remove()
	})

	it("dismisses on outside backdrop click only when dismissible, not inside, drag, or synthetic", async () => {
		const dismissible = new State(true)
		const drawer = new BrDrawer({
			open: true,
			dismissible,
		}, ["Backdrop"])
		document.body.append(...(drawer.nodes() as unknown as Node[]))
		await Promise.resolve()

		const el = drawer.drawerElement as unknown as MockElement
		el.rect = { left: 0, right: 280, top: 0, bottom: 768 }

		// Click inside bounds must not close
		el.dispatchEvent({
			type: "pointerdown",
			target: el,
			clientX: 120,
			clientY: 200,
		})
		el.dispatchEvent({
			type: "click",
			target: el,
			clientX: 120,
			clientY: 200,
			detail: 1,
		})
		expect(drawer.isOpen).toBe(true)

		// Drag starting inside and releasing on backdrop must not close
		el.dispatchEvent({
			type: "pointerdown",
			target: el.children[0],
			clientX: 100,
			clientY: 150,
		})
		el.dispatchEvent({
			type: "click",
			target: el,
			clientX: 350,
			clientY: 200,
			detail: 1,
		})
		expect(drawer.isOpen).toBe(true)

		// Synthetic zero-coordinate keyboard click must not close
		el.rect = { left: 500, right: 800, top: 0, bottom: 768 }
		el.dispatchEvent({
			type: "click",
			target: el,
			clientX: 0,
			clientY: 0,
			detail: 0,
		})
		expect(drawer.isOpen).toBe(true)

		// Backdrop click when dismissible=false must not close
		dismissible.set(false)
		el.dispatchEvent({
			type: "pointerdown",
			target: el,
			clientX: 100,
			clientY: 200,
		})
		el.dispatchEvent({
			type: "click",
			target: el,
			clientX: 100,
			clientY: 200,
			detail: 1,
		})
		expect(drawer.isOpen).toBe(true)

		// Backdrop click outside bounds when dismissible=true closes with ""
		dismissible.set(true)
		el.dispatchEvent({
			type: "pointerdown",
			target: el,
			clientX: 100,
			clientY: 200,
		})
		el.dispatchEvent({
			type: "click",
			target: el,
			clientX: 100,
			clientY: 200,
			detail: 1,
		})
		expect(drawer.isOpen).toBe(false)
		expect(drawer.returnValue).toBe("")
		drawer.remove()
	})

	it("defers showModal() via microtask when created disconnected and open is true", async () => {
		const drawer = new BrDrawer({ open: true }, ["Deferred"])
		const nodes = drawer.nodes()
		const el = drawer.drawerElement as unknown as MockElement

		expect(el.isConnected).toBe(false)
		expect(el.open).toBe(false)
		expect(el.showModalCalls).toBe(0)

		document.body.append(...(nodes as unknown as Node[]))
		await Promise.resolve()

		expect(el.open).toBe(true)
		expect(el.showModalCalls).toBe(1)
		expect(drawer.isOpen).toBe(true)
		drawer.remove()
	})

	it("updates reactive children and cleans up listeners and subscriptions on remove()", async () => {
		const label = new State("Initial")
		const open = new State(true)
		const side = new State<BrDrawerSide>(BrDrawer.Side.Left)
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
		const drawer = new BrDrawer({ open, side }, list)
		document.body.append(...(drawer.nodes() as unknown as Node[]))
		await Promise.resolve()

		const el = drawer.drawerElement as unknown as MockElement
		const section = el.children[0] as MockElement
		const textNode = section.children[0] as MockTextNode

		expect(section.tagName).toBe("SECTION")
		expect(textNode.nodeValue).toBe("Initial")
		expect(drawer.isOpen).toBe(true)

		label.set("Edited")
		expect(textNode.nodeValue).toBe("Edited")

		drawer.remove()
		expect(el.removed).toBe(true)
		expect(childRemoved).toBe(true)
		expect(textNode.removed).toBe(true)
		expect(el.open).toBe(false)
		expect(drawer.isOpen).toBe(false)
		// Tearing down should not overwrite external open State
		expect(open.value).toBe(true)
		expect(el.eventListeners.get("close")?.size ?? 0).toBe(0)
		expect(el.eventListeners.get("cancel")?.size ?? 0).toBe(0)
		expect(el.eventListeners.get("pointerdown")?.size ?? 0).toBe(0)
		expect(el.eventListeners.get("click")?.size ?? 0).toBe(0)

		side.set(BrDrawer.Side.Right)
		expect(el.getAttribute("br:side")).toBe("left")

		open.set(false)
		open.set(true)
		expect(el.showModalCalls).toBe(1)

		label.set("After remove")
		expect(textNode.nodeValue).toBe("Edited")
	})

	it("renders static and reactive header, body section, and footer slots when open", () => {
		const headerLabel = new State("Initial Header")
		const footerLabel = new State("Action")
		let headerRemoved = false
		let bodyRemoved = false
		let footerRemoved = false

		const headerChild = new BrComponent(() => document.createTextNode(headerLabel.value), {
			effect: (ref) => {
				ref.nodeValue = headerLabel.value
			},
			onRemove: () => {
				headerRemoved = true
			},
		})
		const bodyChild = new BrComponent(() => document.createTextNode("Body"), {
			onRemove: () => {
				bodyRemoved = true
			},
		})
		const footerChild = new BrComponent(() => document.createTextNode(footerLabel.value), {
			effect: (ref) => {
				ref.nodeValue = footerLabel.value
			},
			onRemove: () => {
				footerRemoved = true
			},
		})

		const headerState = new State<ComponentChildren | undefined>([headerChild])
		const footerState = new State<ComponentChildren | undefined>(undefined)

		const drawer = new BrDrawer({
			header: headerState,
			footer: footerState,
		}, [bodyChild])
		document.body.append(...(drawer.nodes() as unknown as Node[]))
		void drawer.open()
		const el = drawer.drawerElement as unknown as MockElement

		expect(el.children.length).toBe(2)
		expect((el.children[0] as MockElement).tagName).toBe("HEADER")
		expect((el.children[1] as MockElement).tagName).toBe("SECTION")

		headerLabel.set("Updated Header")
		const headerNode = (el.children[0] as MockElement).children[0] as MockTextNode
		expect(headerNode.nodeValue).toBe("Updated Header")

		footerState.set([footerChild])
		expect(el.children.length).toBe(3)
		expect((el.children[2] as MockElement).tagName).toBe("FOOTER")

		const oldHeaderEl = el.children[0] as MockElement
		headerState.set([])
		expect(headerRemoved).toBe(true)
		expect(oldHeaderEl.removed).toBe(true)
		expect(el.children.length).toBe(2)
		expect((el.children[0] as MockElement).tagName).toBe("SECTION")
		expect((el.children[1] as MockElement).tagName).toBe("FOOTER")

		const nextHeader = new BrComponent(() => document.createTextNode("Restored"))
		let nextHeaderRemoved = false
		nextHeader.onRemove(() => {
			nextHeaderRemoved = true
		})
		headerState.set([nextHeader])
		expect(el.children.length).toBe(3)
		expect((el.children[0] as MockElement).tagName).toBe("HEADER")

		drawer.remove()
		expect(nextHeaderRemoved).toBe(true)
		expect(bodyRemoved).toBe(true)
		expect(footerRemoved).toBe(true)
	})

	it("drawer.open() lazily mounts, returns returnValue, unmounts on close, and reopens", async () => {
		let childCreates = 0
		let childRemoves = 0
		const child = new BrComponent(() => {
			childCreates++
			return document.createElement("p")
		}, {
			onRemove: () => {
				childRemoves++
			},
		})
		const drawer = new BrDrawer({}, [child])
		document.body.append(...(drawer.nodes() as unknown as Node[]))

		expect(childCreates).toBe(0)
		expect(drawer.drawerElement).toBeUndefined()

		const firstPromise = drawer.open()
		const firstEl = drawer.drawerElement as unknown as MockElement

		expect(childCreates).toBe(1)
		expect(firstEl.parentNode).toBe(document.body)
		expect(firstEl.isConnected).toBe(true)
		expect(firstEl.showModalCalls).toBe(1)
		expect(drawer.isOpen).toBe(true)

		drawer.close("selected")
		const res1 = await firstPromise

		expect(res1).toBe("selected")
		expect(childRemoves).toBe(1)
		expect(firstEl.removed).toBe(true)
		expect(firstEl.isConnected).toBe(false)
		expect(drawer.drawerElement).toBeUndefined()

		const secondPromise = drawer.open()
		const secondEl = drawer.drawerElement as unknown as MockElement

		expect(secondEl).not.toBe(firstEl)
		expect(childCreates).toBe(2)
		expect(secondEl.showModalCalls).toBe(1)

		drawer.close("closed")
		const res2 = await secondPromise

		expect(res2).toBe("closed")
		expect(childRemoves).toBe(2)
		expect(secondEl.removed).toBe(true)
		drawer.remove()
	})

	it("drawer.open() is idempotent while open", async () => {
		const drawer = new BrDrawer({}, ["Idempotent"])
		document.body.append(...(drawer.nodes() as unknown as Node[]))

		const p1 = drawer.open()
		const p2 = drawer.open()
		const el = drawer.drawerElement as unknown as MockElement

		const body = document.body as unknown as MockElement
		expect(p2).toBe(p1)
		expect(el.showModalCalls).toBe(1)
		expect(body.children.filter(c => c === el).length).toBe(1)

		drawer.close("done")
		expect(await p1).toBe("done")
		drawer.remove()
	})

	it("drawer.open() waits for closing animations and handles reopening mid-animation", async () => {
		const anim1 = deferredPromise()
		const drawer = new BrDrawer({}, ["Animated"])
		document.body.append(...(drawer.nodes() as unknown as Node[]))

		const p1 = drawer.open()
		const el1 = drawer.drawerElement as unknown as MockElement

		el1.animations = [{ finished: anim1.promise }]
		drawer.close("first")

		expect(drawer.isOpen).toBe(false)
		expect(el1.removed).toBe(false)
		expect(el1.isConnected).toBe(true)

		const p2 = drawer.open()
		expect(await p1).toBe("first")
		const el2 = drawer.drawerElement as unknown as MockElement
		expect(el2.isConnected).toBe(true)
		expect(drawer.isOpen).toBe(true)

		anim1.resolve()
		await Promise.resolve()
		expect(el2.removed).toBe(false)
		expect(drawer.isOpen).toBe(true)

		drawer.close("second")
		expect(await p2).toBe("second")
		expect(el2.removed).toBe(true)
		expect(el2.isConnected).toBe(false)
		drawer.remove()
	})

	it("drawer.open() resolves cleanly if drawer.remove() is called externally", async () => {
		const drawer = new BrDrawer({}, ["External"])
		document.body.append(...(drawer.nodes() as unknown as Node[]))
		const openPromise = drawer.open()

		expect(drawer.isOpen).toBe(true)
		drawer.remove()

		const result = await openPromise
		expect(result).toBe("")
		expect(drawer.isOpen).toBe(false)
		expect(document.body.children.length).toBe(0)
	})

	it("supports root className/attributes plus header/section/footer parts", () => {
		const footer = new State<ComponentChildren>(["Done"])
		const secClass = new State<string | undefined>("drawer-body-a")
		const drawer = new BrDrawer({
			id: "nav-drawer",
			className: "sheet-drawer",
			attributes: { "data-variant": "nav" },
			header: ["Menu"],
			footer,
			parts: {
				header: { className: "drw-head", attributes: { "data-part": "header" } },
				section: { className: secClass, attributes: { "data-part": "section" } },
				footer: { className: "drw-foot", attributes: { "data-part": "footer" } },
			},
		}, ["Links"])

		document.body.append(...(drawer.nodes() as unknown as Node[]))
		void drawer.open()
		const el = drawer.drawerElement as unknown as MockElement
		expect(el.classList.contains("br:drawer")).toBe(true)
		expect(el.classList.contains("sheet-drawer")).toBe(true)
		expect(el.getAttribute("id")).toBe("nav-drawer")
		expect(el.getAttribute("data-variant")).toBe("nav")

		const headerEl = el.children[0] as MockElement
		const sectionEl = el.children[1] as MockElement
		const footerEl = el.children[2] as MockElement
		expect(headerEl.classList.contains("drw-head")).toBe(true)
		expect(sectionEl.classList.contains("drawer-body-a")).toBe(true)
		expect(footerEl.classList.contains("drw-foot")).toBe(true)

		secClass.set("drawer-body-b")
		expect(sectionEl.classList.contains("drawer-body-b")).toBe(true)

		footer.set([])
		expect(el.children.length).toBe(2)
		footer.set(["Close"])
		expect((el.children[2] as MockElement).classList.contains("drw-foot")).toBe(true)

		drawer.remove()
		secClass.set("after-remove")
		expect(sectionEl.classList.contains("after-remove")).toBe(false)
	})
})
