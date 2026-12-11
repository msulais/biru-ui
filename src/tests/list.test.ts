import { beforeEach, describe, expect, it, vi } from "vitest"
import { MockElement } from "./_mock-dom"
import {
	BrList,
	BrListDivider,
	BrListItem,
	type BrListSize,
	type BrListVariant,
} from "../components/list/list"
import { BrIcon } from "../components/icon/icon"
import { Folder } from "../enums/icons.enum"
import { css as listCss } from "../components/list/list.css"
import { State } from "../utils/state"

describe("BrList", () => {
	beforeEach(() => {
		document.body.replaceChildren()
	})

	it("exports Classes, Attributes, Variant, and Size constants", () => {
		expect(BrList.Classes.List).toBe("br:list")
		expect(BrList.Classes.Item).toBe("br:list-item")
		expect(BrList.Classes.Divider).toBe("br:list-divider")
		expect(BrList.Attributes.Variant).toBe("br:variant")
		expect(BrList.Attributes.Size).toBe("br:size")
		expect(BrList.Attributes.Dividers).toBe("br:dividers")
		expect(BrList.Attributes.Interactive).toBe("br:interactive")
		expect(BrList.Attributes.Reorderable).toBe("br:reorderable")
		expect(BrList.Attributes.DragHandle).toBe("br:drag-handle")
		expect(BrList.Attributes.Dragging).toBe("br:dragging")
		expect(BrList.Attributes.Grabbed).toBe("br:grabbed")
		expect(BrList.Attributes.LiveRegion).toBe("br:live-region")
		expect(BrList.Variant.Transparent).toBe("transparent")
		expect(BrList.Variant.Outlined).toBe("outlined")
		expect(BrList.Variant.Elevated).toBe("elevated")
		expect(BrList.Size.Small).toBe("small")
		expect(BrList.Size.Medium).toBe("medium")
		expect(listCss).toContain(".br\\:list")
		expect(listCss).toContain("rgba(var(--br-config-color-on-surface), 0.2)")
	})

	it("renders <ul> with default variant/size and non-interactive <li> items", () => {
		const list = new BrList({}, [
			new BrListItem({
				leading : new BrIcon(Folder),
				subtitle: "12 files",
				trailing: "Today",
			}, ["Documents"]),
			new BrListDivider(),
			new BrListItem({}, ["Notes"]),
		])
		const el = list.element() as unknown as MockElement

		expect(el.tagName).toBe("UL")
		expect(el.classList.contains("br:list")).toBe(true)
		expect(el.getAttribute("br:variant")).toBe("transparent")
		expect(el.getAttribute("br:size")).toBe("medium")
		expect(el.getAttribute("br:dividers")).toBeNull()
		expect(el.children.length).toBe(3)

		const first = el.children[0] as MockElement
		expect(first.tagName).toBe("LI")
		expect(first.classList.contains("br:list-item")).toBe(true)
		expect(first.getAttribute("role")).toBeNull()
		expect(first.getAttribute("tabindex")).toBeNull()
		expect(first.children.length).toBe(3)

		const leading = first.children[0] as MockElement
		const content = first.children[1] as MockElement
		const trailing = first.children[2] as MockElement
		expect(leading.getAttribute("br:leading")).toBe("")
		expect(content.getAttribute("br:content")).toBe("")
		expect(trailing.getAttribute("br:trailing")).toBe("")
		expect(trailing.textContent).toBe("Today")

		expect(content.children.length).toBe(2)
		const title = content.children[0] as MockElement
		const subtitle = content.children[1] as MockElement
		expect(title.getAttribute("br:title")).toBe("")
		expect(title.textContent).toBe("Documents")
		expect(subtitle.getAttribute("br:subtitle")).toBe("")
		expect(subtitle.textContent).toBe("12 files")

		const divider = el.children[1] as MockElement
		expect(divider.tagName).toBe("LI")
		expect(divider.classList.contains("br:list-divider")).toBe(true)
		expect(divider.getAttribute("role")).toBe("separator")

		const second = el.children[2] as MockElement
		expect(second.children.length).toBe(1)
		const secondContent = second.children[0] as MockElement
		expect(secondContent.children.length).toBe(1)
		expect((secondContent.children[0] as MockElement).textContent).toBe("Notes")

		list.remove()
	})

	it("supports reactive variant, size, dividers, and item slots", () => {
		const variant = new State<BrListVariant | undefined>(BrList.Variant.Outlined)
		const size = new State<BrListSize | undefined>(BrList.Size.Small)
		const dividers = new State(true)
		const subtitle = new State<string | undefined>("Initial subtitle")
		const trailing = new State<string | undefined>("Meta")

		const list = new BrList({ variant, size, dividers }, [
			new BrListItem({ subtitle, trailing }, ["Item"]),
		])
		const el = list.element() as unknown as MockElement
		const item = el.children[0] as MockElement

		expect(el.getAttribute("br:variant")).toBe("outlined")
		expect(el.getAttribute("br:size")).toBe("small")
		expect(el.getAttribute("br:dividers")).toBe("")
		expect(item.children.length).toBe(2)

		variant.set("invalid" as BrListVariant)
		size.set(undefined)
		dividers.set(false)
		expect(el.getAttribute("br:variant")).toBe("transparent")
		expect(el.getAttribute("br:size")).toBe("medium")
		expect(el.getAttribute("br:dividers")).toBeNull()

		subtitle.set(undefined)
		trailing.set(undefined)
		expect(item.children.length).toBe(1)
		expect((item.children[0] as MockElement).children.length).toBe(1)

		list.remove()
	})

	it("supports interactive option on BrList and BrListItem with keyboard activation", () => {
		const listInteractive = new State(true)
		const onItemClick = vi.fn()
		const list = new BrList({ interactive: listInteractive }, [
			new BrListItem({ events: { click: onItemClick } }, ["Inherited interactive"]),
			new BrListItem({ interactive: false }, ["Opt-out static"]),
		])
		const el = list.element() as unknown as MockElement
		const inherited = el.children[0] as MockElement
		const optOut = el.children[1] as MockElement

		expect(el.getAttribute("br:interactive")).toBe("")
		expect(inherited.getAttribute("tabindex")).toBe("0")
		expect(inherited.getAttribute("role")).toBe("button")
		expect(optOut.getAttribute("br:interactive")).toBe("false")
		expect(optOut.getAttribute("tabindex")).toBeNull()

		inherited.dispatchEvent({ type: "keydown", key: "Enter", preventDefault: vi.fn() })
		expect(onItemClick).toHaveBeenCalledTimes(1)

		listInteractive.set(false)
		expect(el.getAttribute("br:interactive")).toBeNull()
		expect(inherited.getAttribute("tabindex")).toBeNull()
		expect(inherited.getAttribute("role")).toBeNull()

		list.remove()
	})

	it("inherits scoped defaults via BrList.Default", () => {
		const provider = new BrList.Default(
			{
				variant    : BrList.Variant.Elevated,
				size       : BrList.Size.Small,
				dividers   : true,
				interactive: true,
			},
			{},
			[new BrList({}, [new BrListItem({}, ["Row"])])]
		)
		const frag = provider.element()
		const el = Array.from(frag.children as unknown as MockElement[]).find(
			(n): n is MockElement => n instanceof MockElement
		)!

		expect(el.getAttribute("br:variant")).toBe("elevated")
		expect(el.getAttribute("br:size")).toBe("small")
		expect(el.getAttribute("br:dividers")).toBe("")
		expect(el.getAttribute("br:interactive")).toBe("")

		provider.remove()
	})

	it("renders drag handles and live region when reorderable is enabled", () => {
		const reorderable = new State(true)
		const list = new BrList({ reorderable }, [
			new BrListItem({}, ["Alpha"]),
			new BrListItem({ reorderable: false }, ["Pinned"]),
			new BrListDivider(),
			new BrListItem({}, ["Beta"]),
		])
		const el = list.element() as unknown as MockElement
		const alpha = el.children[0] as MockElement
		const pinned = el.children[1] as MockElement
		const beta = el.children[3] as MockElement
		const liveRegion = el.children[4] as MockElement

		expect(el.getAttribute("br:reorderable")).toBe("")
		expect((alpha.children[0] as MockElement).getAttribute("br:drag-handle")).toBe("")
		expect((alpha.children[0] as MockElement).getAttribute("type")).toBe("button")
		expect((alpha.children[0] as MockElement).getAttribute("aria-label")).toBe("Reorder item")
		expect((alpha.children[0] as MockElement).getAttribute("aria-pressed")).toBe("false")
		expect(pinned.getAttribute("br:reorderable")).toBe("false")
		expect((pinned.children[0] as MockElement).getAttribute("br:drag-handle")).toBeNull()
		expect((beta.children[0] as MockElement).getAttribute("br:drag-handle")).toBe("")
		expect(liveRegion.getAttribute("br:live-region")).toBe("")
		expect(liveRegion.getAttribute("aria-live")).toBe("assertive")

		reorderable.set(false)
		expect(el.getAttribute("br:reorderable")).toBeNull()
		expect((alpha.children[0] as MockElement).getAttribute("br:drag-handle")).toBeNull()
		expect(el.children.length).toBe(4)

		list.remove()
	})

	it("reorders items via pointer drag and cancels on pointercancel", () => {
		const onReorder = vi.fn()
		const list = new BrList({ reorderable: true, onReorder }, [
			new BrListItem({}, ["First"]),
			new BrListDivider(),
			new BrListItem({}, ["Second"]),
			new BrListItem({}, ["Third"]),
		])
		const el = list.element() as unknown as MockElement
		document.body.append(el as unknown as Node)

		const first = el.children[0] as MockElement
		const second = el.children[2] as MockElement
		const third = el.children[3] as MockElement
		first.rect = { left: 0, right: 200, top: 0, bottom: 40 }
		second.rect = { left: 0, right: 200, top: 40, bottom: 80 }
		third.rect = { left: 0, right: 200, top: 80, bottom: 120 }

		const handle = first.children[0] as MockElement

		const win = window as unknown as {
			dispatchEvent: (ev: Record<string, unknown> & { type: string }) => boolean
		}

		// Small movement below threshold should not activate drag or fire onReorder
		handle.dispatchEvent({
			type: "pointerdown",
			bubbles: true,
			pointerId: 1,
			pointerType: "mouse",
			button: 0,
			clientY: 20,
		})
		win.dispatchEvent({ type: "pointermove", pointerId: 1, clientY: 22 })
		expect(el.getAttribute("br:dragging")).toBeNull()
		win.dispatchEvent({ type: "pointerup", pointerId: 1, clientY: 22 })
		expect(onReorder).not.toHaveBeenCalled()

		// Drag First past Third (index 0 -> 2, ignoring divider)
		handle.dispatchEvent({
			type: "pointerdown",
			bubbles: true,
			pointerId: 2,
			pointerType: "mouse",
			button: 0,
			clientY: 20,
		})
		win.dispatchEvent({ type: "pointermove", pointerId: 2, clientY: 110 })
		expect(el.getAttribute("br:dragging")).toBe("")
		expect(first.getAttribute("br:dragging")).toBe("")
		win.dispatchEvent({ type: "pointerup", pointerId: 2, clientY: 110 })

		expect(el.getAttribute("br:dragging")).toBeNull()
		expect(first.getAttribute("br:dragging")).toBeNull()
		expect(onReorder).toHaveBeenCalledTimes(1)
		expect(onReorder).toHaveBeenCalledWith({ from: 0, to: 2, item: first })

		// Drag Third back up and cancel via pointercancel
		second.rect = { left: 0, right: 200, top: 0, bottom: 40 }
		third.rect = { left: 0, right: 200, top: 40, bottom: 80 }
		first.rect = { left: 0, right: 200, top: 80, bottom: 120 }

		handle.dispatchEvent({
			type: "pointerdown",
			bubbles: true,
			pointerId: 3,
			pointerType: "mouse",
			button: 0,
			clientY: 100,
		})
		win.dispatchEvent({ type: "pointermove", pointerId: 3, clientY: 10 })
		win.dispatchEvent({ type: "pointercancel", pointerId: 3, clientY: 10 })

		expect(onReorder).toHaveBeenCalledTimes(1)
		const orderedItems = el.children.filter(
			(n): n is MockElement => n instanceof MockElement && n.classList.contains("br:list-item")
		)
		expect(orderedItems).toEqual([second, third, first])

		list.remove()
	})

	it("supports keyboard grab, arrow movement, drop, and Escape cancel with live announcements", () => {
		const onReorder = vi.fn()
		const list = new BrList({
			reorderable: true,
			onReorder,
			labels: { dragHandle: "Move row" },
		}, [
			new BrListItem({}, ["One"]),
			new BrListItem({}, ["Two"]),
			new BrListItem({}, ["Three"]),
		])
		const el = list.element() as unknown as MockElement
		const one = el.children[0] as MockElement
		const two = el.children[1] as MockElement
		const three = el.children[2] as MockElement
		const liveRegion = el.children[3] as MockElement
		const handle = one.children[0] as MockElement

		expect(handle.getAttribute("aria-label")).toBe("Move row")

		// Grab with Space
		handle.dispatchEvent({ type: "keydown", key: " ", bubbles: true })
		expect(one.getAttribute("br:grabbed")).toBe("")
		expect(handle.getAttribute("aria-pressed")).toBe("true")
		expect(liveRegion.textContent).toContain("1")
		expect(liveRegion.textContent).toContain("3")

		// Move down twice with ArrowDown
		handle.dispatchEvent({ type: "keydown", key: "ArrowDown", bubbles: true })
		handle.dispatchEvent({ type: "keydown", key: "ArrowDown", bubbles: true })
		expect(handle.focusCalls).toBe(2)
		expect(liveRegion.textContent).toContain("3")

		// Drop with Enter
		handle.dispatchEvent({ type: "keydown", key: "Enter", bubbles: true })
		expect(one.getAttribute("br:grabbed")).toBeNull()
		expect(handle.getAttribute("aria-pressed")).toBe("false")
		expect(onReorder).toHaveBeenCalledTimes(1)
		expect(onReorder).toHaveBeenCalledWith({ from: 0, to: 2, item: one })

		// Grab again, move to top with Home, then cancel with Escape
		handle.dispatchEvent({ type: "keydown", key: "Enter", bubbles: true })
		handle.dispatchEvent({ type: "keydown", key: "Home", bubbles: true })
		handle.dispatchEvent({ type: "keydown", key: "Escape", bubbles: true })

		expect(one.getAttribute("br:grabbed")).toBeNull()
		expect(onReorder).toHaveBeenCalledTimes(1)
		expect(liveRegion.textContent).toBe("Reorder cancelled.")

		const orderedItems = el.children.filter(
			(n): n is MockElement => n instanceof MockElement && n.classList.contains("br:list-item")
		)
		expect(orderedItems).toEqual([two, three, one])

		list.remove()
	})

	it("does not trigger interactive item click when clicking the drag handle", () => {
		const onItemClick = vi.fn()
		const list = new BrList({ interactive: true, reorderable: true }, [
			new BrListItem({ events: { click: onItemClick } }, ["Row"]),
		])
		const el = list.element() as unknown as MockElement
		const item = el.children[0] as MockElement
		const handle = item.children[0] as MockElement

		handle.click()
		expect(onItemClick).not.toHaveBeenCalled()

		item.click()
		expect(onItemClick).toHaveBeenCalledTimes(1)

		list.remove()
	})

	it("supports hiding the drag handle and dragging directly from list items", () => {
		const onReorder = vi.fn()
		const reorderHandle = new State(false)
		const list = new BrList({ reorderable: true, reorderHandle, onReorder }, [
			new BrListItem({ trailing: new BrIcon(Folder) }, ["First"]),
			new BrListItem({}, ["Second"]),
		])
		const el = list.element() as unknown as MockElement
		const first = el.children[0] as MockElement
		const second = el.children[1] as MockElement
		first.rect = { left: 0, right: 200, top: 0, bottom: 40 }
		second.rect = { left: 0, right: 200, top: 40, bottom: 80 }

		expect(el.getAttribute("br:reorder-trigger")).toBe("item")
		expect((first.children[0] as MockElement).getAttribute("br:drag-handle")).toBeNull()

		const win = window as unknown as {
			dispatchEvent: (ev: Record<string, unknown> & { type: string }) => boolean
		}

		// Start drag directly from the <li> (not a drag handle)
		first.dispatchEvent({
			type: "pointerdown",
			bubbles: true,
			pointerId: 10,
			pointerType: "mouse",
			button: 0,
			clientY: 20,
		})
		win.dispatchEvent({ type: "pointermove", pointerId: 10, clientY: 70 })
		win.dispatchEvent({ type: "pointerup", pointerId: 10, clientY: 70 })

		expect(onReorder).toHaveBeenCalledTimes(1)
		expect(onReorder).toHaveBeenCalledWith({ from: 0, to: 1, item: first })

		// Re-enabling reorderHandle restores the drag handle icon
		reorderHandle.set(true)
		expect(el.getAttribute("br:reorder-trigger")).toBe("handle")
		expect((first.children[0] as MockElement).getAttribute("br:drag-handle")).toBe("")

		list.remove()
	})

	it("supports reorderTrigger='item' while keeping the drag handle visible", () => {
		const onReorder = vi.fn()
		const list = new BrList({
			reorderable   : true,
			reorderTrigger: BrList.ReorderTrigger.Item,
			onReorder,
		}, [
			new BrListItem({}, ["First"]),
			new BrListItem({}, ["Second"]),
		])
		const el = list.element() as unknown as MockElement
		const first = el.children[0] as MockElement
		const second = el.children[1] as MockElement
		first.rect = { left: 0, right: 200, top: 0, bottom: 40 }
		second.rect = { left: 0, right: 200, top: 40, bottom: 80 }

		expect(el.getAttribute("br:reorder-trigger")).toBe("item")
		expect((first.children[0] as MockElement).getAttribute("br:drag-handle")).toBe("")

		const win = window as unknown as {
			dispatchEvent: (ev: Record<string, unknown> & { type: string }) => boolean
		}
		const content = first.children[1] as MockElement
		content.dispatchEvent({
			type: "pointerdown",
			bubbles: true,
			pointerId: 11,
			pointerType: "mouse",
			button: 0,
			clientY: 20,
		})
		win.dispatchEvent({ type: "pointermove", pointerId: 11, clientY: 70 })
		win.dispatchEvent({ type: "pointerup", pointerId: 11, clientY: 70 })

		expect(onReorder).toHaveBeenCalledTimes(1)
		expect(onReorder).toHaveBeenCalledWith({ from: 0, to: 1, item: first })

		list.remove()
	})
})
