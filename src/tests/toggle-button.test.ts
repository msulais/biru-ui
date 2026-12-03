import { compile } from "sass"
import { beforeEach, describe, expect, it } from "vitest"
import type { ComponentChildren } from "../components/_utils"
import type { MockTextNode } from "./_mock-dom"
import { MockElement } from "./_mock-dom"
import { BrButton } from "../components/button"
import { BrComponent } from "../components/component"
import { BrElement } from "../components/element"
import {
	BrToggleButton,
	type BrToggleButtonSize,
	type BrToggleButtonVariant,
} from "../components/toggle-button"
import { State } from "../utils/state"

describe("BrToggleButton", () => {
	beforeEach(() => {
		document.body.replaceChildren()
	})

	it("exports Attributes, Classes, Variant, and Size constants matching BrButton", () => {
		expect(BrToggleButton.Attributes).toBe(BrButton.Attributes)
		expect(BrToggleButton.Classes).toBe(BrButton.Classes)
		expect(BrToggleButton.Variant).toBe(BrButton.Variant)
		expect(BrToggleButton.Size).toBe(BrButton.Size)
	})

	it("renders label with br:button class, checkbox input, and direct children", () => {
		const btn = new BrToggleButton({}, ["Bold"])
		const el = btn.element() as unknown as MockElement

		expect(el.tagName).toBe("LABEL")
		expect(el.classList.contains("br:button")).toBe(true)
		expect(el.getAttribute("br:variant")).toBeNull()
		expect(el.getAttribute("br:size")).toBeNull()
		expect(el.children.length).toBe(2)

		const input = el.children[0] as MockElement
		const text = el.children[1] as MockTextNode
		expect(input.tagName).toBe("INPUT")
		expect(input.type).toBe("checkbox")
		expect(input.getAttribute("type")).toBe("checkbox")
		expect(input.checked).toBe(false)
		expect(btn.input).toBe(input)
		expect(btn.checked).toBe(false)
		expect(btn.name).toBe("")
		expect(btn.value).toBe("on")
		expect(text.nodeValue).toBe("Bold")

		const emptyBtn = new BrToggleButton()
		const emptyEl = emptyBtn.element() as unknown as MockElement
		expect(emptyEl.children.length).toBe(1)
	})

	it("uses variant='filled' when checked and restores configured variant when unchecked", () => {
		const initiallyChecked = new BrToggleButton({ checked: true }, ["Pinned"])
		const initialEl = initiallyChecked.element() as unknown as MockElement
		expect(initialEl.getAttribute("br:variant")).toBe("filled")

		const cases: [BrToggleButtonVariant[], string][] = [
			[[BrToggleButton.Variant.Outlined], "outlined"],
			[[BrToggleButton.Variant.Tonal, BrToggleButton.Variant.Colored], "tonal colored"],
			[[BrToggleButton.Variant.Transparent], "transparent"],
		]
		for (const [variant, expectedUnchecked] of cases) {
			const checked = new State(false)
			const btn = new BrToggleButton({ variant, checked }, ["Item"])
			const el = btn.element() as unknown as MockElement

			expect(el.getAttribute("br:variant")).toBe(expectedUnchecked)

			checked.set(true)
			expect(el.getAttribute("br:variant")).toBe("filled")

			checked.set(false)
			expect(el.getAttribute("br:variant")).toBe(expectedUnchecked)
		}

		// Preserves Icon alongside Filled when checked
		const iconChecked = new State(false)
		const iconOnly = new BrToggleButton({
			variant: [BrToggleButton.Variant.Icon],
			checked: iconChecked,
		}, [])
		const iconOnlyEl = iconOnly.element() as unknown as MockElement
		expect(iconOnlyEl.getAttribute("br:variant")).toBe("icon")
		iconChecked.set(true)
		expect(iconOnlyEl.getAttribute("br:variant")).toBe("icon filled")
		iconChecked.set(false)
		expect(iconOnlyEl.getAttribute("br:variant")).toBe("icon")

		const iconOutlined = new BrToggleButton({
			variant: [BrToggleButton.Variant.Icon, BrToggleButton.Variant.Outlined],
			checked: iconChecked,
		}, [])
		const iconOutlinedEl = iconOutlined.element() as unknown as MockElement
		expect(iconOutlinedEl.getAttribute("br:variant")).toBe("icon outlined")
		iconChecked.set(true)
		expect(iconOutlinedEl.getAttribute("br:variant")).toBe("icon filled")
		iconChecked.set(false)
		expect(iconOutlinedEl.getAttribute("br:variant")).toBe("icon outlined")
	})

	it("two-way syncs reactive checked, variant, and size without clobbering uncontrolled state", () => {
		const checked = new State(false)
		const variant = new State<BrToggleButtonVariant[] | undefined>([
			BrToggleButton.Variant.Outlined,
		])
		const size = new State<BrToggleButtonSize | undefined>(BrToggleButton.Size.Small)
		const btn = new BrToggleButton({ checked, variant, size }, ["Filter"])
		const el = btn.element() as unknown as MockElement
		const input = el.children[0] as MockElement

		expect(input.checked).toBe(false)
		expect(el.getAttribute("br:variant")).toBe("outlined")
		expect(el.getAttribute("br:size")).toBe("small")

		input.checked = true
		input.dispatchEvent({ type: "change", bubbles: true })
		expect(checked.value).toBe(true)
		expect(el.getAttribute("br:variant")).toBe("filled")

		// Variant changes while checked keep filled active, then reveal updated base on uncheck
		variant.set([BrToggleButton.Variant.Tonal])
		expect(el.getAttribute("br:variant")).toBe("filled")

		size.set(BrToggleButton.Size.Large)
		expect(el.getAttribute("br:size")).toBe("large")

		checked.set(false)
		expect(input.checked).toBe(false)
		expect(el.getAttribute("br:variant")).toBe("tonal")

		variant.set(undefined)
		size.set(undefined)
		expect(el.getAttribute("br:variant")).toBeNull()
		expect(el.getAttribute("br:size")).toBeNull()

		// Uncontrolled checked state survives unrelated attribute State updates
		const disabled = new State(false)
		const uncontrolled = new BrToggleButton({
			variant: [BrToggleButton.Variant.Outlined],
			checked: false,
			disabled,
		}, ["Uncontrolled"])
		const uncEl = uncontrolled.element() as unknown as MockElement
		const uncInput = uncEl.children[0] as MockElement
		uncInput.checked = true
		uncInput.dispatchEvent({ type: "change", bubbles: true })
		expect(uncEl.getAttribute("br:variant")).toBe("filled")

		disabled.set(true)
		expect(uncInput.checked).toBe(true)
		expect(uncEl.getAttribute("br:variant")).toBe("filled")
	})

	it("supports public getters/setters and toggle() before and after mount", () => {
		const pre = new BrToggleButton({
			name: "bold",
			value: "yes",
			variant: [BrToggleButton.Variant.Outlined],
		}, ["B"])
		expect(pre.input).toBeUndefined()
		expect(pre.name).toBe("bold")
		expect(pre.value).toBe("yes")
		expect(pre.checked).toBe(false)

		pre.checked = true
		expect(pre.checked).toBe(true)

		const el = pre.element() as unknown as MockElement
		const input = el.children[0] as MockElement
		expect(input.checked).toBe(true)
		expect(el.getAttribute("br:variant")).toBe("filled")

		expect(pre.toggle()).toBe(false)
		expect(pre.checked).toBe(false)
		expect(input.checked).toBe(false)
		expect(el.getAttribute("br:variant")).toBe("outlined")

		expect(pre.toggle(true)).toBe(true)
		expect(pre.checked).toBe(true)
		expect(input.checked).toBe(true)
		expect(el.getAttribute("br:variant")).toBe("filled")

		const checked = new State(false)
		const events: boolean[] = []
		checked.subscribe(v => events.push(v))

		const synced = new BrToggleButton({ checked }, ["Sync"])
		const syncedEl = synced.element() as unknown as MockElement
		expect(synced.toggle()).toBe(true)
		expect(syncedEl.getAttribute("br:variant")).toBe("filled")
		expect(synced.toggle(true)).toBe(true)
		expect(synced.toggle(false)).toBe(false)
		expect(syncedEl.getAttribute("br:variant")).toBeNull()
		expect(checked.value).toBe(false)
		expect(events).toEqual([true, false])
	})

	it("applies static and reactive input attributes and ARIA properties without duplicating id", () => {
		const id = new State<string | undefined>("pin-toggle")
		const name = new State<string | undefined>("pin")
		const value = new State<string | undefined>("pinned")
		const disabled = new State<boolean | undefined>(false)
		const required = new State<boolean | undefined>(true)
		const ariaLabel = new State<string | undefined>("Pin item")
		const ariaLabelledBy = new State<string | undefined>("pin-lbl")
		const ariaDescribedBy = new State<string | undefined>("pin-desc")
		const ariaInvalid = new State<boolean | undefined>(false)

		const btn = new BrToggleButton({
			id,
			name,
			value,
			disabled,
			required,
			ariaLabel,
			ariaLabelledBy,
			ariaDescribedBy,
			ariaInvalid,
		}, ["Pin"])
		const el = btn.element() as unknown as MockElement
		const input = el.children[0] as MockElement

		expect(el.getAttribute("id")).toBeNull()
		expect(input.getAttribute("id")).toBe("pin-toggle")
		expect(input.getAttribute("name")).toBe("pin")
		expect(btn.name).toBe("pin")
		expect(input.getAttribute("value")).toBe("pinned")
		expect(btn.value).toBe("pinned")
		expect(input.disabled).toBe(false)
		expect(input.required).toBe(true)
		expect(input.getAttribute("aria-label")).toBe("Pin item")
		expect(input.getAttribute("aria-labelledby")).toBe("pin-lbl")
		expect(input.getAttribute("aria-describedby")).toBe("pin-desc")
		expect(input.getAttribute("aria-invalid")).toBeNull()

		value.set("")
		expect(input.getAttribute("value")).toBe("")
		expect(btn.value).toBe("")

		value.set(undefined)
		expect(input.getAttribute("value")).toBeNull()
		expect(btn.value).toBe("on")

		name.set("")
		id.set(undefined)
		disabled.set(true)
		required.set(false)
		ariaLabel.set("")
		ariaLabelledBy.set(undefined)
		ariaDescribedBy.set("")
		ariaInvalid.set(true)

		expect(input.getAttribute("name")).toBeNull()
		expect(btn.name).toBe("")
		expect(input.getAttribute("id")).toBeNull()
		expect(input.disabled).toBe(true)
		expect(input.required).toBe(false)
		expect(input.getAttribute("aria-label")).toBeNull()
		expect(input.getAttribute("aria-labelledby")).toBeNull()
		expect(input.getAttribute("aria-describedby")).toBeNull()
		expect(input.getAttribute("aria-invalid")).toBe("true")
	})

	it("bubbles change events from input to label events listener", () => {
		let receivedTarget: unknown
		let receivedCurrentTarget: unknown
		const btn = new BrToggleButton({
			events: {
				change: (ev) => {
					receivedTarget = ev.target
					receivedCurrentTarget = ev.currentTarget
				},
			},
		}, ["Mute"])
		const el = btn.element() as unknown as MockElement
		const input = el.children[0] as MockElement

		input.checked = true
		input.dispatchEvent({ type: "change", bubbles: true })

		expect(receivedTarget).toBe(input)
		expect(receivedCurrentTarget).toBe(el)
	})

	it("updates static and reactive children without detaching input", () => {
		const text = new State("Bookmark")
		const child1 = new BrComponent(() => document.createTextNode(text.value), {
			effect: (ref) => {
				ref.nodeValue = text.value
			},
		})
		const children = new State<ComponentChildren | undefined>([child1])
		const btn = new BrToggleButton({}, children)
		const el = btn.element() as unknown as MockElement
		const input = el.children[0] as MockElement

		expect(el.children.length).toBe(2)
		expect((el.children[1] as MockTextNode).nodeValue).toBe("Bookmark")

		text.set("Bookmarked")
		expect((el.children[1] as MockTextNode).nodeValue).toBe("Bookmarked")
		expect(el.children[0]).toBe(input)
		expect(input.removed).toBe(false)

		let removed = false
		child1.onRemove(() => {
			removed = true
		})
		children.set(["Saved"])
		expect(removed).toBe(true)
		expect(el.children[0]).toBe(input)
		expect(input.removed).toBe(false)
		expect((el.children[1] as MockTextNode).nodeValue).toBe("Saved")

		children.set([])
		expect(el.children.length).toBe(1)
		expect(el.children[0]).toBe(input)
		expect(input.removed).toBe(false)

		children.set(["Restored"])
		expect(el.children.length).toBe(2)
		expect(el.children[0]).toBe(input)
		expect((el.children[1] as MockTextNode).nodeValue).toBe("Restored")

		children.set(undefined)
		expect(el.children.length).toBe(1)
		expect(el.children[0]).toBe(input)
	})

	it("extends BrElement and supports className, attributes, and parts.input", () => {
		const rootClass = new State<string | undefined>("toggle-custom")
		const inputClass = new State<string | undefined>("toggle-input-a")
		const btn = new BrToggleButton({
			id: "toggle-id",
			className: rootClass,
			attributes: { "data-action": "pin" },
			parts: {
				input: {
					className: inputClass,
					attributes: { "data-part": "input" },
				},
			},
		}, ["Pin"])

		expect(btn).toBeInstanceOf(BrElement)
		const el = btn.element() as unknown as MockElement
		const input = el.children[0] as MockElement

		expect(el.classList.contains("br:button")).toBe(true)
		expect(el.classList.contains("toggle-custom")).toBe(true)
		expect(el.getAttribute("data-action")).toBe("pin")
		expect(el.getAttribute("id")).toBeNull()
		expect(input.getAttribute("id")).toBe("toggle-id")
		expect(input.getAttribute("data-part")).toBe("input")
		expect(input.classList.contains("toggle-input-a")).toBe(true)

		rootClass.set("toggle-updated")
		inputClass.set("toggle-input-b")
		expect(el.classList.contains("toggle-updated")).toBe(true)
		expect(input.classList.contains("toggle-input-b")).toBe(true)

		btn.remove()
		inputClass.set("after-remove")
		expect(input.classList.contains("after-remove")).toBe(false)

		const reopened = btn.element() as unknown as MockElement
		expect((reopened.children[0] as MockElement).classList.contains("after-remove")).toBe(true)
		btn.remove()
	})

	it("cleans up children, listeners, and subscriptions on remove() and recreates", () => {
		const label = new State("Active")
		const checked = new State(true)
		const variant = new State<BrToggleButtonVariant[]>([BrToggleButton.Variant.Outlined])
		const disabled = new State(false)
		let childRemoved = false

		const textComp = new BrComponent(() => document.createTextNode(label.value), {
			effect: (ref) => {
				ref.nodeValue = label.value
			},
			onRemove: () => {
				childRemoved = true
			},
		})
		const btn = new BrToggleButton({ checked, variant, disabled }, [textComp])
		const el1 = btn.element() as unknown as MockElement
		const input1 = el1.children[0] as MockElement
		const textNode1 = el1.children[1] as MockTextNode

		expect(el1.getAttribute("br:variant")).toBe("filled")

		btn.remove()
		expect(el1.removed).toBe(true)
		expect(childRemoved).toBe(true)
		expect(textNode1.removed).toBe(true)
		expect(btn.input).toBeUndefined()
		expect(input1.eventListeners.get("change")?.size ?? 0).toBe(0)
		expect(checked.value).toBe(true)

		label.set("After remove")
		checked.set(false)
		disabled.set(true)
		expect(textNode1.nodeValue).toBe("Active")
		expect(input1.checked).toBe(true)
		expect(input1.disabled).toBe(false)
		expect(el1.getAttribute("br:variant")).toBe("filled")

		const el2 = btn.element() as unknown as MockElement
		expect(el2).not.toBe(el1)
		const input2 = el2.children[0] as MockElement
		expect(input2.checked).toBe(false)
		expect(input2.disabled).toBe(true)
		expect(el2.getAttribute("br:variant")).toBe("outlined")
		expect((el2.children[1] as MockTextNode).nodeValue).toBe("After remove")
	})

	it("compiles button.scss with checkbox overlay, focus-visible, disabled, and hover rules", () => {
		const scssUrl = new URL("../components/button.scss", import.meta.url)
		const scssPath = decodeURIComponent(scssUrl.pathname).replace(/^\/([A-Za-z]:)/, "$1")
		const { css } = compile(scssPath)

		expect(css).toContain('.br\\:button > input[type=checkbox]')
		expect(css).toContain(':focus-visible')
		expect(css).toContain(':where(:has(> input[type=checkbox]:disabled))')
		expect(css).toContain(':where(:not(:has(> input[type=checkbox]:disabled)))')
	})
})
