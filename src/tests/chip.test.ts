import { compile } from "sass"
import { beforeEach, describe, expect, it, vi } from "vitest"
import { MockElement } from "./_mock-dom"
import { BrConfig } from "../components/config/config"
import { BrElement } from "../components/element/element"
import { BrIcon } from "../components/icon/icon"
import {
	BrFilterChip,
	BrInputChip,
	type BrChipVariant,
} from "../components/chip/chip"
import { Star } from "../enums/icons.enum"
import { idID } from "../locales/index"
import { State } from "../utils/state"

function _findByAttr(root: MockElement, attr: string): MockElement | undefined {
	for (const child of root.children) {
		if (child instanceof MockElement) {
			if (child.getAttribute(attr) !== null) {
				return child
			}

			const found = _findByAttr(child, attr)
			if (found) {
				return found
			}
		}
	}

	return undefined
}

describe("BrFilterChip", () => {
	beforeEach(() => {
		document.body.replaceChildren()
	})

	it("exports Attributes, Classes, and Variant constants", () => {
		expect(BrFilterChip.Classes.Chip).toBe("br:chip")
		expect(BrFilterChip.Attributes.Variant).toBe("br:variant")
		expect(BrFilterChip.Attributes.Checkmark).toBe("br:checkmark")
		expect(BrFilterChip.Variant).toEqual({
			Outlined: "outlined",
			Tonal: "tonal",
		})
	})

	it("renders label with checkbox input, checkmark icon, and label children", () => {
		const chip = new BrFilterChip({ value: "news" }, ["News"])
		const el = chip.element() as unknown as MockElement

		expect(el.tagName).toBe("LABEL")
		expect(el.classList.contains("br:chip")).toBe(true)
		expect(el.getAttribute("br:variant")).toBeNull()
		expect(el.getAttribute("br:checkmark")).toBeNull()

		const input = chip.input as unknown as MockElement
		expect(input.tagName).toBe("INPUT")
		expect(input.type).toBe("checkbox")
		expect(input.checked).toBe(false)
		expect(chip.selected).toBe(false)
		expect(chip.value).toBe("news")

		const checkmark = _findByAttr(el, "br:checkmark")
		expect(checkmark).toBeDefined()
		expect(checkmark?.getAttribute("aria-hidden")).toBe("true")

		const label = _findByAttr(el, "br:label")
		expect(label?.textContent).toBe("News")
	})

	it("supports reactive selected state, toggle(), user change, and onChange", () => {
		const selected = new State(false)
		const onChange = vi.fn()
		const chip = new BrFilterChip({ selected, onChange }, ["Sale"])
		chip.element()
		const input = chip.input as unknown as MockElement

		expect(chip.selected).toBe(false)
		expect(input.checked).toBe(false)

		selected.set(true)
		expect(chip.selected).toBe(true)
		expect(input.checked).toBe(true)

		expect(chip.toggle()).toBe(false)
		expect(selected.value).toBe(false)

		input.checked = true
		input.dispatchEvent({ type: "change" })
		expect(selected.value).toBe(true)
		expect(onChange).toHaveBeenCalledTimes(1)
		expect(onChange.mock.calls[0]?.[0]).toBe(true)
	})

	it("supports showCheckmark option (static and reactive)", () => {
		const showCheckmark = new State(true)
		const chip = new BrFilterChip({ showCheckmark }, ["Filter"])
		const el = chip.element() as unknown as MockElement

		expect(el.getAttribute("br:checkmark")).toBeNull()

		showCheckmark.set(false)
		expect(el.getAttribute("br:checkmark")).toBe("false")

		showCheckmark.set(true)
		expect(el.getAttribute("br:checkmark")).toBeNull()
	})

	it("supports outlined and tonal variants and falls back on invalid values", () => {
		const variant = new State<BrChipVariant>(BrFilterChip.Variant.Tonal)
		const chip = new BrFilterChip({ variant }, ["Tag"])
		const el = chip.element() as unknown as MockElement

		expect(el.getAttribute("br:variant")).toBe("tonal")

		variant.set(BrFilterChip.Variant.Outlined)
		expect(el.getAttribute("br:variant")).toBeNull()

		variant.set("invalid" as BrChipVariant)
		expect(el.getAttribute("br:variant")).toBeNull()
	})

	it("mounts reactive leading and trailing slots without detaching the checkbox", () => {
		const leading = new State<BrIcon | undefined>(new BrIcon(Star))
		const trailing = new State<string | undefined>("12")
		const chip = new BrFilterChip({ leading, trailing }, ["Favorites"])
		const el = chip.element() as unknown as MockElement
		const input = chip.input

		expect(_findByAttr(el, "br:leading")).toBeDefined()
		expect(_findByAttr(el, "br:trailing")?.textContent).toBe("12")

		leading.set(undefined)
		trailing.set(undefined)
		expect(_findByAttr(el, "br:leading")).toBeUndefined()
		expect(_findByAttr(el, "br:trailing")).toBeUndefined()
		expect(el.children[0]).toBe(input)
	})

	it("routes id, form attributes, and ARIA attributes to the checkbox input", () => {
		const chip = new BrFilterChip({
			id: "filter-active",
			name: "status",
			value: "active",
			disabled: true,
			required: true,
			ariaLabel: "Active items",
			ariaInvalid: true,
		}, ["Active"])
		const el = chip.element() as unknown as MockElement
		const input = chip.input as unknown as MockElement

		expect(el.getAttribute("id")).toBeNull()
		expect(input.getAttribute("id")).toBe("filter-active")
		expect(input.getAttribute("name")).toBe("status")
		expect(input.getAttribute("value")).toBe("active")
		expect(input.disabled).toBe(true)
		expect(input.required).toBe(true)
		expect(input.getAttribute("aria-label")).toBe("Active items")
		expect(input.getAttribute("aria-invalid")).toBe("true")
	})

	it("inherits scoped defaults via BrFilterChip.Default and cleans up on remove()", () => {
		const selected = new State(false)
		const chip = new BrFilterChip({ selected }, ["Scoped"])
		const host = new BrElement("div", {}, [
			new BrFilterChip.Default(
				{ variant: BrFilterChip.Variant.Tonal, showCheckmark: false },
				{},
				[chip]
			),
		])
		host.element()
		const el = chip.element() as unknown as MockElement

		expect(el.getAttribute("br:variant")).toBe("tonal")
		expect(el.getAttribute("br:checkmark")).toBe("false")

		chip.remove()
		selected.set(true)
		expect(chip.input).toBeUndefined()
	})
})

