import { beforeEach, describe, expect, it } from "vitest"
import type { ComponentChildren } from "../components/_utils"
import type { MockTextNode } from "./_mock-dom"
import { MockElement } from "./_mock-dom"
import { BrComponent } from "../components/component/component"
import { BrElement } from "../components/element/element"
import { BrDialog } from "../components/dialog/dialog"
import { State } from "../utils/state"

function deferredPromise() {
	let resolve!: () => void
	const promise = new Promise<void>((res) => {
		resolve = res
	})
	return { promise, resolve }
}

describe("BrDialog", () => {
	beforeEach(() => {
		document.body.replaceChildren()
	})

	it("exports Classes and Role constants", () => {
		expect(BrDialog.Classes.Dialog).toBe("br:dialog")
		expect(BrDialog.Role.Dialog).toBe("dialog")
		expect(BrDialog.Role.AlertDialog).toBe("alertdialog")
	})

	it("renders modal dialog element with br:dialog, aria-modal=true, and children", () => {
		const dialog = new BrDialog({}, ["Confirm?"])
		const el = dialog.element() as unknown as MockElement

		expect(el.tagName).toBe("DIALOG")
		expect(el.classList.contains("br:dialog")).toBe(true)
		expect(el.getAttribute("aria-modal")).toBe("true")
		expect(el.getAttribute("id")).toBeNull()
		expect(el.getAttribute("role")).toBeNull()
		expect(el.getAttribute("aria-label")).toBeNull()
		expect(el.getAttribute("aria-labelledby")).toBeNull()
		expect(el.getAttribute("aria-describedby")).toBeNull()
		expect(dialog.isOpen).toBe(false)
		expect(dialog.returnValue).toBe("")
		expect(el.children.length).toBe(1)
		const section = el.children[0] as MockElement
		expect(section.tagName).toBe("SECTION")
		expect(section.children.length).toBe(1)
		expect((section.children[0] as MockTextNode).nodeValue).toBe("Confirm?")
	})

	it("applies static and reactive id, role, and aria-* attributes", () => {
		type DialogRole = (typeof BrDialog.Role)[keyof typeof BrDialog.Role]
		const id = new State<string | undefined>("delete-modal")
		const role = new State<DialogRole | undefined>(BrDialog.Role.AlertDialog)
		const ariaLabel = new State<string | undefined>("Delete confirmation")
		const ariaLabelledBy = new State<string | undefined>("delete-title")
		const ariaDescribedBy = new State<string | undefined>("delete-desc")

		const dialog = new BrDialog({
			id,
			role,
			ariaLabel,
			ariaLabelledBy,
			ariaDescribedBy,
		}, ["Delete item"])
		const el = dialog.element() as unknown as MockElement

		expect(el.getAttribute("id")).toBe("delete-modal")
		expect(el.getAttribute("role")).toBe("alertdialog")
		expect(el.getAttribute("aria-label")).toBe("Delete confirmation")
		expect(el.getAttribute("aria-labelledby")).toBe("delete-title")
		expect(el.getAttribute("aria-describedby")).toBe("delete-desc")

		role.set(BrDialog.Role.Dialog)
		expect(el.getAttribute("role")).toBe("dialog")

		role.set("invalid" as DialogRole)
		expect(el.getAttribute("role")).toBeNull()

		id.set(undefined)
		ariaLabel.set(undefined)
		ariaLabelledBy.set("")
		ariaDescribedBy.set(undefined)

		expect(el.getAttribute("id")).toBeNull()
		expect(el.getAttribute("aria-label")).toBeNull()
		expect(el.getAttribute("aria-labelledby")).toBeNull()
		expect(el.getAttribute("aria-describedby")).toBeNull()
	})

	it("opens modally via showModal(), closes with returnValue, and exposes getters", () => {
		const dialog = new BrDialog({}, ["Modal"])
		const el = dialog.element() as unknown as MockElement
		document.body.append(el as unknown as Node)

		dialog.show()
		expect(el.showModalCalls).toBe(1)
		expect(el.open).toBe(true)
		expect(dialog.isOpen).toBe(true)

		dialog.close("confirmed")
		expect(el.open).toBe(false)
		expect(dialog.isOpen).toBe(false)
		expect(dialog.returnValue).toBe("confirmed")
	})

	it("two-way syncs reactive open state with methods and native close events", () => {
		const open = new State(false)
		const dialog = new BrDialog({ open }, ["Sync"])
		const el = dialog.element() as unknown as MockElement
		document.body.append(el as unknown as Node)

		expect(dialog.isOpen).toBe(false)

		open.set(true)
		expect(el.showModalCalls).toBe(1)
		expect(dialog.isOpen).toBe(true)

		el.close("esc")
		expect(dialog.isOpen).toBe(false)
		expect(open.value).toBe(false)
		expect(dialog.returnValue).toBe("esc")

		dialog.show()
		expect(open.value).toBe(true)
		expect(dialog.isOpen).toBe(true)

		dialog.close()
		expect(open.value).toBe(false)
		expect(dialog.isOpen).toBe(false)
	})

	it("respects dismissible on cancel events", async () => {
		const dismissible = new State(false)
		const dialog = new BrDialog({
			open: true,
			dismissible,
		}, ["Locked"])
		const el = dialog.element() as unknown as MockElement
		document.body.append(el as unknown as Node)
		await Promise.resolve()

		const blocked = { type: "cancel", defaultPrevented: false }
		const notCancelled = el.dispatchEvent(blocked)
		expect(notCancelled).toBe(false)
		expect(blocked.defaultPrevented).toBe(true)
		expect(dialog.isOpen).toBe(true)

		dismissible.set(true)
		const allowed = { type: "cancel", defaultPrevented: false }
		const proceeded = el.dispatchEvent(allowed)
		expect(proceeded).toBe(true)
		expect(allowed.defaultPrevented).toBe(false)
	})

	it("does not close when clicking outside dialog bounds", async () => {
		const dialog = new BrDialog({
			open: true,
			dismissible: true,
		}, ["Body"])
		const el = dialog.element() as unknown as MockElement
		document.body.append(el as unknown as Node)
		await Promise.resolve()

		el.dispatchEvent({
			type: "click",
			target: el,
			clientX: 50,
			clientY: 50,
			detail: 1,
		})
		expect(dialog.isOpen).toBe(true)
		expect(el.eventListeners.get("click")?.size ?? 0).toBe(0)
	})

	it("defers showModal() via microtask when created disconnected and open is true", async () => {
		const dialog = new BrDialog({ open: true }, ["Deferred"])
		const el = dialog.element() as unknown as MockElement

		expect(el.isConnected).toBe(false)
		expect(el.open).toBe(false)
		expect(el.showModalCalls).toBe(0)

		document.body.append(el as unknown as Node)
		await Promise.resolve()

		expect(el.open).toBe(true)
		expect(el.showModalCalls).toBe(1)
		expect(dialog.isOpen).toBe(true)
	})

	it("updates reactive children and cleans up listeners and subscriptions on remove()", async () => {
		const label = new State("Initial")
		const open = new State(true)
		const role = new State<"dialog" | "alertdialog">(BrDialog.Role.Dialog)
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
		const dialog = new BrDialog({ open, role }, list)
		const el = dialog.element() as unknown as MockElement
		document.body.append(el as unknown as Node)
		await Promise.resolve()
		const section = el.children[0] as MockElement
		const textNode = section.children[0] as MockTextNode

		expect(section.tagName).toBe("SECTION")
		expect(textNode.nodeValue).toBe("Initial")
		expect(dialog.isOpen).toBe(true)

		label.set("Edited")
		expect(textNode.nodeValue).toBe("Edited")

		dialog.remove()
		expect(el.removed).toBe(true)
		expect(childRemoved).toBe(true)
		expect(textNode.removed).toBe(true)
		expect(el.open).toBe(false)
		expect(dialog.isOpen).toBe(false)
		// Tearing down should not overwrite external open State
		expect(open.value).toBe(true)
		expect(el.eventListeners.get("close")?.size ?? 0).toBe(0)
		expect(el.eventListeners.get("cancel")?.size ?? 0).toBe(0)
		expect(el.eventListeners.get("click")?.size ?? 0).toBe(0)

		role.set(BrDialog.Role.AlertDialog)
		expect(el.getAttribute("role")).toBe("dialog")

		open.set(false)
		open.set(true)
		expect(el.showModalCalls).toBe(1)

		label.set("After remove")
		expect(textNode.nodeValue).toBe("Edited")
	})

	it("BrDialog.open() lazily mounts, returns returnValue, cleans up on close, and reopens", async () => {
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
		const dialog = new BrDialog({}, [child])

		expect(childCreates).toBe(0)

		const firstPromise = BrDialog.open(dialog)
		const firstEl = dialog.element() as unknown as MockElement

		expect(childCreates).toBe(1)
		expect(firstEl.parentNode).toBe(document.body)
		expect(firstEl.isConnected).toBe(true)
		expect(firstEl.showModalCalls).toBe(1)
		expect(dialog.isOpen).toBe(true)

		dialog.close("saved")
		const res1 = await firstPromise

		expect(res1).toBe("saved")
		expect(childRemoves).toBe(1)
		expect(firstEl.removed).toBe(true)
		expect(firstEl.isConnected).toBe(false)
		expect(document.body.children.length).toBe(0)

		// Reopen the same BrDialog instance into a custom container
		const container = new MockElement("main")
		document.body.append(container as unknown as Node)
		const secondPromise = BrDialog.open(dialog, {
			container: container as unknown as ParentNode,
		})
		const secondEl = dialog.element() as unknown as MockElement

		expect(secondEl).not.toBe(firstEl)
		expect(childCreates).toBe(2)
		expect(secondEl.parentNode).toBe(container)
		expect(secondEl.showModalCalls).toBe(1)

		dialog.close("cancelled")
		const res2 = await secondPromise

		expect(res2).toBe("cancelled")
		expect(childRemoves).toBe(2)
		expect(secondEl.removed).toBe(true)
		expect(container.children.length).toBe(0)
	})

	it("BrDialog.open() keeps pre-mounted dialogs in DOM and is idempotent while open", async () => {
		const dialog = new BrDialog({}, ["Pre-mounted"])
		const el = dialog.element() as unknown as MockElement
		document.body.append(el as unknown as Node)

		const p1 = BrDialog.open(dialog)
		const p2 = BrDialog.open(dialog)

		const body = document.body as unknown as MockElement
		expect(p2).toBe(p1)
		expect(el.showModalCalls).toBe(1)
		expect(body.children.filter(c => c === el).length).toBe(1)

		dialog.close("done")
		expect(await p1).toBe("done")

		expect(el.removed).toBe(false)
		expect(el.isConnected).toBe(true)
		expect(el.parentNode).toBe(document.body)
	})

	it("BrDialog.open() waits for closing animations and cancels removal if reopened", async () => {
		const anim1 = deferredPromise()
		const dialog = new BrDialog({}, ["Animated"])
		const p1 = BrDialog.open(dialog)
		const el = dialog.element() as unknown as MockElement

		el.animations = [{ finished: anim1.promise }]
		dialog.close("first")

		expect(dialog.isOpen).toBe(false)
		expect(el.removed).toBe(false)
		expect(el.isConnected).toBe(true)

		// Reopen mid-animation: must resolve p1 and cancel removal of el
		el.animations = []
		const p2 = BrDialog.open(dialog)
		expect(await p1).toBe("first")

		expect(el.removed).toBe(false)
		expect(el.isConnected).toBe(true)
		expect(dialog.isOpen).toBe(true)

		anim1.resolve()
		await Promise.resolve()
		expect(el.removed).toBe(false)
		expect(dialog.isOpen).toBe(true)

		dialog.close("second")
		expect(await p2).toBe("second")
		expect(el.removed).toBe(true)
		expect(el.isConnected).toBe(false)
	})

	it("BrDialog.open() resolves cleanly if dialog.remove() is called externally", async () => {
		const dialog = new BrDialog({}, ["External"])
		const openPromise = BrDialog.open(dialog)

		expect(dialog.isOpen).toBe(true)
		dialog.remove()

		const result = await openPromise
		expect(result).toBe("")
		expect(dialog.isOpen).toBe(false)
		expect(document.body.children.length).toBe(0)
	})

	it("renders static header, body section, and footer slots in order", () => {
		const dialog = new BrDialog({
			header: ["Header title"],
			footer: ["Cancel", "OK"],
		}, ["Body copy"])
		const el = dialog.element() as unknown as MockElement

		expect(el.children.length).toBe(3)

		const header = el.children[0] as MockElement
		const section = el.children[1] as MockElement
		const footer = el.children[2] as MockElement

		expect(header.tagName).toBe("HEADER")
		expect((header.children[0] as MockTextNode).nodeValue).toBe("Header title")

		expect(section.tagName).toBe("SECTION")
		expect((section.children[0] as MockTextNode).nodeValue).toBe("Body copy")

		expect(footer.tagName).toBe("FOOTER")
		expect(footer.children.length).toBe(2)
		expect((footer.children[0] as MockTextNode).nodeValue).toBe("Cancel")
		expect((footer.children[1] as MockTextNode).nodeValue).toBe("OK")
	})

	it("reactively mounts/removes header and footer slots and cleans up on remove()", () => {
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

		const dialog = new BrDialog({
			header: headerState,
			footer: footerState,
		}, [bodyChild])
		const el = dialog.element() as unknown as MockElement

		expect(el.children.length).toBe(2)
		expect((el.children[0] as MockElement).tagName).toBe("HEADER")
		expect((el.children[1] as MockElement).tagName).toBe("SECTION")

		headerLabel.set("Updated Header")
		const headerNode = (el.children[0] as MockElement).children[0] as MockTextNode
		expect(headerNode.nodeValue).toBe("Updated Header")

		// Adding footer appends <footer> after <section>
		footerState.set([footerChild])
		expect(el.children.length).toBe(3)
		expect((el.children[2] as MockElement).tagName).toBe("FOOTER")
		expect(((el.children[2] as MockElement).children[0] as MockTextNode).nodeValue).toBe(
			"Action"
		)

		// Clearing header to [] removes <header> and cleans up its child
		const oldHeaderEl = el.children[0] as MockElement
		headerState.set([])
		expect(headerRemoved).toBe(true)
		expect(oldHeaderEl.removed).toBe(true)
		expect(el.children.length).toBe(2)
		expect((el.children[0] as MockElement).tagName).toBe("SECTION")
		expect((el.children[1] as MockElement).tagName).toBe("FOOTER")

		// Re-adding header restores <header> before <section>
		const nextHeaderChild = new BrComponent(() => document.createTextNode("Restored"))
		let nextHeaderRemoved = false
		nextHeaderChild.onRemove(() => {
			nextHeaderRemoved = true
		})
		headerState.set([nextHeaderChild])
		expect(el.children.length).toBe(3)
		expect((el.children[0] as MockElement).tagName).toBe("HEADER")

		dialog.remove()
		expect(nextHeaderRemoved).toBe(true)
		expect(bodyRemoved).toBe(true)
		expect(footerRemoved).toBe(true)

		footerLabel.set("After remove")
		footerState.set([])
		expect(footerLabel.value).toBe("After remove")
	})

	it("extends BrElement and supports root className/attributes plus header/section/footer parts", () => {
		const header = new State<ComponentChildren>(["Title"])
		const secClass = new State<string | undefined>("body-scroll")
		const dialog = new BrDialog({
			id: "confirm-dlg",
			className: "wide-dialog",
			attributes: { "data-kind": "confirm" },
			header,
			footer: ["OK"],
			parts: {
				header: { className: "dlg-head", attributes: { "data-part": "header" } },
				section: { className: secClass, attributes: { "data-part": "section" } },
				footer: { className: "dlg-foot", attributes: { "data-part": "footer" } },
			},
		}, ["Body"])

		expect(dialog).toBeInstanceOf(BrElement)
		const el = dialog.element() as unknown as MockElement
		expect(el.classList.contains("br:dialog")).toBe(true)
		expect(el.classList.contains("wide-dialog")).toBe(true)
		expect(el.getAttribute("id")).toBe("confirm-dlg")
		expect(el.getAttribute("data-kind")).toBe("confirm")

		const headerEl = el.children[0] as MockElement
		const sectionEl = el.children[1] as MockElement
		const footerEl = el.children[2] as MockElement
		expect(headerEl.classList.contains("dlg-head")).toBe(true)
		expect(sectionEl.classList.contains("body-scroll")).toBe(true)
		expect(footerEl.classList.contains("dlg-foot")).toBe(true)

		secClass.set("body-fixed")
		expect(sectionEl.classList.contains("body-fixed")).toBe(true)

		header.set([])
		expect(el.children.length).toBe(2)
		header.set(["Back"])
		expect((el.children[0] as MockElement).classList.contains("dlg-head")).toBe(true)

		dialog.remove()
		secClass.set("after-remove")
		expect(sectionEl.classList.contains("after-remove")).toBe(false)
	})
})
