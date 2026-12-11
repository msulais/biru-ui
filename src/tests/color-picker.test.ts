import { beforeEach, describe, expect, it, vi } from "vitest"
import { MockElement } from "./_mock-dom"
import { BrColorPicker } from "../components/color-picker/color-picker"
import { BrPopover } from "../components/popover/popover"
import { State } from "../utils/state"

describe("BrColorPicker", () => {
	beforeEach(() => {
		document.body.replaceChildren()
	})

	it("extends BrPopover, mounts BrColorPickerView, and syncs value and open state", () => {
		const value = new State("#01427f")
		const open = new State(false)
		const onClose = vi.fn()
		const anchor = new MockElement("button")
		document.body.append(anchor as unknown as Node)

		const picker = new BrColorPicker({
			anchor: anchor as unknown as Element,
			value,
			open,
			alpha: true,
			onClose,
		})
		const el = picker.element() as unknown as MockElement
		document.body.append(el as unknown as Node)

		expect(el.classList.contains(BrPopover.Classes.Popover)).toBe(true)
		expect(el.classList.contains(BrColorPicker.Classes.ColorPicker)).toBe(true)
		expect(el.getAttribute("role")).toBe("dialog")
		expect(picker.view).toBeDefined()

		picker.show()
		expect(picker.isOpen).toBe(true)
		expect(open.value).toBe(true)

		picker.value = "#22aa44"
		expect(value.value).toBe("#22aa44")
		expect(picker.rgba).toEqual({ r: 34, g: 170, b: 68, a: 1 })

		picker.hide()
		expect(picker.isOpen).toBe(false)
		expect(open.value).toBe(false)
		expect(onClose).toHaveBeenCalledTimes(1)

		picker.remove()
	})

	it("supports BrColorPicker.open() auto-mount and cleanup on close", async () => {
		const picker = new BrColorPicker({ value: "#123456" })
		const openPromise = BrColorPicker.open(picker)

		const body = document.body as unknown as MockElement
		expect(body.children.length).toBe(1)
		expect(picker.isOpen).toBe(true)

		picker.hide()
		await openPromise
		expect(body.children.length).toBe(0)
	})

	it("inherits BrColorPicker.Default options", () => {
		const scoped = new BrColorPicker.Default({
			alpha: true,
			format: BrColorPicker.Format.Rgb,
		}, {}, [
			new BrColorPicker({ value: "#102030" }),
		])

		const nodes = scoped.nodes()
		const el = nodes.find(
			n => n instanceof MockElement && n.classList.contains("br:color-picker")
		) as unknown as MockElement
		expect(el).toBeDefined()
		expect(el.textContent).toContain("RGB")

		scoped.remove()
	})
})
