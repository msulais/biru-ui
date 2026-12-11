import { beforeEach, describe, expect, it } from "vitest"
import type { ComponentChildren } from "../components/_utils"
import type { MockTextNode } from "./_mock-dom"
import { MockElement } from "./_mock-dom"
import { Check } from "../enums/icons.enum"
import { BrComponent } from "../components/component/component"
import { BrElement } from "../components/element/element"
import { BrIcon } from "../components/icon/icon"
import { BrCheckBox, type BrCheckBoxSize } from "../components/checkbox/checkbox"
import { State } from "../utils/state"

describe("BrCheckBox", () => {
	beforeEach(() => {
		document.body.replaceChildren()
	})

	it("exports static constants", () => {
		expect(BrCheckBox.Classes.CheckBox).toBe("br:checkbox")
		expect(BrCheckBox.Attributes.Size).toBe("br:size")
		expect(BrCheckBox.Size).toEqual({
			Small: "small",
			Medium: "medium",
		})
	})

	it("renders label, checkbox input, and indicator box with Icons.Check", () => {
		const cb = new BrCheckBox({})
		const el = cb.element() as unknown as MockElement

		expect(el.tagName).toBe("LABEL")
		expect(el.classList.contains("br:checkbox")).toBe(true)
		expect(el.getAttribute("br:size")).toBe("medium")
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
		expect(svg.getAttribute("viewBox")).toBe("0 0 24 24")
		expect(path.tagName).toBe("PATH")
		expect(path.getAttribute("d")).toBe(Check)

		const emptyChildrenCb = new BrCheckBox({}, [])
		const emptyEl = emptyChildrenCb.element() as unknown as MockElement
		expect(emptyEl.children.length).toBe(2)
	})

	it("renders static and reactive label children without detaching input or box", () => {
		const text = new State("Subscribe")
		const child1 = new BrComponent(() => document.createTextNode(text.value), {
			effect: (ref) => {
				ref.nodeValue = text.value
			},
		})
		const children = new State<ComponentChildren | undefined>([child1])
		const cb = new BrCheckBox({}, children)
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
		children.set(["Accept terms"])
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

		children.set(["Restored"])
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

		const cb = new BrCheckBox({
			id,
			name,
			value,
			disabled,
			required,
			ariaLabel,
			ariaLabelledBy,
			ariaDescribedBy,
			ariaInvalid,
		}, ["Agree"])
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
		const cb = new BrCheckBox({
			checked,
			indeterminate,
			disabled,
		}, ["Select all"])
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
		const unmanaged = new BrCheckBox({
			checked: false,
			indeterminate: false,
			disabled: unmanagedDisabled,
		}, ["Unmanaged"])
		const unmanagedEl = unmanaged.element() as unknown as MockElement
		const unmanagedInput = unmanagedEl.children[0] as MockElement
		unmanagedInput.checked = true
		unmanagedInput.indeterminate = true
		unmanagedDisabled.set(true)
		expect(unmanagedInput.checked).toBe(true)
		expect(unmanagedInput.indeterminate).toBe(true)
	})

	it("supports public getters/setters and toggle() before and after mount", () => {
		const pre = new BrCheckBox({ name: "pre", value: "v1" })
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

		const synced = new BrCheckBox({ checked, indeterminate })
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
		const cb = new BrCheckBox({
			events: {
				change: (ev) => {
					receivedTarget = ev.target
					receivedCurrentTarget = ev.currentTarget
				},
			},
		}, ["Notify"])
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

		const textComp = new BrComponent(() => document.createTextNode(label.value), {
			effect: (ref) => {
				ref.nodeValue = label.value
			},
			onRemove: () => {
				childRemoved = true
			},
		})
		const cb = new BrCheckBox({
			checked,
			indeterminate,
			disabled,
		}, [textComp])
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

	it("extends BrElement on root <label> without duplicating options.id", () => {
		const rootClass = new State<string | undefined>("custom-cb")
		const rootAttr = new State<string | undefined>("active")
		const cb = new BrCheckBox({
			id: "terms-cb",
			className: rootClass,
			attributes: {
				"data-state": rootAttr,
			},
		}, ["Terms"])

		expect(cb).toBeInstanceOf(BrElement)

		const el = cb.element() as unknown as MockElement
		const input = el.children[0] as MockElement

		expect(el.classList.contains("br:checkbox")).toBe(true)
		expect(el.classList.contains("custom-cb")).toBe(true)
		expect(el.getAttribute("data-state")).toBe("active")
		expect(el.getAttribute("id")).toBeNull()
		expect(input.getAttribute("id")).toBe("terms-cb")

		rootClass.set("updated-cb")
		rootAttr.set("idle")
		expect(el.classList.contains("br:checkbox")).toBe(true)
		expect(el.classList.contains("custom-cb")).toBe(false)
		expect(el.classList.contains("updated-cb")).toBe(true)
		expect(el.getAttribute("data-state")).toBe("idle")

		cb.remove()
		rootClass.set("after-remove")
		expect(el.classList.contains("after-remove")).toBe(false)
	})

	it("supports parts.input, parts.indicator, and parts.content BrElement options and lifecycle", () => {
		const checked = new State(false)
		const inputClass = new State<string | undefined>("input-a")
		const contentColor = new State("blue")
		const contentChildren = new State<ComponentChildren>(["Label"])
		const log: string[] = []

		const cb = new BrCheckBox({
			checked,
			parts: {
				input: {
					id: "part-input-id",
					className: inputClass,
					attributes: { "data-testid": "terms-input" },
					style: { outline: "none" },
					events: {
						change: () => log.push("part:change"),
					},
					onCreate: (el) => log.push(`input:create:${el.tagName}`),
					onRemove: () => log.push("input:remove"),
				},
				indicator: {
					className: "custom-indicator",
					attributes: { "data-part": "indicator" },
					style: { "border-radius": "4px" },
				},
				content: {
					className: "custom-content",
					attributes: { "data-part": "content" },
					style: { color: contentColor },
					onCreate: () => log.push("content:create"),
					onRemove: () => log.push("content:remove"),
				},
			},
		}, contentChildren)

		// Outer BrIcon.Default must stay isolated from internal Check icon inside indicator
		const wrapper = new BrIcon.Default({ style: { width: "2rem" } }, {}, [cb])
		const nodes = wrapper.nodes()
		const el = nodes[1] as unknown as MockElement
		const input = el.children[0] as MockElement
		const box = el.children[1] as MockElement
		const svg = box.children[0] as MockElement
		const contentSpan = el.children[2] as MockElement

		expect(input.getAttribute("id")).toBe("part-input-id")
		expect(input.classList.contains("input-a")).toBe(true)
		expect(input.getAttribute("data-testid")).toBe("terms-input")
		expect(input.style.getPropertyValue("outline")).toBe("none")

		expect(box.getAttribute("aria-hidden")).toBe("true")
		expect(box.classList.contains("custom-indicator")).toBe(true)
		expect(box.getAttribute("data-part")).toBe("indicator")
		expect(box.style.getPropertyValue("border-radius")).toBe("4px")
		expect(svg.style.getPropertyValue("width")).toBe("")

		expect(contentSpan.classList.contains("custom-content")).toBe(true)
		expect(contentSpan.getAttribute("data-part")).toBe("content")
		expect(contentSpan.style.getPropertyValue("color")).toBe("blue")
		expect(log).toEqual(["input:create:INPUT", "content:create"])

		// parts.input.events.change coexists with BrCheckBox two-way checked sync
		input.checked = true
		input.dispatchEvent({ type: "change", bubbles: true })
		expect(checked.value).toBe(true)
		expect(log).toContain("part:change")

		inputClass.set("input-b")
		contentColor.set("green")
		expect(input.classList.contains("input-a")).toBe(false)
		expect(input.classList.contains("input-b")).toBe(true)
		expect(contentSpan.style.getPropertyValue("color")).toBe("green")

		// Clearing children tears down parts.content cleanly; restoring re-creates with parts.content
		contentChildren.set([])
		expect(el.children.length).toBe(2)
		expect(log).toContain("content:remove")

		contentChildren.set(["Restored"])
		const restoredContent = el.children[2] as MockElement
		expect(restoredContent.classList.contains("custom-content")).toBe(true)
		expect(restoredContent.style.getPropertyValue("color")).toBe("green")

		// Top-level id overrides parts.input.id when both are provided
		const overridden = new BrCheckBox({
			id: "top-id",
			parts: {
				input: { id: "part-id" },
			},
		})
		expect((overridden.element().children[0] as unknown as MockElement).getAttribute("id"))
			.toBe("top-id")

		wrapper.remove()
		expect(log).toContain("input:remove")
		inputClass.set("after-remove")
		expect(input.classList.contains("after-remove")).toBe(false)

		// Reopen restores all parts cleanly
		const reopened = cb.element() as unknown as MockElement
		expect((reopened.children[0] as MockElement).classList.contains("after-remove")).toBe(true)
		expect((reopened.children[1] as MockElement).classList.contains("custom-indicator")).toBe(true)
		expect((reopened.children[2] as MockElement).classList.contains("custom-content")).toBe(true)

		cb.remove()
	})

	it("applies static and reactive size presets with medium fallback and teardown", () => {
		const smallStatic = new BrCheckBox({ size: BrCheckBox.Size.Small }, ["Compact"])
		const smallEl = smallStatic.element() as unknown as MockElement
		expect(smallEl.getAttribute("br:size")).toBe("small")
		smallStatic.remove()

		const size = new State<BrCheckBoxSize | undefined>(BrCheckBox.Size.Small)
		const cb = new BrCheckBox({ size }, ["Reactive"])
		const el = cb.element() as unknown as MockElement
		expect(el.getAttribute("br:size")).toBe("small")

		size.set(BrCheckBox.Size.Medium)
		expect(el.getAttribute("br:size")).toBe("medium")

		size.set(undefined)
		expect(el.getAttribute("br:size")).toBe("medium")

		size.set("large" as unknown as BrCheckBoxSize)
		expect(el.getAttribute("br:size")).toBe("medium")

		cb.remove()
		size.set(BrCheckBox.Size.Small)
		expect(el.getAttribute("br:size")).toBe("medium")

		const reopened = cb.element() as unknown as MockElement
		expect(reopened.getAttribute("br:size")).toBe("small")
		cb.remove()
	})
})