describe("BrInputChip", () => {
	beforeEach(() => {
		document.body.replaceChildren()
	})

	it("renders action button, leading slot, label, and optional remove button", () => {
		const onRemove = vi.fn()
		const chip = new BrInputChip({
			leading: new BrIcon(Star),
			onRemove,
		}, ["Alice"])
		const el = chip.element() as unknown as MockElement

		expect(el.tagName).toBe("DIV")
		expect(el.classList.contains("br:chip")).toBe(true)
		expect(chip.action).toBeDefined()
		expect(chip.removeButton).toBeDefined()
		expect(_findByAttr(el, "br:leading")).toBeDefined()
		expect(_findByAttr(el, "br:label")?.textContent).toBe("Alice")
		expect((chip.removeButton as unknown as MockElement).getAttribute("aria-label")).toBe("Remove")
	})

	it("only fires onRemove on remove click or Backspace/Delete and never self-removes", () => {
		const onClick = vi.fn()
		const onRemove = vi.fn()
		const chip = new BrInputChip({ onClick, onRemove }, ["Tag"])
		const el = chip.element() as unknown as MockElement
		document.body.append(el as unknown as Node)

		const removeBtn = chip.removeButton as unknown as MockElement
		const actionBtn = chip.action as unknown as MockElement

		const clickEv = { type: "click", stopPropagation: vi.fn() }
		removeBtn.dispatchEvent(clickEv)
		expect(onRemove).toHaveBeenCalledTimes(1)
		expect(onClick).not.toHaveBeenCalled()
		expect(el.parentNode).toBe(document.body)

		const keyEv = { type: "keydown", key: "Backspace", preventDefault: vi.fn() }
		actionBtn.dispatchEvent(keyEv)
		expect(onRemove).toHaveBeenCalledTimes(2)
		expect(keyEv.preventDefault).toHaveBeenCalledTimes(1)
		expect(el.parentNode).toBe(document.body)

		const delEv = { type: "keydown", key: "Delete", preventDefault: vi.fn() }
		removeBtn.dispatchEvent(delEv)
		expect(onRemove).toHaveBeenCalledTimes(3)
		expect(el.parentNode).toBe(document.body)
	})

	it("supports clickable and selectable modes with aria-pressed and onSelect", () => {
		const selected = new State(false)
		const onClick = vi.fn()
		const onSelect = vi.fn()
		const chip = new BrInputChip({ selected, onClick, onSelect }, ["Design"])
		chip.element()
		const actionBtn = chip.action as unknown as MockElement

		expect(actionBtn.getAttribute("aria-pressed")).toBe("false")

		actionBtn.dispatchEvent({ type: "click" })
		expect(onClick).toHaveBeenCalledTimes(1)
		expect(onSelect).toHaveBeenCalledTimes(1)
		expect(onSelect.mock.calls[0]?.[0]).toBe(true)
		expect(selected.value).toBe(true)
		expect(actionBtn.getAttribute("aria-pressed")).toBe("true")

		const clickableOnly = new BrInputChip({ onClick }, ["Static"])
		clickableOnly.element()
		expect((clickableOnly.action as unknown as MockElement).getAttribute("aria-pressed")).toBeNull()
	})

	it("uses localized remove label from BrConfig and respects custom labels.remove", () => {
		let chip!: BrInputChip
		const cfg = new BrConfig({ locale: idID }, [
			(chip = new BrInputChip({ onRemove: () => {} }, ["Halo"])),
		])
		cfg.element()
		expect((chip.removeButton as unknown as MockElement).getAttribute("aria-label"))
			.toBe(idID.common.remove)

		const custom = new BrInputChip({
			labels: { remove: "Remove Alice" },
			onRemove: () => {},
		}, ["Alice"])
		custom.element()
		expect((custom.removeButton as unknown as MockElement).getAttribute("aria-label"))
			.toBe("Remove Alice")
	})

	it("blocks interactions when disabled", () => {
		const onClick = vi.fn()
		const onSelect = vi.fn()
		const onRemove = vi.fn()
		const chip = new BrInputChip({
			disabled: true,
			selectable: true,
			onClick,
			onSelect,
			onRemove,
		}, ["Locked"])
		const el = chip.element() as unknown as MockElement
		const actionBtn = chip.action as unknown as MockElement
		const removeBtn = chip.removeButton as unknown as MockElement

		expect(el.getAttribute("aria-disabled")).toBe("true")
		expect(actionBtn.disabled).toBe(true)
		expect(removeBtn.disabled).toBe(true)

		actionBtn.dispatchEvent({ type: "click" })
		removeBtn.dispatchEvent({ type: "click", stopPropagation: vi.fn() })
		actionBtn.dispatchEvent({ type: "keydown", key: "Backspace", preventDefault: vi.fn() })

		expect(onClick).not.toHaveBeenCalled()
		expect(onSelect).not.toHaveBeenCalled()
		expect(onRemove).not.toHaveBeenCalled()
	})
})

describe("chip.scss", () => {
	it("compiles without error and outputs expected chip selectors and tokens", () => {
		const result = compile("src/components/chip/chip.scss")
		expect(result.css).toContain(".br\\:chip")
		expect(result.css).toContain("[br\\:variant=tonal]")
		expect(result.css).toContain("min-height: var(--br-chip-height, var(--br-config-space-xxl))")
		expect(result.css).toContain("--br-chip-border-radius: 0.75rem")
		expect(result.css).toContain("--br-chip-icon-size: 1.25rem")
		expect(result.css).toContain("br\\:checkmark")
	})
})
