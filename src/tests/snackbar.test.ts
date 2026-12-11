import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import type { MockElement, MockTextNode } from "./_mock-dom"
import "./_mock-dom"
import { BrButton } from "../components/button/button"
import { BrConfig } from "../components/config/config"
import { BrSnackBar } from "../components/snackbar/snackbar"
import { css as snackbarCss } from "../components/snackbar/snackbar.css"
import { State } from "../utils/state"

function deferredPromise() {
	let resolve!: () => void
	const promise = new Promise<void>((res) => {
		resolve = res
	})
	return { promise, resolve }
}

function findCloseButton(el: MockElement): MockElement | undefined {
	const footer = el.children.find(
		(child) => (child as MockElement).tagName === "FOOTER"
	) as MockElement | undefined
	if (!footer) {
		return undefined
	}

	return footer.children.find(
		(child) => (child as MockElement).tagName === "BUTTON"
	) as MockElement | undefined
}

describe("BrSnackBar", () => {
	beforeEach(() => {
		vi.useFakeTimers()
		BrSnackBar.maxVisible = 3
		BrSnackBar.dismissAll()
		document.body.replaceChildren()
	})

	afterEach(() => {
		BrSnackBar.dismissAll()
		vi.useRealTimers()
	})

	it("exports Classes, Attributes, Position, Variant, and Role constants", () => {
		expect(BrSnackBar.Classes.SnackBar).toBe("br:snackbar")
		expect(BrSnackBar.Classes.Host).toBe("br:snackbar-host")
		expect(BrSnackBar.Attributes.Open).toBe("br:open")
		expect(BrSnackBar.Attributes.Position).toBe("br:position")
		expect(BrSnackBar.Attributes.Variant).toBe("br:variant")
		expect(BrSnackBar.Position.TopLeft).toBe("top-left")
		expect(BrSnackBar.Position.TopCenter).toBe("top-center")
		expect(BrSnackBar.Position.TopRight).toBe("top-right")
		expect(BrSnackBar.Position.BottomLeft).toBe("bottom-left")
		expect(BrSnackBar.Position.BottomCenter).toBe("bottom-center")
		expect(BrSnackBar.Position.BottomRight).toBe("bottom-right")
		expect(BrSnackBar.Variant.Default).toBe("default")
		expect(BrSnackBar.Variant.Accent).toBe("accent")
		expect(BrSnackBar.Variant.Error).toBe("error")
		expect(BrSnackBar.Role.Status).toBe("status")
		expect(BrSnackBar.Role.Alert).toBe("alert")
	})

	it("renders default snackbar with status role, content section, and close button", () => {
		const bar = new BrSnackBar({}, ["Saved changes"])
		const el = bar.element() as unknown as MockElement

		expect(el.tagName).toBe("DIV")
		expect(el.classList.contains("br:snackbar")).toBe(true)
		expect(el.getAttribute("role")).toBe("status")
		expect(el.getAttribute("aria-live")).toBe("polite")
		expect(el.getAttribute("aria-atomic")).toBe("true")
		expect(el.getAttribute("br:position")).toBe("bottom-center")
		expect(el.getAttribute("br:variant")).toBeNull()
		expect(el.getAttribute("br:open")).toBeNull()
		expect(bar.isOpen).toBe(false)
		expect(bar.returnValue).toBe("")
		expect(bar.dismissible).toBe(true)

		expect(el.children.length).toBe(2)
		const section = el.children[0] as MockElement
		expect(section.tagName).toBe("SECTION")
		expect((section.children[0] as MockTextNode).nodeValue).toBe("Saved changes")

		const closeBtn = findCloseButton(el)
		expect(closeBtn).toBeDefined()
		expect(closeBtn?.getAttribute("aria-label")).toBe("Dismiss")
	})

	it("supports leading, actions, and reactive dismissible slots", () => {
		const dismissible = new State(true)
		const undoBtn = new BrButton({}, ["Undo"])
		const bar = new BrSnackBar({
			dismissible,
			leading: ["!"],
			actions: [undoBtn],
		}, ["Item deleted"])
		const el = bar.element() as unknown as MockElement

		expect(el.children.length).toBe(3)
		const leading = el.children[0] as MockElement
		expect(leading.getAttribute("br:slot")).toBe("leading")
		expect((leading.children[0] as MockTextNode).nodeValue).toBe("!")

		const footer = el.children[2] as MockElement
		expect(footer.tagName).toBe("FOOTER")
		expect(footer.children.length).toBe(2)
		expect((footer.children[0] as MockElement).getAttribute("br:slot")).toBe("actions")
		expect(findCloseButton(el)).toBeDefined()

		dismissible.set(false)
		expect(bar.dismissible).toBe(false)
		expect(findCloseButton(el)).toBeUndefined()
		expect(footer.children.length).toBe(1)
	})

	it("omits footer when dismissible is false and no actions are provided", () => {
		const bar = new BrSnackBar({ dismissible: false }, ["Uploading..."])
		const el = bar.element() as unknown as MockElement

		expect(el.children.length).toBe(1)
		expect((el.children[0] as MockElement).tagName).toBe("SECTION")
	})

	it("applies reactive position, variant, role, ariaLabel, and closeLabel", () => {
		type Pos = (typeof BrSnackBar.Position)[keyof typeof BrSnackBar.Position]
		type Var = (typeof BrSnackBar.Variant)[keyof typeof BrSnackBar.Variant]
		type Role = (typeof BrSnackBar.Role)[keyof typeof BrSnackBar.Role]

		const position = new State<Pos>(BrSnackBar.Position.TopRight)
		const variant = new State<Var>(BrSnackBar.Variant.Error)
		const role = new State<Role>(BrSnackBar.Role.Alert)
		const ariaLabel = new State<string | undefined>("Network error")
		const closeLabel = new State<string>("Close notification")

		const bar = new BrSnackBar({
			position,
			variant,
			role,
			ariaLabel,
			closeLabel,
		}, ["Connection lost"])
		const el = bar.element() as unknown as MockElement

		expect(el.getAttribute("br:position")).toBe("top-right")
		expect(el.getAttribute("br:variant")).toBe("error")
		expect(el.getAttribute("role")).toBe("alert")
		expect(el.getAttribute("aria-live")).toBe("assertive")
		expect(el.getAttribute("aria-label")).toBe("Network error")
		expect(findCloseButton(el)?.getAttribute("aria-label")).toBe("Close notification")

		variant.set(BrSnackBar.Variant.Accent)
		expect(el.getAttribute("br:variant")).toBe("accent")

		variant.set(BrSnackBar.Variant.Default)
		expect(el.getAttribute("br:variant")).toBeNull()

		role.set(BrSnackBar.Role.Status)
		expect(el.getAttribute("role")).toBe("status")
		expect(el.getAttribute("aria-live")).toBe("polite")

		ariaLabel.set("")
		expect(el.getAttribute("aria-label")).toBeNull()

		closeLabel.set("Hide")
		expect(findCloseButton(el)?.getAttribute("aria-label")).toBe("Hide")
	})

	it("syncs show(), close(), toggle(), and reactive open State", () => {
		const open = new State(false)
		const bar = new BrSnackBar({ open, duration: 0 }, ["Sync test"])
		const el = bar.element() as unknown as MockElement
		document.body.append(el as unknown as Node)

		let closeCount = 0
		el.addEventListener("close", () => {
			closeCount++
		})

		bar.show()
		expect(bar.isOpen).toBe(true)
		expect(open.value).toBe(true)
		expect(el.getAttribute("br:open")).toBe("")

		bar.close("manual")
		expect(bar.isOpen).toBe(false)
		expect(open.value).toBe(false)
		expect(bar.returnValue).toBe("manual")
		expect(el.getAttribute("br:open")).toBeNull()
		expect(closeCount).toBe(1)

		open.set(true)
		expect(bar.isOpen).toBe(true)

		expect(bar.toggle()).toBe(false)
		expect(bar.isOpen).toBe(false)

		expect(bar.toggle(true)).toBe(true)
		expect(bar.isOpen).toBe(true)
	})

	it("dismisses when built-in close button is clicked and respects preventDefault", () => {
		let blockClose = true
		const bar = new BrSnackBar({
			duration: 0,
			parts: {
				close: {
					events: {
						click: (ev) => {
							if (blockClose) {
								ev.preventDefault()
							}
						},
					},
				},
			},
		}, ["Closable"])
		const el = bar.element() as unknown as MockElement
		document.body.append(el as unknown as Node)
		bar.show()

		const closeBtn = findCloseButton(el)!
		closeBtn.dispatchEvent({ type: "click" })
		expect(bar.isOpen).toBe(true)

		blockClose = false
		closeBtn.dispatchEvent({ type: "click" })
		expect(bar.isOpen).toBe(false)
		expect(bar.returnValue).toBe("dismiss")
	})

	it("auto-dismisses after duration and pauses/resumes on hover and focus", () => {
		const bar = new BrSnackBar({ duration: 3000 }, ["Timed"])
		const el = bar.element() as unknown as MockElement
		document.body.append(el as unknown as Node)

		bar.show()
		vi.advanceTimersByTime(1000)
		expect(bar.isOpen).toBe(true)

		// Pause via pointerenter
		el.dispatchEvent({ type: "pointerenter" })
		vi.advanceTimersByTime(5000)
		expect(bar.isOpen).toBe(true)

		// Resume via pointerleave -> 2000ms remaining
		el.dispatchEvent({ type: "pointerleave" })
		vi.advanceTimersByTime(1500)
		expect(bar.isOpen).toBe(true)

		// Pause via focusin
		el.dispatchEvent({ type: "focusin" })
		vi.advanceTimersByTime(5000)
		expect(bar.isOpen).toBe(true)

		// Resume via focusout -> 500ms remaining
		el.dispatchEvent({ type: "focusout", relatedTarget: null })
		vi.advanceTimersByTime(500)
		expect(bar.isOpen).toBe(false)
		expect(bar.returnValue).toBe("timeout")
	})

	it("does not pause on hover when pauseOnHover is false", () => {
		const bar = new BrSnackBar({ duration: 1000, pauseOnHover: false }, ["No pause"])
		const el = bar.element() as unknown as MockElement
		document.body.append(el as unknown as Node)

		bar.show()
		el.dispatchEvent({ type: "pointerenter" })
		vi.advanceTimersByTime(1000)
		expect(bar.isOpen).toBe(false)
		expect(bar.returnValue).toBe("timeout")
	})

	it("stays open indefinitely when duration is 0 or Infinity", () => {
		const bar = new BrSnackBar({ duration: 0 }, ["Persistent"])
		const el = bar.element() as unknown as MockElement
		document.body.append(el as unknown as Node)

		bar.show()
		vi.advanceTimersByTime(60_000)
		expect(bar.isOpen).toBe(true)
	})

	it("dismisses topmost dismissible snackbar on Escape", () => {
		const first = new BrSnackBar({ duration: 0, dismissible: true }, ["First"])
		const second = new BrSnackBar({ duration: 0, dismissible: false }, ["Locked"])
		document.body.append(first.element(), second.element())

		first.show()
		second.show()

		document.dispatchEvent({ type: "keydown", key: "Escape" } as unknown as Event)
		expect(second.isOpen).toBe(true)
		expect(first.isOpen).toBe(false)
		expect(first.returnValue).toBe("escape")
	})

	it("mounts into BrConfig host, stacks up to maxVisible, queues overflow, and cleans up", async () => {
		const cfg = new BrConfig({}, [])
		document.body.append(cfg.element())

		const b1 = new BrSnackBar({ duration: 0, maxVisible: 2 }, ["One"])
		const b2 = new BrSnackBar({ duration: 0, maxVisible: 2 }, ["Two"])
		const b3 = new BrSnackBar({ duration: 0, maxVisible: 2 }, ["Three"])
		const b4 = new BrSnackBar({ duration: 0, maxVisible: 2 }, ["Four"])

		const p1 = BrSnackBar.open(b1)
		const p2 = BrSnackBar.open(b2)
		const p3 = BrSnackBar.open(b3)
		const p4 = BrSnackBar.open(b4)

		expect(b1.isOpen).toBe(true)
		expect(b2.isOpen).toBe(true)
		expect(b3.isOpen).toBe(false)
		expect(b4.isOpen).toBe(false)

		const cfgEl = cfg.element() as unknown as MockElement
		const host = cfgEl.children.find(
			(child) => (child as MockElement).classList?.contains("br:snackbar-host")
		) as MockElement | undefined
		expect(host).toBeDefined()
		expect(host?.getAttribute("popover")).toBe("manual")
		expect(host?.getAttribute("br:position")).toBe("bottom-center")
		expect(host?.children.length).toBe(2)

		// Cancel queued item b4 before it ever shows
		b4.close("cancelled")
		expect(await p4).toBe("cancelled")

		// Close b1 -> b3 is promoted immediately
		b1.close("action")
		expect(await p1).toBe("action")
		expect(b3.isOpen).toBe(true)

		// Close remaining snackbars -> host cleans up
		b2.close("dismiss")
		b3.close("done")
		expect(await p2).toBe("dismiss")
		expect(await p3).toBe("done")

		expect(host?.isConnected).toBe(false)
	})

	it("waits for closing animations before unmounting via BrSnackBar.open()", async () => {
		const anim = deferredPromise()
		const bar = new BrSnackBar({ duration: 0 }, ["Animated"])
		const el = bar.element() as unknown as MockElement
		el.getAnimations = () => [{ finished: anim.promise }] as unknown as Animation[]

		const promise = BrSnackBar.open(bar)
		expect(el.isConnected).toBe(true)

		bar.close("ok")
		expect(el.isConnected).toBe(true)

		anim.resolve()
		expect(await promise).toBe("ok")
		expect(el.isConnected).toBe(false)
	})

	it("supports BrSnackBar.Default scoped options", () => {
		const bar = new BrSnackBar({}, ["From default"])
		const provider = new BrSnackBar.Default({
			position: BrSnackBar.Position.TopCenter,
			variant: BrSnackBar.Variant.Accent,
			dismissible: false,
			maxVisible: 5,
			role: BrSnackBar.Role.Alert,
		}, {}, [bar])
		provider.element()

		expect(bar.position).toBe("top-center")
		expect(bar.variant).toBe("accent")
		expect(bar.dismissible).toBe(false)
		expect(bar.maxVisible).toBe(5)
		const el = bar.element() as unknown as MockElement
		expect(el.getAttribute("role")).toBe("alert")
		expect(el.getAttribute("aria-live")).toBe("assertive")
		provider.remove()
	})

	it("supports BrSnackBar.dismissAll()", async () => {
		const b1 = new BrSnackBar({ duration: 0, maxVisible: 1 }, ["A"])
		const b2 = new BrSnackBar({ duration: 0, maxVisible: 1 }, ["B"])

		const p1 = BrSnackBar.open(b1)
		const p2 = BrSnackBar.open(b2)
		expect(b1.isOpen).toBe(true)
		expect(b2.isOpen).toBe(false)

		BrSnackBar.dismissAll("cleared")
		expect(await p1).toBe("cleared")
		expect(await p2).toBe("cleared")
	})

	it("uses regular button size for built-in close button and concentric comfortable border-radius", () => {
		const bar = new BrSnackBar({}, ["Saved"])
		const el = bar.element() as unknown as MockElement
		const closeBtn = findCloseButton(el)

		expect(closeBtn).toBeDefined()
		expect(closeBtn?.getAttribute("br:size")).toBeNull()

		const comfortableMatch = snackbarCss.match(
			/\.br\\:config\[br\\:density=comfortable\]\{[^}]+\}/
		)
		expect(comfortableMatch).not.toBeNull()
		expect(comfortableMatch![0]).toContain("--br-snackbar-border-radius: 2.25rem")
	})

	it("waits for exit animation removal before promoting queued snackbars", async () => {
		const b1 = new BrSnackBar({ duration: 0, maxVisible: 2 }, ["One"])
		const b2 = new BrSnackBar({ duration: 0, maxVisible: 2 }, ["Two"])
		const b3 = new BrSnackBar({ duration: 0, maxVisible: 2 }, ["Three"])

		const p1 = BrSnackBar.open(b1)
		const p2 = BrSnackBar.open(b2)
		const p3 = BrSnackBar.open(b3)

		const el1 = b1.element() as unknown as MockElement
		const host = el1.parentNode as MockElement
		expect(host.children.length).toBe(2)
		expect(b3.isOpen).toBe(false)

		const exitAnim = deferredPromise()
		el1.animations = [{ finished: exitAnim.promise }]

		// Closing b1 starts exit animation; b3 must wait until b1 is removed from DOM
		b1.close("dismiss")
		expect(b1.isOpen).toBe(false)
		expect(el1.isConnected).toBe(true)
		expect(b3.isOpen).toBe(false)
		expect(host.children.length).toBe(2)

		// Once exit animation finishes, b1 is removed and b3 is promoted cleanly
		exitAnim.resolve()
		expect(await p1).toBe("dismiss")
		expect(el1.isConnected).toBe(false)
		expect(b3.isOpen).toBe(true)
		expect(host.children.length).toBe(2)

		b2.close("done")
		b3.close("done")
		await Promise.all([p2, p3])
	})
})
