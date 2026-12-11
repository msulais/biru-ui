import { beforeEach, describe, expect, it } from "vitest"
import type { ComponentChildren } from "../components/_utils"
import type { MockTextNode } from "./_mock-dom"
import { MockElement } from "./_mock-dom"
import { BrComponent } from "../components/component/component"
import { BrElement } from "../components/element/element"
import {
	BrRadioButton,
	type BrRadioButtonOptions,
	type BrRadioButtonSize,
} from "../components/radio-button/radio-button"
import { State } from "../utils/state"

describe("BrRadioButton", () => {
	beforeEach(() => {
		document.body.replaceChildren()
	})

	it("exports static constants", () => {
		expect(BrRadioButton.Classes.RadioButton).toBe("br:radio-button")
		expect(BrRadioButton.Attributes.Size).toBe("br:size")
		expect(BrRadioButton.Size).toEqual({
			Small: "small",
			Medium: "medium",
		})
	})

	it("requires non-empty [name] attribute at construction and on reactive updates", () => {
		expect(() => new BrRadioButton({ name: "" })).toThrow(TypeError)
		expect(() => new BrRadioButton({ name: "   " })).toThrow(TypeError)
		expect(
			() => new BrRadioButton({} as unknown as BrRadioButtonOptions)
		).toThrow(TypeError)
		expect(
			() => new BrRadioButton(undefined as unknown as BrRadioButtonOptions)
		).toThrow(TypeError)

		const nameState = new State("valid-group")
		const radio = new BrRadioButton({ name: nameState }, ["Option"])
		const el = radio.element() as unknown as MockElement
		const input = el.children[0] as MockElement

		expect(input.getAttribute("name")).toBe("valid-group")
		expect(input.name).toBe("valid-group")
		expect(() => nameState.set("")).toThrow(TypeError)
		radio.remove()
	})

	it("renders label, radio input, and empty CSS-styled circle without SVG icon", () => {
		const radio = new BrRadioButton({ name: "choice" })
		const el = radio.element() as unknown as MockElement

		expect(el.tagName).toBe("LABEL")
		expect(el.classList.contains("br:radio-button")).toBe(true)
		expect(el.getAttribute("br:size")).toBe("medium")
		expect(el.children.length).toBe(2)

		const input = el.children[0] as MockElement
		const circle = el.children[1] as MockElement

		expect(input.tagName).toBe("INPUT")
		expect(input.type).toBe("radio")
		expect(input.getAttribute("type")).toBe("radio")
		expect(input.getAttribute("name")).toBe("choice")
		expect(radio.input).toBe(input)
		expect(radio.checked).toBe(false)
		expect(radio.name).toBe("choice")
		expect(radio.value).toBe("on")

		expect(circle.tagName).toBe("SPAN")
		expect(circle.getAttribute("aria-hidden")).toBe("true")
		expect(circle.children.length).toBe(0)

		radio.remove()
	})

	it("renders static and reactive label children without detaching input or circle", () => {
		const text = new State("First")
		const child1 = new BrComponent(() => document.createTextNode(text.value), {
			effect: (ref) => {
				ref.nodeValue = text.value
			},
		})
		const children = new State<ComponentChildren | undefined>([child1])
		const radio = new BrRadioButton({ name: "opts" }, children)
		const el = radio.element() as unknown as MockElement

		expect(el.children.length).toBe(3)
		const input = el.children[0] as MockElement
		const circle = el.children[1] as MockElement
		const labelSpan = el.children[2] as MockElement
		expect(labelSpan.tagName).toBe("SPAN")
		expect((labelSpan.children[0] as MockTextNode).nodeValue).toBe("First")

		text.set("Updated")
		expect((labelSpan.children[0] as MockTextNode).nodeValue).toBe("Updated")
		expect(el.children[0]).toBe(input)
		expect(el.children[1]).toBe(circle)

		let removed = false
		child1.onRemove(() => {
			removed = true
		})
		children.set(["Second"])
		expect(removed).toBe(true)
		expect(el.children[0]).toBe(input)
		expect(el.children[1]).toBe(circle)
		expect(el.children[2]).toBe(labelSpan)
		expect((labelSpan.children[0] as MockTextNode).nodeValue).toBe("Second")

		children.set([])
		expect(el.children.length).toBe(2)
		expect(labelSpan.removed).toBe(true)

		children.set(undefined)
		expect(el.children.length).toBe(2)
		radio.remove()
	})

	it("applies static and reactive attributes, ARIA properties, and non-clobbering state", () => {
		const name = new State("plan")
		const id = new State<string | undefined>("plan-pro")
		const value = new State<string | undefined>("pro")
		const disabled = new State<boolean | undefined>(false)
		const required = new State<boolean | undefined>(true)
		const ariaLabel = new State<string | undefined>("Pro plan")
		const ariaLabelledBy = new State<string | undefined>("pro-lbl")
		const ariaDescribedBy = new State<string | undefined>("pro-desc")
		const ariaInvalid = new State<boolean | undefined>(false)

		const radio = new BrRadioButton({
			name,
			id,
			value,
			disabled,
			required,
			ariaLabel,
			ariaLabelledBy,
			ariaDescribedBy,
			ariaInvalid,
		}, ["Pro"])
		const el = radio.element() as unknown as MockElement
		const input = el.children[0] as MockElement

		expect(input.getAttribute("name")).toBe("plan")
		expect(input.getAttribute("id")).toBe("plan-pro")
		expect(input.getAttribute("value")).toBe("pro")
		expect(input.value).toBe("pro")
		expect(input.disabled).toBe(false)
		expect(input.required).toBe(true)
		expect(input.getAttribute("aria-label")).toBe("Pro plan")
		expect(input.getAttribute("aria-labelledby")).toBe("pro-lbl")
		expect(input.getAttribute("aria-describedby")).toBe("pro-desc")
		expect(input.getAttribute("aria-invalid")).toBeNull()

		value.set("")
		expect(input.getAttribute("value")).toBe("")
		expect(radio.value).toBe("")

		value.set(undefined)
		expect(input.getAttribute("value")).toBeNull()
		expect(radio.value).toBe("on")

		// Unmanaged checked must not be clobbered by unrelated attribute updates
		input.checked = true
		id.set(undefined)
		disabled.set(true)
		required.set(false)
		ariaLabel.set("")
		ariaLabelledBy.set(undefined)
		ariaDescribedBy.set("")
		ariaInvalid.set(true)

		expect(input.checked).toBe(true)
		expect(input.getAttribute("id")).toBeNull()
		expect(input.disabled).toBe(true)
		expect(input.required).toBe(false)
		expect(input.getAttribute("aria-label")).toBeNull()
		expect(input.getAttribute("aria-labelledby")).toBeNull()
		expect(input.getAttribute("aria-describedby")).toBeNull()
		expect(input.getAttribute("aria-invalid")).toBe("true")
		radio.remove()
	})

	it("two-way syncs checked state and unchecks peers atomically in document.body", () => {
		const c1 = new State(true)
		const c2 = new State(false)
		const c3 = new State(false)
		const notifications: string[] = []
		const selected = State.computed(() => {
			if (c1.value) {
				return "one"
			}
			if (c2.value) {
				return "two"
			}
			if (c3.value) {
				return "three"
			}
			return "none"
		})
		selected.subscribe(v => notifications.push(v))

		const r1 = new BrRadioButton({ name: "g", checked: c1 }, ["One"])
		const r2 = new BrRadioButton({ name: "g", checked: c2 }, ["Two"])
		const r3 = new BrRadioButton({ name: "g", checked: c3 }, ["Three"])
		document.body.append(
			r1.element() as unknown as Node,
			r2.element() as unknown as Node,
			r3.element() as unknown as Node
		)

		expect(r1.checked).toBe(true)
		expect(r2.checked).toBe(false)
		expect(r3.checked).toBe(false)

		// Via change event
		const r2Input = r2.input as unknown as MockElement
		r2Input.checked = true
		r2Input.dispatchEvent({ type: "change", bubbles: true })
		expect(c1.value).toBe(false)
		expect(c2.value).toBe(true)
		expect(c3.value).toBe(false)
		expect(r1.checked).toBe(false)
		expect(r2.checked).toBe(true)
		expect(notifications).toEqual(["two"])

		// Via .select()
		r3.select()
		expect(c1.value).toBe(false)
		expect(c2.value).toBe(false)
		expect(c3.value).toBe(true)
		expect(r2.checked).toBe(false)
		expect(r3.checked).toBe(true)
		expect(notifications).toEqual(["two", "three"])

		// Via .checked = true
		r1.checked = true
		expect(c1.value).toBe(true)
		expect(c3.value).toBe(false)
		expect(r3.checked).toBe(false)
		expect(notifications).toEqual(["two", "three", "one"])

		// Via reactive State.set(true)
		c2.set(true)
		expect(c1.value).toBe(false)
		expect(c2.value).toBe(true)
		expect(r1.checked).toBe(false)
		expect(r2.checked).toBe(true)
		expect(notifications).toEqual(["two", "three", "one", "two"])

		r1.remove()
		r2.remove()
		r3.remove()
	})

	it("scopes radio groups by name and ancestor <form>, and supports reactive name moves", () => {
		const nameA = new State("group-a")
		const cA1 = new State(true)
		const cA2 = new State(false)
		const cOther = new State(true)

		const form1 = new MockElement("form")
		const form2 = new MockElement("form")
		document.body.append(form1 as unknown as Node, form2 as unknown as Node)

		const a1 = new BrRadioButton({ name: nameA, checked: cA1 }, ["A1"])
		const a2 = new BrRadioButton({ name: "group-b", checked: cA2 }, ["A2"])
		const otherName = new BrRadioButton({
			name: "other",
			checked: cOther,
		}, ["Other"])
		const form1Radio = new BrRadioButton({
			name: "shared",
			checked: true,
		}, ["F1"])
		const form1Peer = new BrRadioButton({
			name: "shared",
			checked: false,
		}, ["F1 Peer"])
		const form2Radio = new BrRadioButton({
			name: "shared",
			checked: true,
		}, ["F2"])

		document.body.append(
			a1.element() as unknown as Node,
			a2.element() as unknown as Node,
			otherName.element() as unknown as Node
		)
		form1.append(form1Radio.element() as unknown as MockElement)
		form1.append(form1Peer.element() as unknown as MockElement)
		form2.append(form2Radio.element() as unknown as MockElement)

		// Selecting form1Peer unchecks form1Radio (same form), but NOT form2Radio (other form)
		form1Peer.select()
		expect(form1Radio.checked).toBe(false)
		expect(form1Peer.checked).toBe(true)
		expect(form2Radio.checked).toBe(true)

		// Check a2 in group-b, then move checked a1 into group-b via reactive name
		a2.select()
		expect(a1.checked).toBe(true)
		expect(a2.checked).toBe(true)
		expect(otherName.checked).toBe(true)

		nameA.set("group-b")
		expect(a1.checked).toBe(true)
		expect(a2.checked).toBe(false)
		expect(cA2.value).toBe(false)
		expect(otherName.checked).toBe(true)

		a1.remove()
		a2.remove()
		otherName.remove()
		form1Radio.remove()
		form1Peer.remove()
		form2Radio.remove()
	})

	it("bubbles change events, handles pre-mount state, and recreates cleanly", () => {
		let receivedTarget: unknown
		let receivedCurrentTarget: unknown
		const checked = new State(true)
		const disabled = new State(false)
		const label = new State("Choice")
		let childRemoved = false

		const radio = new BrRadioButton({
			name: "pre-group",
			value: "opt-1",
			checked,
			disabled,
			events: {
				change: (ev) => {
					receivedTarget = ev.target
					receivedCurrentTarget = ev.currentTarget
				},
			},
		}, [
			new BrComponent(() => document.createTextNode(label.value), {
				effect: (ref) => {
					ref.nodeValue = label.value
				},
				onRemove: () => {
					childRemoved = true
				},
			}),
		])

		expect(radio.input).toBeUndefined()
		expect(radio.name).toBe("pre-group")
		expect(radio.value).toBe("opt-1")
		expect(radio.checked).toBe(true)

		const el1 = radio.element() as unknown as MockElement
		const input1 = el1.children[0] as MockElement
		const labelSpan1 = el1.children[2] as MockElement
		const textNode1 = labelSpan1.children[0] as MockTextNode

		input1.dispatchEvent({ type: "change", bubbles: true })
		expect(receivedTarget).toBe(input1)
		expect(receivedCurrentTarget).toBe(el1)

		// Removed peer must not be unchecked or participate in group updates
		const peer = new BrRadioButton({ name: "pre-group" }, ["Peer"])
		document.body.append(el1 as unknown as Node, peer.element() as unknown as Node)

		radio.remove()
		expect(el1.removed).toBe(true)
		expect(childRemoved).toBe(true)
		expect(textNode1.removed).toBe(true)
		expect(radio.input).toBeUndefined()
		expect(input1.eventListeners.get("change")?.size ?? 0).toBe(0)
		// Teardown must not mutate external checked State
		expect(checked.value).toBe(true)

		peer.select()
		expect(checked.value).toBe(true)

		label.set("Updated choice")
		checked.set(false)
		disabled.set(true)
		expect(textNode1.nodeValue).toBe("Choice")
		expect(input1.disabled).toBe(false)

		const el2 = radio.element() as unknown as MockElement
		expect(el2).not.toBe(el1)
		const input2 = el2.children[0] as MockElement
		const labelSpan2 = el2.children[2] as MockElement
		expect(input2.checked).toBe(false)
		expect(input2.disabled).toBe(true)
		expect((labelSpan2.children[0] as MockTextNode).nodeValue).toBe("Updated choice")

		peer.remove()
		radio.remove()
	})

	it("extends BrElement and supports root className/attributes plus parts without duplicate id", () => {
		const rootClass = new State<string | undefined>("radio-custom")
		const inputClass = new State<string | undefined>("radio-input-a")
		const radio = new BrRadioButton({
			name: "plan",
			id: "plan-pro",
			className: rootClass,
			attributes: { "data-plan": "pro" },
			parts: {
				input: {
					id: "fallback-id",
					className: inputClass,
					attributes: { "data-part": "input" },
				},
				indicator: {
					className: "radio-dot",
					attributes: { "data-part": "indicator" },
				},
				content: {
					className: "radio-copy",
					attributes: { "data-part": "content" },
				},
			},
		}, ["Pro"])

		expect(radio).toBeInstanceOf(BrElement)
		const el = radio.element() as unknown as MockElement
		const input = el.children[0] as MockElement
		const circle = el.children[1] as MockElement
		const content = el.children[2] as MockElement

		expect(el.classList.contains("br:radio-button")).toBe(true)
		expect(el.classList.contains("radio-custom")).toBe(true)
		expect(el.getAttribute("data-plan")).toBe("pro")
		expect(el.getAttribute("id")).toBeNull()
		expect(input.getAttribute("id")).toBe("plan-pro")
		expect(input.classList.contains("radio-input-a")).toBe(true)
		expect(input.getAttribute("data-part")).toBe("input")
		expect(circle.getAttribute("aria-hidden")).toBe("true")
		expect(circle.classList.contains("radio-dot")).toBe(true)
		expect(content.classList.contains("radio-copy")).toBe(true)

		rootClass.set("radio-updated")
		inputClass.set("radio-input-b")
		expect(el.classList.contains("radio-updated")).toBe(true)
		expect(input.classList.contains("radio-input-b")).toBe(true)

		radio.remove()
		inputClass.set("after-remove")
		expect(input.classList.contains("after-remove")).toBe(false)

		const reopened = radio.element() as unknown as MockElement
		expect((reopened.children[0] as MockElement).classList.contains("after-remove")).toBe(true)
		expect((reopened.children[2] as MockElement).classList.contains("radio-copy")).toBe(true)
		radio.remove()
	})

	it("applies static and reactive size presets with medium fallback and teardown", () => {
		const smallStatic = new BrRadioButton({
			name: "compact-group",
			size: BrRadioButton.Size.Small,
		}, ["Compact"])
		const smallEl = smallStatic.element() as unknown as MockElement
		expect(smallEl.getAttribute("br:size")).toBe("small")
		smallStatic.remove()

		const size = new State<BrRadioButtonSize | undefined>(BrRadioButton.Size.Small)
		const radio = new BrRadioButton({ name: "size-group", size }, ["Reactive"])
		const el = radio.element() as unknown as MockElement
		expect(el.getAttribute("br:size")).toBe("small")

		size.set(BrRadioButton.Size.Medium)
		expect(el.getAttribute("br:size")).toBe("medium")

		size.set(undefined)
		expect(el.getAttribute("br:size")).toBe("medium")

		size.set("large" as unknown as BrRadioButtonSize)
		expect(el.getAttribute("br:size")).toBe("medium")

		radio.remove()
		size.set(BrRadioButton.Size.Small)
		expect(el.getAttribute("br:size")).toBe("medium")

		const reopened = radio.element() as unknown as MockElement
		expect(reopened.getAttribute("br:size")).toBe("small")
		radio.remove()
	})
})
