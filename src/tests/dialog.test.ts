import { beforeEach, describe, expect, it } from "vitest"
import type { ComponentChildren } from "../components/_utils"
import type { MockTextNode } from "./_mock-dom"
import { MockElement } from "./_mock-dom"
import { BrComponent } from "../components/component/component"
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

	it("renders only comment markers while closed and mounts modal <dialog> on open", () => {
		const dialog = new BrDialog({}, ["Confirm?"])
		document.body.append(...(dialog.nodes() as unknown as Node[]))

		expect(dialog.dialogElement).toBeUndefined()
		expect(dialog.isOpen).toBe(false)
		expect(dialog.returnValue).toBe("")
		expect((document.body as unknown as MockElement).children.filter(
			c => c instanceof MockElement
		).length).toBe(0)

		void dialog.open()
		const el = dialog.dialogElement as unknown as MockElement
		expect(el.tagName).toBe("DIALOG")
		expect(el.classList.contains("br:dialog")).toBe(true)
		expect(el.getAttribute("aria-modal")).toBe("true")
		expect(el.getAttribute("id")).toBeNull()
		expect(el.getAttribute("role")).toBeNull()
		expect(el.getAttribute("aria-label")).toBeNull()
		expect(el.getAttribute("aria-labelledby")).toBeNull()
		expect(el.getAttribute("aria-describedby")).toBeNull()
		expect(dialog.isOpen).toBe(true)
		expect(el.children.length).toBe(1)
		const section = el.children[0] as MockElement
		expect(section.tagName).toBe("SECTION")
		expect(section.children.length).toBe(1)
		expect((section.children[0] as MockTextNode).nodeValue).toBe("Confirm?")

		dialog.close()
		expect(dialog.dialogElement).toBeUndefined()
		dialog.remove()
	})

	it("applies static and reactive id, role, and aria-* attributes while open", () => {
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
		document.body.append(...(dialog.nodes() as unknown as Node[]))
		void dialog.open()
		const el = dialog.dialogElement as unknown as MockElement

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

		dialog.remove()
	})

	it("opens modally via dialog.open(), closes with returnValue, and exposes getters", async () => {
		const dialog = new BrDialog({}, ["Modal"])
		document.body.append(...(dialog.nodes() as unknown as Node[]))

		const promise = dialog.open()
		const el = dialog.dialogElement as unknown as MockElement
		expect(el.showModalCalls).toBe(1)
		expect(el.open).toBe(true)
		expect(dialog.isOpen).toBe(true)

		dialog.close("confirmed")
		expect(await promise).toBe("confirmed")
		expect(el.open).toBe(false)
		expect(dialog.isOpen).toBe(false)
		expect(dialog.returnValue).toBe("confirmed")
		expect(dialog.dialogElement).toBeUndefined()
		dialog.remove()
	})

	it("two-way syncs reactive open state with methods and native close events", () => {
		const open = new State(false)
		const dialog = new BrDialog({ open }, ["Sync"])
		document.body.append(...(dialog.nodes() as unknown as Node[]))

		expect(dialog.isOpen).toBe(false)
		expect(dialog.dialogElement).toBeUndefined()

		open.set(true)
		const el1 = dialog.dialogElement as unknown as MockElement
		expect(el1.showModalCalls).toBe(1)
		expect(dialog.isOpen).toBe(true)

		el1.close("esc")
		expect(dialog.isOpen).toBe(false)
		expect(open.value).toBe(false)
		expect(dialog.returnValue).toBe("esc")
		expect(dialog.dialogElement).toBeUndefined()

		void dialog.open()
		expect(open.value).toBe(true)
		expect(dialog.isOpen).toBe(true)
		expect(dialog.dialogElement).toBeDefined()

		dialog.close()
		expect(open.value).toBe(false)
		expect(dialog.isOpen).toBe(false)
		expect(dialog.dialogElement).toBeUndefined()

		dialog.remove()
	})

	it("respects dismissible on cancel events", async () => {
		const dismissible = new State(false)
		const dialog = new BrDialog({
			open: true,
			dismissible,
		}, ["Locked"])
		document.body.append(...(dialog.nodes() as unknown as Node[]))
		await Promise.resolve()

		const el = dialog.dialogElement as unknown as MockElement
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

		dialog.remove()
	})

	it("does not close when clicking outside dialog bounds", async () => {
		const dialog = new BrDialog({
			open: true,
			dismissible: true,
		}, ["Body"])
		document.body.append(...(dialog.nodes() as unknown as Node[]))
		await Promise.resolve()

		const el = dialog.dialogElement as unknown as MockElement
		el.dispatchEvent({
			type: "click",
			target: el,
			clientX: 50,
			clientY: 50,
			detail: 1,
		})
		expect(dialog.isOpen).toBe(true)
		expect(el.eventListeners.get("click")?.size ?? 0).toBe(0)
		dialog.remove()
	})

	it("defers showModal() via microtask when created disconnected and open is true", async () => {
		const dialog = new BrDialog({ open: true }, ["Deferred"])
		const nodes = dialog.nodes()
		const el = dialog.dialogElement as unknown as MockElement

		expect(el.isConnected).toBe(false)
		expect(el.open).toBe(false)
		expect(el.showModalCalls).toBe(0)

		document.body.append(...(nodes as unknown as Node[]))
		await Promise.resolve()

		expect(el.open).toBe(true)
		expect(el.showModalCalls).toBe(1)
		expect(dialog.isOpen).toBe(true)
		dialog.remove()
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
		document.body.append(...(dialog.nodes() as unknown as Node[]))
		await Promise.resolve()

		const el = dialog.dialogElement as unknown as MockElement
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

	it("dialog.open() lazily mounts children, returns returnValue, unmounts on close, and reopens", async () => {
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
		document.body.append(...(dialog.nodes() as unknown as Node[]))

		expect(childCreates).toBe(0)
		expect(dialog.dialogElement).toBeUndefined()

		const firstPromise = dialog.open()
		const firstEl = dialog.dialogElement as unknown as MockElement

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
		expect(dialog.dialogElement).toBeUndefined()

		// Reopen the same BrDialog instance
		const secondPromise = dialog.open()
		const secondEl = dialog.dialogElement as unknown as MockElement

		expect(secondEl).not.toBe(firstEl)
		expect(childCreates).toBe(2)
		expect(secondEl.parentNode).toBe(document.body)
		expect(secondEl.showModalCalls).toBe(1)

		dialog.close("cancelled")
		const res2 = await secondPromise

		expect(res2).toBe("cancelled")
		expect(childRemoves).toBe(2)
		expect(secondEl.removed).toBe(true)
		expect(dialog.dialogElement).toBeUndefined()
		dialog.remove()
	})

	it("dialog.open() is idempotent while open", async () => {
		const dialog = new BrDialog({}, ["Idempotent"])
		document.body.append(...(dialog.nodes() as unknown as Node[]))

		const p1 = dialog.open()
		const p2 = dialog.open()
		const el = dialog.dialogElement as unknown as MockElement

		const body = document.body as unknown as MockElement
		expect(p2).toBe(p1)
		expect(el.showModalCalls).toBe(1)
		expect(body.children.filter(c => c === el).length).toBe(1)

		dialog.close("done")
		expect(await p1).toBe("done")
		expect(dialog.dialogElement).toBeUndefined()
		dialog.remove()
	})

	it("dialog.open() waits for closing animations and handles reopening mid-animation", async () => {
		const anim1 = deferredPromise()
		const dialog = new BrDialog({}, ["Animated"])
		document.body.append(...(dialog.nodes() as unknown as Node[]))

		const p1 = dialog.open()
		const el1 = dialog.dialogElement as unknown as MockElement

		el1.animations = [{ finished: anim1.promise }]
		dialog.close("first")

		expect(dialog.isOpen).toBe(false)
		expect(el1.removed).toBe(false)
		expect(el1.isConnected).toBe(true)

		// Reopen mid-animation: resolves p1 and mounts fresh dialog cleanly
		const p2 = dialog.open()
		expect(await p1).toBe("first")
		const el2 = dialog.dialogElement as unknown as MockElement
		expect(el2.isConnected).toBe(true)
		expect(dialog.isOpen).toBe(true)

		anim1.resolve()
		await Promise.resolve()
		expect(el2.removed).toBe(false)
		expect(dialog.isOpen).toBe(true)

		dialog.close("second")
		expect(await p2).toBe("second")
		expect(el2.removed).toBe(true)
		expect(el2.isConnected).toBe(false)
		dialog.remove()
	})

	it("dialog.open() resolves cleanly if dialog.remove() is called externally", async () => {
		const dialog = new BrDialog({}, ["External"])
		document.body.append(...(dialog.nodes() as unknown as Node[]))
		const openPromise = dialog.open()

		expect(dialog.isOpen).toBe(true)
		dialog.remove()

		const result = await openPromise
		expect(result).toBe("")
		expect(dialog.isOpen).toBe(false)
		expect(document.body.children.length).toBe(0)
	})

	it("renders static header, body section, and footer slots in order when open", () => {
		const dialog = new BrDialog({
			header: ["Header title"],
			footer: ["Cancel", "OK"],
		}, ["Body copy"])
		document.body.append(...(dialog.nodes() as unknown as Node[]))
		void dialog.open()
		const el = dialog.dialogElement as unknown as MockElement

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

		dialog.remove()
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
		document.body.append(...(dialog.nodes() as unknown as Node[]))
		void dialog.open()
		const el = dialog.dialogElement as unknown as MockElement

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

	it("supports root className/attributes plus header/section/footer parts", () => {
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

		document.body.append(...(dialog.nodes() as unknown as Node[]))
		void dialog.open()
		const el = dialog.dialogElement as unknown as MockElement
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
