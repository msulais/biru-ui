import { beforeEach, describe, expect, it } from "vitest"
import type { ComponentChildren } from "../components/_utils"
import type { MockTextNode } from "./_mock-dom"
import { MockElement } from "./_mock-dom"
import { BrComponent } from "../components/component/component"
import { BrElement } from "../components/element/element"
import { BrSwitch, type BrSwitchSize } from "../components/switch/switch"
import { State } from "../utils/state"

describe("BrSwitch", () => {
	beforeEach(() => {
		document.body.replaceChildren()
	})

	it("exports static constants", () => {
		expect(BrSwitch.Classes.Switch).toBe("br:switch")
		expect(BrSwitch.Attributes.Size).toBe("br:size")
		expect(BrSwitch.Size).toEqual({
			Small: "small",
			Medium: "medium",
		})
	})

	it("renders label, switch checkbox input, and empty track span", () => {
		const sw = new BrSwitch({})
		const el = sw.element() as unknown as MockElement

		expect(el.tagName).toBe("LABEL")
		expect(el.classList.contains("br:switch")).toBe(true)
		expect(el.getAttribute("br:size")).toBe("medium")
		expect(el.children.length).toBe(2)

		const input = el.children[0] as MockElement
		const track = el.children[1] as MockElement

		expect(input.tagName).toBe("INPUT")
		expect(input.type).toBe("checkbox")
		expect(input.getAttribute("type")).toBe("checkbox")
		expect(input.getAttribute("role")).toBe("switch")
		expect(sw.input).toBe(input)
		expect(sw.checked).toBe(false)
		expect(sw.name).toBe("")
		expect(sw.value).toBe("on")

		expect(track.tagName).toBe("SPAN")
		expect(track.getAttribute("aria-hidden")).toBe("true")
		expect(track.children.length).toBe(0)

		const emptyChildrenSw = new BrSwitch({}, [])
		const emptyEl = emptyChildrenSw.element() as unknown as MockElement
		expect(emptyEl.children.length).toBe(2)
	})

	it("renders static and reactive label children without detaching input or track", () => {
		const text = new State("Notifications")
		const child1 = new BrComponent(() => document.createTextNode(text.value), {
			effect: (ref) => {
				ref.nodeValue = text.value
			},
		})
		const children = new State<ComponentChildren | undefined>([child1])
		const sw = new BrSwitch({}, children)
		const el = sw.element() as unknown as MockElement

		expect(el.children.length).toBe(3)
		const input = el.children[0] as MockElement
		const track = el.children[1] as MockElement
		const labelSpan = el.children[2] as MockElement
		expect(labelSpan.tagName).toBe("SPAN")
		expect((labelSpan.children[0] as MockTextNode).nodeValue).toBe("Notifications")

		text.set("Alerts enabled")
		expect((labelSpan.children[0] as MockTextNode).nodeValue).toBe("Alerts enabled")
		expect(el.children[0]).toBe(input)
		expect(el.children[1]).toBe(track)

		let removed = false
		child1.onRemove(() => {
			removed = true
		})
		children.set(["Dark mode"])
		expect(removed).toBe(true)
		expect(el.children[0]).toBe(input)
		expect(el.children[1]).toBe(track)
		expect(el.children[2]).toBe(labelSpan)
		expect((labelSpan.children[0] as MockTextNode).nodeValue).toBe("Dark mode")

		children.set([])
		expect(el.children.length).toBe(2)
		expect(labelSpan.removed).toBe(true)
		expect(el.children[0]).toBe(input)
		expect(el.children[1]).toBe(track)

		children.set(["Restored"])
		expect(el.children.length).toBe(3)
		expect(el.children[0]).toBe(input)
		expect(el.children[1]).toBe(track)
		expect(((el.children[2] as MockElement).children[0] as MockTextNode).nodeValue).toBe(
			"Restored"
		)

		children.set(undefined)
		expect(el.children.length).toBe(2)
	})

	it("applies static and reactive input attributes and ARIA properties", () => {
		const id = new State<string | undefined>("notif-id")
		const name = new State<string | undefined>("notif")
		const value = new State<string | undefined>("enabled")
		const disabled = new State<boolean | undefined>(false)
		const required = new State<boolean | undefined>(true)
		const ariaLabel = new State<string | undefined>("Enable notifications")
		const ariaLabelledBy = new State<string | undefined>("notif-lbl")
		const ariaDescribedBy = new State<string | undefined>("notif-desc")
		const ariaInvalid = new State<boolean | undefined>(false)

		const sw = new BrSwitch({
			id,
			name,
			value,
			disabled,
			required,
			ariaLabel,
			ariaLabelledBy,
			ariaDescribedBy,
			ariaInvalid,
		}, ["Enable"])
		const el = sw.element() as unknown as MockElement
		const input = el.children[0] as MockElement

		expect(input.getAttribute("id")).toBe("notif-id")
		expect(input.getAttribute("name")).toBe("notif")
		expect(input.name).toBe("notif")
		expect(input.getAttribute("value")).toBe("enabled")
		expect(input.value).toBe("enabled")
		expect(input.disabled).toBe(false)
		expect(input.required).toBe(true)
		expect(input.getAttribute("aria-label")).toBe("Enable notifications")
		expect(input.getAttribute("aria-labelledby")).toBe("notif-lbl")
		expect(input.getAttribute("aria-describedby")).toBe("notif-desc")
		expect(input.getAttribute("aria-invalid")).toBeNull()

		value.set("")
		expect(input.getAttribute("value")).toBe("")
		expect(sw.value).toBe("")

		value.set(undefined)
		expect(input.getAttribute("value")).toBeNull()
		expect(sw.value).toBe("on")

		name.set("")
		id.set(undefined)
		disabled.set(true)
		required.set(false)
		ariaLabel.set("")
		ariaLabelledBy.set(undefined)
		ariaDescribedBy.set("")
		ariaInvalid.set(true)

		expect(input.getAttribute("name")).toBeNull()
		expect(sw.name).toBe("")
		expect(input.getAttribute("id")).toBeNull()
		expect(input.disabled).toBe(true)
		expect(input.required).toBe(false)
		expect(input.getAttribute("aria-label")).toBeNull()
		expect(input.getAttribute("aria-labelledby")).toBeNull()
		expect(input.getAttribute("aria-describedby")).toBeNull()
		expect(input.getAttribute("aria-invalid")).toBe("true")
	})

	it("two-way syncs reactive checked without clobbering on attr updates", () => {
		const checked = new State(false)
		const disabled = new State(false)
		const sw = new BrSwitch({ checked, disabled }, ["Auto-save"])
		const el = sw.element() as unknown as MockElement
		const input = el.children[0] as MockElement

		expect(input.checked).toBe(false)

		checked.set(true)
		expect(input.checked).toBe(true)

		input.checked = false
		input.dispatchEvent({ type: "change", bubbles: true })
		expect(checked.value).toBe(false)

		// Unmanaged checked must survive unrelated attribute State updates
		const unmanagedDisabled = new State(false)
		const unmanaged = new BrSwitch({
			checked: false,
			disabled: unmanagedDisabled,
		}, ["Unmanaged"])
		const unmanagedEl = unmanaged.element() as unknown as MockElement
		const unmanagedInput = unmanagedEl.children[0] as MockElement
		unmanagedInput.checked = true
		unmanagedDisabled.set(true)
		expect(unmanagedInput.checked).toBe(true)
	})

	it("supports public getters/setters and toggle() before and after mount", () => {
		const pre = new BrSwitch({ name: "pre", value: "v1" })
		expect(pre.input).toBeUndefined()
		expect(pre.name).toBe("pre")
		expect(pre.value).toBe("v1")
		expect(pre.checked).toBe(false)

		pre.checked = true
		expect(pre.checked).toBe(true)

		const preEl = pre.element() as unknown as MockElement
		const preInput = preEl.children[0] as MockElement
		expect(preInput.checked).toBe(true)

		expect(pre.toggle()).toBe(false)
		expect(pre.checked).toBe(false)
		expect(preInput.checked).toBe(false)

		expect(pre.toggle(true)).toBe(true)
		expect(pre.checked).toBe(true)
		expect(preInput.checked).toBe(true)

		const checked = new State(false)
		const events: boolean[] = []
		checked.subscribe(v => events.push(v))

		const synced = new BrSwitch({ checked })
		synced.element()
		expect(synced.toggle()).toBe(true)
		expect(synced.toggle(true)).toBe(true)
		expect(synced.toggle(false)).toBe(false)
		expect(checked.value).toBe(false)
		expect(events).toEqual([true, false])
	})

	it("bubbles change events from input to label events listener", () => {
		let receivedTarget: unknown
		let receivedCurrentTarget: unknown
		const sw = new BrSwitch({
			events: {
				change: (ev) => {
					receivedTarget = ev.target
					receivedCurrentTarget = ev.currentTarget
				},
			},
		}, ["Notify"])
		const el = sw.element() as unknown as MockElement
		const input = el.children[0] as MockElement

		input.checked = true
		input.dispatchEvent({ type: "change", bubbles: true })

		expect(receivedTarget).toBe(input)
		expect(receivedCurrentTarget).toBe(el)
	})

	it("cleans up children, listeners, and subscriptions on remove() and recreates", () => {
		const label = new State("Initial")
		const checked = new State(true)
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
		const sw = new BrSwitch({ checked, disabled }, [textComp])
		const el1 = sw.element() as unknown as MockElement
		const input1 = el1.children[0] as MockElement
		const labelSpan1 = el1.children[2] as MockElement
		const textNode1 = labelSpan1.children[0] as MockTextNode

		sw.remove()
		expect(el1.removed).toBe(true)
		expect(childRemoved).toBe(true)
		expect(textNode1.removed).toBe(true)
		expect(sw.input).toBeUndefined()
		expect(input1.eventListeners.get("change")?.size ?? 0).toBe(0)

		// Teardown must not overwrite external States
		expect(checked.value).toBe(true)

		label.set("After remove")
		checked.set(false)
		disabled.set(true)
		expect(textNode1.nodeValue).toBe("Initial")
		expect(input1.checked).toBe(true)
		expect(input1.disabled).toBe(false)

		const el2 = sw.element() as unknown as MockElement
		expect(el2).not.toBe(el1)
		const input2 = el2.children[0] as MockElement
		const labelSpan2 = el2.children[2] as MockElement
		expect(input2.checked).toBe(false)
		expect(input2.disabled).toBe(true)
		expect((labelSpan2.children[0] as MockTextNode).nodeValue).toBe("After remove")
	})

	it("extends BrElement and supports root className/attributes plus parts without duplicate id", () => {
		const rootClass = new State<string | undefined>("switch-custom")
		const inputClass = new State<string | undefined>("switch-input-a")
		const sw = new BrSwitch({
			id: "dark-mode",
			className: rootClass,
			attributes: { "data-toggle": "theme" },
			parts: {
				input: {
					className: inputClass,
					attributes: { "data-part": "input" },
				},
				indicator: {
					className: "switch-track",
					attributes: { "data-part": "indicator" },
				},
				content: {
					className: "switch-copy",
					attributes: { "data-part": "content" },
				},
			},
		}, ["Dark mode"])

		expect(sw).toBeInstanceOf(BrElement)
		const el = sw.element() as unknown as MockElement
		const input = el.children[0] as MockElement
		const track = el.children[1] as MockElement
		const content = el.children[2] as MockElement

		expect(el.classList.contains("br:switch")).toBe(true)
		expect(el.classList.contains("switch-custom")).toBe(true)
		expect(el.getAttribute("data-toggle")).toBe("theme")
		expect(el.getAttribute("id")).toBeNull()
		expect(input.getAttribute("id")).toBe("dark-mode")
		expect(input.getAttribute("role")).toBe("switch")
		expect(input.classList.contains("switch-input-a")).toBe(true)
		expect(track.getAttribute("aria-hidden")).toBe("true")
		expect(track.classList.contains("switch-track")).toBe(true)
		expect(content.classList.contains("switch-copy")).toBe(true)

		rootClass.set("switch-updated")
		inputClass.set("switch-input-b")
		expect(el.classList.contains("switch-updated")).toBe(true)
		expect(input.classList.contains("switch-input-b")).toBe(true)

		sw.remove()
		inputClass.set("after-remove")
		expect(input.classList.contains("after-remove")).toBe(false)

		const reopened = sw.element() as unknown as MockElement
		expect((reopened.children[0] as MockElement).classList.contains("after-remove")).toBe(true)
		expect((reopened.children[2] as MockElement).classList.contains("switch-copy")).toBe(true)
		sw.remove()
	})

	it("applies static and reactive size presets with medium fallback and teardown", () => {
		const smallStatic = new BrSwitch({ size: BrSwitch.Size.Small }, ["Compact"])
		const smallEl = smallStatic.element() as unknown as MockElement
		expect(smallEl.getAttribute("br:size")).toBe("small")
		smallStatic.remove()

		const size = new State<BrSwitchSize | undefined>(BrSwitch.Size.Small)
		const sw = new BrSwitch({ size }, ["Reactive"])
		const el = sw.element() as unknown as MockElement
		expect(el.getAttribute("br:size")).toBe("small")

		size.set(BrSwitch.Size.Medium)
		expect(el.getAttribute("br:size")).toBe("medium")

		size.set(undefined)
		expect(el.getAttribute("br:size")).toBe("medium")

		size.set("large" as unknown as BrSwitchSize)
		expect(el.getAttribute("br:size")).toBe("medium")

		sw.remove()
		size.set(BrSwitch.Size.Small)
		expect(el.getAttribute("br:size")).toBe("medium")

		const reopened = sw.element() as unknown as MockElement
		expect(reopened.getAttribute("br:size")).toBe("small")
		sw.remove()
	})
})
