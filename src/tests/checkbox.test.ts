import { beforeEach, describe, expect, it } from "vitest"
import type { StateData } from "../utils/state"
import type { MockTextNode } from "./_mock-dom"
import { MockElement } from "./_mock-dom"
import { Check } from "../enums/icons.enum"
import { BrComponent } from "../components/component"
import { BrText } from "../components/text"
import { BrCheckBox } from "../components/checkbox"
import { State } from "../utils/state"

describe("BrCheckBox", () => {
	beforeEach(() => {
		document.body.replaceChildren()
	})

	it("exports Classes constants", () => {
		expect(BrCheckBox.Classes.CheckBox).toBe("br:checkbox")
	})

	it("renders label, checkbox input, and indicator box with Icons.Check", () => {
		const cb = new BrCheckBox()
		const el = cb.element() as unknown as MockElement

		expect(el.tagName).toBe("LABEL")
		expect(el.classList.contains("br:checkbox")).toBe(true)
		expect(el.children.length).toBe(2)

		const input = el.children[0] as MockElement
		const box = el.children[1] as MockElement
		const svg = box.children[0] as MockElement
		const path = svg.children[0] as MockElement

		expect(input.tagName).toBe("INPUT")
		expect(input.type).toBe("checkbox")
		expect(input.getAttribute("type")).toBe("checkbox")
		expect(cb.input).toBe(input)
		expect(cb.checked).toBe(false)
		expect(cb.indeterminate).toBe(false)
		expect(cb.name).toBe("")
		expect(cb.value).toBe("on")

		expect(box.tagName).toBe("SPAN")
		expect(box.getAttribute("aria-hidden")).toBe("true")
		expect(box.children.length).toBe(1)
		expect(svg.tagName).toBe("SVG")
		expect(svg.classList.contains("br:icon")).toBe(true)
		expect(svg.getAttribute("viewBox")).toBe("0 0 16 16")
		expect(path.tagName).toBe("PATH")
		expect(path.getAttribute("d")).toBe(Check)

		const emptyChildrenCb = new BrCheckBox([])
		const emptyEl = emptyChildrenCb.element() as unknown as MockElement
		expect(emptyEl.children.length).toBe(2)
	})

	it("renders static and reactive label children without detaching input or box", () => {
		const text = new State("Subscribe")
		const child1 = new BrText(text)
		const children = new State<StateData<BrComponent<any>>[] | undefined>([child1])
		const cb = new BrCheckBox(children)
		const el = cb.element() as unknown as MockElement

		expect(el.children.length).toBe(3)
		const input = el.children[0] as MockElement
		const box = el.children[1] as MockElement
		const labelSpan = el.children[2] as MockElement
		expect(labelSpan.tagName).toBe("SPAN")
		expect((labelSpan.children[0] as MockTextNode).nodeValue).toBe("Subscribe")

		text.set("Subscribed")
		expect((labelSpan.children[0] as MockTextNode).nodeValue).toBe("Subscribed")
		expect(el.children[0]).toBe(input)
		expect(el.children[1]).toBe(box)

		let removed = false
		child1.onRemove(() => {
			removed = true
		})
		children.set([new BrText("Accept terms")])
		expect(removed).toBe(true)
		expect(el.children[0]).toBe(input)
		expect(el.children[1]).toBe(box)
		expect(el.children[2]).toBe(labelSpan)
		expect((labelSpan.children[0] as MockTextNode).nodeValue).toBe("Accept terms")

		children.set([])
		expect(el.children.length).toBe(2)
		expect(labelSpan.removed).toBe(true)
		expect(el.children[0]).toBe(input)
		expect(el.children[1]).toBe(box)

		children.set([new BrText("Restored")])
		expect(el.children.length).toBe(3)
		expect(el.children[0]).toBe(input)
		expect(el.children[1]).toBe(box)
		expect(((el.children[2] as MockElement).children[0] as MockTextNode).nodeValue).toBe(
			"Restored"
		)

		children.set(undefined)
		expect(el.children.length).toBe(2)
	})

	it("applies static and reactive input attributes and ARIA properties", () => {
		const id = new State<string | undefined>("agree-id")
		const name = new State<string | undefined>("agree")
		const value = new State<string | undefined>("yes")
		const disabled = new State<boolean | undefined>(false)
		const required = new State<boolean | undefined>(true)
		const ariaLabel = new State<string | undefined>("Agree")
		const ariaLabelledBy = new State<string | undefined>("agree-lbl")
		const ariaDescribedBy = new State<string | undefined>("agree-desc")
		const ariaInvalid = new State<boolean | undefined>(false)

		const cb = new BrCheckBox([new BrText("Agree")], {
			id,
			name,
			value,
			disabled,
			required,
			ariaLabel,
			ariaLabelledBy,
			ariaDescribedBy,
			ariaInvalid,
		})
		const el = cb.element() as unknown as MockElement
		const input = el.children[0] as MockElement

		expect(input.getAttribute("id")).toBe("agree-id")
		expect(input.getAttribute("name")).toBe("agree")
		expect(input.name).toBe("agree")
		expect(input.getAttribute("value")).toBe("yes")
		expect(input.value).toBe("yes")
		expect(input.disabled).toBe(false)
		expect(input.required).toBe(true)
		expect(input.getAttribute("aria-label")).toBe("Agree")
		expect(input.getAttribute("aria-labelledby")).toBe("agree-lbl")
		expect(input.getAttribute("aria-describedby")).toBe("agree-desc")
		expect(input.getAttribute("aria-invalid")).toBeNull()

		value.set("")
		expect(input.getAttribute("value")).toBe("")
		expect(cb.value).toBe("")

		value.set(undefined)
		expect(input.getAttribute("value")).toBeNull()
		expect(cb.value).toBe("on")

		name.set("")
		id.set(undefined)
		disabled.set(true)
		required.set(false)
		ariaLabel.set("")
		ariaLabelledBy.set(undefined)
		ariaDescribedBy.set("")
		ariaInvalid.set(true)

		expect(input.getAttribute("name")).toBeNull()
		expect(cb.name).toBe("")
		expect(input.getAttribute("id")).toBeNull()
		expect(input.disabled).toBe(true)
		expect(input.required).toBe(false)
		expect(input.getAttribute("aria-label")).toBeNull()
		expect(input.getAttribute("aria-labelledby")).toBeNull()
		expect(input.getAttribute("aria-describedby")).toBeNull()
		expect(input.getAttribute("aria-invalid")).toBe("true")
	})

	it("two-way syncs reactive checked and indeterminate without clobbering on attr updates", () => {
		const checked = new State(false)
		const indeterminate = new State(true)
		const disabled = new State(false)
		const cb = new BrCheckBox([new BrText("Select all")], {
			checked,
			indeterminate,
			disabled,
		})
		const el = cb.element() as unknown as MockElement
		const input = el.children[0] as MockElement

		expect(input.checked).toBe(false)
		expect(input.indeterminate).toBe(true)

		checked.set(true)
		expect(input.checked).toBe(true)

		// Simulates user clicking an indeterminate checkbox: browser clears indeterminate
		input.checked = false
		input.indeterminate = false
		input.dispatchEvent({ type: "change", bubbles: true })

		expect(checked.value).toBe(false)
		expect(indeterminate.value).toBe(false)

		indeterminate.set(true)
		expect(input.indeterminate).toBe(true)

		// Unmanaged checked/indeterminate must survive unrelated attribute State updates
		const unmanagedDisabled = new State(false)
		const unmanaged = new BrCheckBox([new BrText("Unmanaged")], {
			checked: false,
			indeterminate: false,
			disabled: unmanagedDisabled,
		})
		const unmanagedEl = unmanaged.element() as unknown as MockElement
		const unmanagedInput = unmanagedEl.children[0] as MockElement
		unmanagedInput.checked = true
		unmanagedInput.indeterminate = true
		unmanagedDisabled.set(true)
		expect(unmanagedInput.checked).toBe(true)
		expect(unmanagedInput.indeterminate).toBe(true)
	})

	it("supports public getters/setters and toggle() before and after mount", () => {
		const pre = new BrCheckBox(undefined, { name: "pre", value: "v1" })
		expect(pre.input).toBeUndefined()
		expect(pre.name).toBe("pre")
		expect(pre.value).toBe("v1")
		expect(pre.checked).toBe(false)
		expect(pre.indeterminate).toBe(false)

		pre.checked = true
		pre.indeterminate = true
		expect(pre.checked).toBe(true)
		expect(pre.indeterminate).toBe(true)

		const preEl = pre.element() as unknown as MockElement
		const preInput = preEl.children[0] as MockElement
		expect(preInput.checked).toBe(true)
		expect(preInput.indeterminate).toBe(true)

		const toggledOff = pre.toggle()
		expect(toggledOff).toBe(false)
		expect(pre.checked).toBe(false)
		expect(pre.indeterminate).toBe(false)
		expect(preInput.checked).toBe(false)
		expect(preInput.indeterminate).toBe(false)

		const checked = new State(false)
		const indeterminate = new State(true)
		const events: string[] = []
		checked.subscribe(v => events.push(`checked:${v}`))
		indeterminate.subscribe(v => events.push(`indet:${v}`))

		const synced = new BrCheckBox(undefined, { checked, indeterminate })
		synced.element()
		const res = synced.toggle(true)
		expect(res).toBe(true)
		expect(checked.value).toBe(true)
		expect(indeterminate.value).toBe(false)
		expect(events).toEqual(["checked:true", "indet:false"])
	})

	it("bubbles change events from input to label events listener", () => {
		let receivedTarget: unknown
		let receivedCurrentTarget: unknown
		const cb = new BrCheckBox([new BrText("Notify")], {
			events: {
				change: (ev) => {
					receivedTarget = ev.target
					receivedCurrentTarget = ev.currentTarget
				},
			},
		})
		const el = cb.element() as unknown as MockElement
		const input = el.children[0] as MockElement

		input.checked = true
		input.dispatchEvent({ type: "change", bubbles: true })

		expect(receivedTarget).toBe(input)
		expect(receivedCurrentTarget).toBe(el)
	})

	it("cleans up icon, children, and subscriptions on remove() and recreates", () => {
		const label = new State("Initial")
		const checked = new State(true)
		const indeterminate = new State(false)
		const disabled = new State(false)
		let childRemoved = false

		const textComp = new BrText(label, {
			onRemove: () => {
				childRemoved = true
			},
		})
		const cb = new BrCheckBox([textComp], {
			checked,
			indeterminate,
			disabled,
		})
		const el1 = cb.element() as unknown as MockElement
		const input1 = el1.children[0] as MockElement
		const box1 = el1.children[1] as MockElement
		const svg1 = box1.children[0] as MockElement
		const labelSpan1 = el1.children[2] as MockElement
		const textNode1 = labelSpan1.children[0] as MockTextNode

		expect(svg1.removed).toBe(false)

		cb.remove()
		expect(svg1.removed).toBe(true)
		expect(el1.removed).toBe(true)
		expect(childRemoved).toBe(true)
		expect(textNode1.removed).toBe(true)
		expect(cb.input).toBeUndefined()
		expect(input1.eventListeners.get("change")?.size ?? 0).toBe(0)

		// Teardown must not overwrite external States
		expect(checked.value).toBe(true)
		expect(indeterminate.value).toBe(false)

		label.set("After remove")
		checked.set(false)
		indeterminate.set(true)
		disabled.set(true)
		expect(textNode1.nodeValue).toBe("Initial")
		expect(input1.checked).toBe(true)
		expect(input1.indeterminate).toBe(false)
		expect(input1.disabled).toBe(false)

		const el2 = cb.element() as unknown as MockElement
		expect(el2).not.toBe(el1)
		const input2 = el2.children[0] as MockElement
		const labelSpan2 = el2.children[2] as MockElement
		expect(input2.checked).toBe(false)
		expect(input2.indeterminate).toBe(true)
		expect(input2.disabled).toBe(true)
		expect((labelSpan2.children[0] as MockTextNode).nodeValue).toBe("After remove")
	})
})
