import { beforeEach, describe, expect, it } from "vitest"
import type { StateData } from "../utils/state"
import type { BrInputMode, BrInputSize, BrInputType, BrInputVariant } from "../components/input"
import { MockElement, type MockTextNode } from "./_mock-dom"
import { Close, Search } from "../enums/icons.enum"
import { BrButton } from "../components/button"
import { BrComponent } from "../components/component"
import { BrElement } from "../components/element"
import { BrIcon } from "../components/icon"
import { BrInput } from "../components/input"
import { BrText } from "../components/text"
import { State } from "../utils/state"

describe("BrInput", () => {
	beforeEach(() => {
		document.body.replaceChildren()
	})

	it("exports static constants", () => {
		expect(BrInput.Classes.Input).toBe("br:input")
		expect(BrInput.Attributes.Variant).toBe("br:variant")
		expect(BrInput.Attributes.Size).toBe("br:size")
		expect(BrInput.Variant).toEqual({
			Outlined: "outlined",
			Tonal: "tonal",
			Transparent: "transparent",
		})
		expect(BrInput.Size).toEqual({
			Small: "small",
			Medium: "medium",
			Large: "large",
		})
		expect(BrInput.Type).toEqual({
			Text: "text",
			Email: "email",
			Password: "password",
			Search: "search",
			Tel: "tel",
			Url: "url",
			Number: "number",
			Date: "date",
			Time: "time",
			DateTimeLocal: "datetime-local",
			Month: "month",
			Week: "week",
		})
		expect(BrInput.InputMode).toEqual({
			None: "none",
			Text: "text",
			Decimal: "decimal",
			Numeric: "numeric",
			Tel: "tel",
			Search: "search",
			Email: "email",
			Url: "url",
		})
	})

	it("renders div.br:input wrapping <input type='text'> with default attributes", () => {
		const field = new BrInput()
		const el = field.element() as unknown as MockElement

		expect(el.tagName).toBe("DIV")
		expect(el.classList.contains("br:input")).toBe(true)
		expect(el.getAttribute("br:variant")).toBe("outlined")
		expect(el.getAttribute("br:size")).toBe("medium")
		expect(el.children.length).toBe(1)

		const input = el.children[0] as MockElement
		expect(input.tagName).toBe("INPUT")
		expect(input.type).toBe("text")
		expect(input.getAttribute("type")).toBe("text")
		expect(field.input).toBe(input)
		expect(field.type).toBe("text")
		expect(field.name).toBe("")
		expect(field.value).toBe("")
	})

	it("applies reactive variant and size with fallback for invalid values", () => {
		const variant = new State<BrInputVariant>("tonal")
		const size = new State<BrInputSize>("small")
		const field = new BrInput({ variant, size })
		const el = field.element() as unknown as MockElement

		expect(el.getAttribute("br:variant")).toBe("tonal")
		expect(el.getAttribute("br:size")).toBe("small")

		variant.set("transparent")
		size.set("large")
		expect(el.getAttribute("br:variant")).toBe("transparent")
		expect(el.getAttribute("br:size")).toBe("large")

		variant.set("bogus" as unknown as BrInputVariant)
		size.set("huge" as unknown as BrInputSize)
		expect(el.getAttribute("br:variant")).toBe("outlined")
		expect(el.getAttribute("br:size")).toBe("medium")
	})

	it("mounts single, array, and reactive leading/trailing slots without detaching <input>", () => {
		const leading = new State<BrComponent<any> | undefined>(new BrIcon(Search))
		const innerTrailing = new State<BrComponent<any>>(new BrElement("span", {}, [new BrText("USD")]))
		const trailing = new State<StateData<BrComponent<any>>[] | undefined>([
			innerTrailing,
			new BrButton({ variant: [BrButton.Variant.Icon] }, [new BrIcon(Close)]),
		])

		const field = new BrInput({ leading, trailing })
		const el = field.element() as unknown as MockElement
		expect(el.children.length).toBe(3)

		const leadingDiv = el.children[0] as MockElement
		const input = el.children[1] as MockElement
		const trailingDiv = el.children[2] as MockElement
		expect(leadingDiv.tagName).toBe("DIV")
		expect(input.tagName).toBe("INPUT")
		expect(trailingDiv.tagName).toBe("DIV")
		expect((leadingDiv.children[0] as MockElement).classList.contains("br:icon")).toBe(true)
		expect(trailingDiv.children.length).toBe(2)

		let inputRemoveCount = 0
		const origRemove = input.remove.bind(input)
		input.remove = () => {
			inputRemoveCount++
			origRemove()
		}

		// Inner slot State replacement keeps <input> mounted
		innerTrailing.set(new BrElement("span", {}, [new BrText("EUR")]))
		expect(el.children[1]).toBe(input)
		expect(inputRemoveCount).toBe(0)
		expect(((trailingDiv.children[0] as MockElement).children[0] as MockTextNode).nodeValue)
			.toBe("EUR")

		// Clearing leading slot removes only the leading wrapper <div>
		let leadingIconRemoved = false
		const prevLeading = leading.value!
		prevLeading.onRemove(() => {
			leadingIconRemoved = true
		})
		leading.set(undefined)
		expect(leadingIconRemoved).toBe(true)
		expect(leadingDiv.removed).toBe(true)
		expect(el.children.length).toBe(2)
		expect(el.children[0]).toBe(input)
		expect(el.children[1]).toBe(trailingDiv)
		expect(inputRemoveCount).toBe(0)

		// Restoring leading slot inserts before <input> without detaching it
		leading.set(new BrElement("span", {}, [new BrText("@")]))
		expect(el.children.length).toBe(3)
		expect(el.children[1]).toBe(input)
		expect((el.children[0] as MockElement).tagName).toBe("DIV")
		expect(inputRemoveCount).toBe(0)

		// Clearing trailing slot with empty array removes trailing <div>
		trailing.set([])
		expect(trailingDiv.removed).toBe(true)
		expect(el.children.length).toBe(2)
		expect(el.children[1]).toBe(input)
		expect(inputRemoveCount).toBe(0)

		// Single component static slots
		const staticField = new BrInput({
			leading: new BrIcon(Search),
			trailing: new BrElement("span", {}, [new BrText(".com")]),
		})
		const staticEl = staticField.element() as unknown as MockElement
		expect(staticEl.children.length).toBe(3)
		expect((staticEl.children[0] as MockElement).tagName).toBe("DIV")
		expect((staticEl.children[1] as MockElement).tagName).toBe("INPUT")
		expect((staticEl.children[2] as MockElement).tagName).toBe("DIV")
	})

	it("applies static and reactive HTML and ARIA attributes", () => {
		const id = new State<string | undefined>("email-id")
		const name = new State<string | undefined>("email")
		const type = new State<BrInputType>("email")
		const placeholder = new State<string | undefined>("you@example.com")
		const disabled = new State(false)
		const readOnly = new State(false)
		const required = new State(true)
		const minLength = new State<number | undefined>(3)
		const maxLength = new State<number | undefined>(64)
		const min = new State<string | number | undefined>("1")
		const max = new State<string | number | undefined>(100)
		const step = new State<string | number | undefined>(5)
		const pattern = new State<string | undefined>(".+@.+")
		const inputMode = new State<BrInputMode | undefined>("email")
		const autocomplete = new State<string | undefined>("email")
		const spellcheck = new State<boolean | undefined>(false)
		const autofocus = new State(true)
		const list = new State<string | undefined>("emails-list")
		const ariaLabel = new State<string | undefined>("Email address")
		const ariaLabelledBy = new State<string | undefined>("email-lbl")
		const ariaDescribedBy = new State<string | undefined>("email-desc")
		const ariaInvalid = new State(false)

		const field = new BrInput({
			id,
			name,
			type,
			placeholder,
			disabled,
			readOnly,
			required,
			minLength,
			maxLength,
			min,
			max,
			step,
			pattern,
			inputMode,
			autocomplete,
			spellcheck,
			autofocus,
			list,
			ariaLabel,
			ariaLabelledBy,
			ariaDescribedBy,
			ariaInvalid,
		})

		const el = field.element() as unknown as MockElement
		const input = el.children[0] as MockElement

		expect(input.getAttribute("id")).toBe("email-id")
		expect(input.getAttribute("name")).toBe("email")
		expect(field.name).toBe("email")
		expect(input.type).toBe("email")
		expect(input.getAttribute("type")).toBe("email")
		expect(field.type).toBe("email")
		expect(input.getAttribute("placeholder")).toBe("you@example.com")
		expect(input.disabled).toBe(false)
		expect(input.readOnly).toBe(false)
		expect(input.getAttribute("readonly")).toBeNull()
		expect(input.required).toBe(true)
		expect(input.getAttribute("minlength")).toBe("3")
		expect(input.getAttribute("maxlength")).toBe("64")
		expect(input.getAttribute("min")).toBe("1")
		expect(input.getAttribute("max")).toBe("100")
		expect(input.getAttribute("step")).toBe("5")
		expect(input.getAttribute("pattern")).toBe(".+@.+")
		expect(input.getAttribute("inputmode")).toBe("email")
		expect(input.getAttribute("autocomplete")).toBe("email")
		expect(input.getAttribute("spellcheck")).toBe("false")
		expect(input.getAttribute("autofocus")).toBe("")
		expect(input.getAttribute("list")).toBe("emails-list")
		expect(input.getAttribute("aria-label")).toBe("Email address")
		expect(input.getAttribute("aria-labelledby")).toBe("email-lbl")
		expect(input.getAttribute("aria-describedby")).toBe("email-desc")
		expect(input.getAttribute("aria-invalid")).toBeNull()

		id.set(undefined)
		name.set("")
		type.set("bogus" as unknown as BrInputType)
		placeholder.set("")
		disabled.set(true)
		readOnly.set(true)
		required.set(false)
		minLength.set(-1)
		maxLength.set(undefined)
		min.set(undefined)
		max.set("")
		step.set(Number.NaN)
		pattern.set(undefined)
		inputMode.set("unknown" as unknown as BrInputMode)
		autocomplete.set(undefined)
		spellcheck.set(true)
		autofocus.set(false)
		list.set("")
		ariaLabel.set("")
		ariaLabelledBy.set(undefined)
		ariaDescribedBy.set("")
		ariaInvalid.set(true)

		expect(input.getAttribute("id")).toBeNull()
		expect(input.getAttribute("name")).toBeNull()
		expect(field.name).toBe("")
		expect(input.type).toBe("text")
		expect(field.type).toBe("text")
		expect(input.getAttribute("placeholder")).toBeNull()
		expect(input.disabled).toBe(true)
		expect(input.readOnly).toBe(true)
		expect(input.getAttribute("readonly")).toBe("")
		expect(input.required).toBe(false)
		expect(input.getAttribute("minlength")).toBeNull()
		expect(input.getAttribute("maxlength")).toBeNull()
		expect(input.getAttribute("min")).toBeNull()
		expect(input.getAttribute("max")).toBeNull()
		expect(input.getAttribute("step")).toBeNull()
		expect(input.getAttribute("pattern")).toBeNull()
		expect(input.getAttribute("inputmode")).toBeNull()
		expect(input.getAttribute("autocomplete")).toBeNull()
		expect(input.getAttribute("spellcheck")).toBe("true")
		expect(input.getAttribute("autofocus")).toBeNull()
		expect(input.getAttribute("list")).toBeNull()
		expect(input.getAttribute("aria-label")).toBeNull()
		expect(input.getAttribute("aria-labelledby")).toBeNull()
		expect(input.getAttribute("aria-describedby")).toBeNull()
		expect(input.getAttribute("aria-invalid")).toBe("true")
	})

	it("two-way syncs reactive value, supports pre/post-mount access, and preserves unmanaged edits", () => {
		const pre = new BrInput({ value: "start", name: "query" })
		expect(pre.input).toBeUndefined()
		expect(pre.name).toBe("query")
		expect(pre.value).toBe("start")

		pre.value = "edited-pre"
		expect(pre.value).toBe("edited-pre")

		const preEl = pre.element() as unknown as MockElement
		const preInput = preEl.children[0] as MockElement
		expect(preInput.value).toBe("edited-pre")

		const value = new State("hello")
		const field = new BrInput({ value })
		const input = field.element().children[0] as unknown as MockElement

		expect(input.value).toBe("hello")

		// Assigning identical value is a no-op so caret is never disturbed
		let writeCount = 0
		const desc = Object.getOwnPropertyDescriptor(MockElement.prototype, "value")!
		Object.defineProperty(input, "value", {
			get: () => desc.get!.call(input),
			set: (v: string) => {
				writeCount++
				desc.set!.call(input, v)
			},
			configurable: true,
		})

		field.value = "hello"
		expect(writeCount).toBe(0)

		value.set("world")
		expect(writeCount).toBe(1)
		expect(input.value).toBe("world")

		desc.set!.call(input, "typed")
		input.dispatchEvent({ type: "input" })
		expect(value.value).toBe("typed")
		expect(writeCount).toBe(1)

		desc.set!.call(input, "committed")
		input.dispatchEvent({ type: "change" })
		expect(value.value).toBe("committed")

		// Unmanaged value must survive unrelated reactive attribute updates
		const disabled = new State(false)
		const unmanaged = new BrInput({ value: "initial", disabled })
		const unmanagedInput = unmanaged.element().children[0] as unknown as MockElement
		unmanagedInput.value = "user edit"
		disabled.set(true)
		expect(unmanaged.value).toBe("user edit")
		expect(unmanagedInput.value).toBe("user edit")
	})

	it("attaches options.events to wrapper <div> and inputEvents directly to <input>", () => {
		const wrapperEvents: string[] = []
		const inputEvents: string[] = []

		const field = new BrInput({
			events: {
				click: (ev) => {
					wrapperEvents.push(
						`${(ev.currentTarget as unknown as MockElement).tagName}`
						+ `:${(ev.target as unknown as MockElement).tagName}`
					)
				},
			},
			inputEvents: {
				focus: (ev) => {
					inputEvents.push(`focus:${(ev.target as unknown as MockElement).tagName}`)
				},
				blur: () => inputEvents.push("blur"),
				invalid: () => inputEvents.push("invalid"),
				select: () => inputEvents.push("select"),
			},
		})

		const el = field.element() as unknown as MockElement
		const input = el.children[0] as MockElement

		// Non-bubbling events fire directly on <input>
		input.dispatchEvent({ type: "focus" })
		input.dispatchEvent({ type: "blur" })
		input.dispatchEvent({ type: "invalid" })
		input.dispatchEvent({ type: "select" })
		expect(inputEvents).toEqual(["focus:INPUT", "blur", "invalid", "select"])

		// Bubbling events reach wrapper <div>
		input.dispatchEvent({ type: "click", bubbles: true })
		expect(wrapperEvents).toEqual(["DIV:INPUT"])
	})

	it("forwards primary mousedown on wrapper or static slots to input.focus() while skipping interactive targets", () => {
		const disabled = new State(false)
		const btn = new BrButton({}, [new BrText("Clear")])
		const span = new BrElement("span", {}, [new BrText("USD")])
		const roleSpan = new BrElement("span", {
			onCreate: (el) => el.setAttribute("role", "button"),
		}, [new BrText("Action")])
		const tabSpan = new BrElement("span", {
			onCreate: (el) => el.setAttribute("tabindex", "0"),
		}, [new BrText("Focusable")])

		const field = new BrInput({
			disabled,
			leading: span,
			trailing: [btn, roleSpan, tabSpan],
		})

		const el = field.element() as unknown as MockElement
		const leadingDiv = el.children[0] as MockElement
		const input = el.children[1] as MockElement
		const spanEl = leadingDiv.children[0] as MockElement
		const btnEl = btn.element() as unknown as MockElement
		const roleEl = roleSpan.element() as unknown as MockElement
		const tabEl = tabSpan.element() as unknown as MockElement

		// Click on wrapper padding forwards focus
		const wrapperEv = { type: "mousedown", button: 0, target: el, defaultPrevented: false }
		el.dispatchEvent(wrapperEv)
		expect(input.focusCalls).toBe(1)
		expect(wrapperEv.defaultPrevented).toBe(true)

		// Click on static adornment forwards focus
		el.dispatchEvent({ type: "mousedown", button: 0, target: spanEl, bubbles: true })
		expect(input.focusCalls).toBe(2)

		// Click directly on <input> does not call extra focus() or preventDefault()
		const directEv = { type: "mousedown", button: 0, target: input, bubbles: true }
		input.dispatchEvent(directEv)
		expect(input.focusCalls).toBe(2)

		// Click on interactive BrButton / role / tabindex is ignored
		btnEl.dispatchEvent({ type: "mousedown", button: 0, target: btnEl, bubbles: true })
		roleEl.dispatchEvent({ type: "mousedown", button: 0, target: roleEl, bubbles: true })
		tabEl.dispatchEvent({ type: "mousedown", button: 0, target: tabEl, bubbles: true })
		expect(input.focusCalls).toBe(2)

		// Right-click or pre-prevented events are ignored
		el.dispatchEvent({ type: "mousedown", button: 2, target: el })
		el.dispatchEvent({ type: "mousedown", button: 0, target: el, defaultPrevented: true })
		expect(input.focusCalls).toBe(2)

		// Disabled input ignores focus forwarding
		disabled.set(true)
		el.dispatchEvent({ type: "mousedown", button: 0, target: el })
		expect(input.focusCalls).toBe(2)
	})

	it("delegates focus(), blur(), select(), checkValidity(), and reportValidity()", () => {
		const field = new BrInput()
		expect(field.checkValidity()).toBe(true)
		expect(field.reportValidity()).toBe(true)

		const input = field.element().children[0] as unknown as MockElement
		field.focus()
		field.blur()
		field.select()
		expect(input.focusCalls).toBe(1)
		expect(input.blurCalls).toBe(1)
		expect(input.selectCalls).toBe(1)

		input.valid = false
		expect(field.checkValidity()).toBe(false)
		expect(field.reportValidity()).toBe(false)
	})

	it("cleans up listeners, slots, and subscriptions on remove() and recreates cleanly", () => {
		const value = new State("initial")
		const disabled = new State(false)
		const prefix = new State("PRE")
		let leadingRemoved = false
		let trailingRemoved = false

		const leadingComp = new BrElement("span", {
			onRemove: () => {
				leadingRemoved = true
			},
		}, [new BrText(prefix)])
		const trailingComp = new BrIcon(Close, {
			onRemove: () => {
				trailingRemoved = true
			},
		})

		const field = new BrInput({
			value,
			disabled,
			leading: leadingComp,
			trailing: trailingComp,
			inputEvents: {
				focus: () => undefined,
			},
		})

		const el1 = field.element() as unknown as MockElement
		const input1 = el1.children[1] as MockElement

		field.remove()
		expect(el1.removed).toBe(true)
		expect(leadingRemoved).toBe(true)
		expect(trailingRemoved).toBe(true)
		expect(field.input).toBeUndefined()
		expect(input1.eventListeners.get("input")?.size ?? 0).toBe(0)
		expect(input1.eventListeners.get("change")?.size ?? 0).toBe(0)
		expect(input1.eventListeners.get("focus")?.size ?? 0).toBe(0)
		expect(el1.eventListeners.get("mousedown")?.size ?? 0).toBe(0)

		// Teardown must not overwrite external States
		expect(value.value).toBe("initial")

		value.set("updated")
		disabled.set(true)
		prefix.set("NEW")
		expect(input1.value).toBe("initial")
		expect(input1.disabled).toBe(false)

		const el2 = field.element() as unknown as MockElement
		expect(el2).not.toBe(el1)
		const input2 = el2.children[1] as MockElement
		expect(input2.value).toBe("updated")
		expect(input2.disabled).toBe(true)
		expect((el2.children[0] as MockElement).textContent).toBe("NEW")
	})

	it("extends BrElement on wrapper without duplicating id and supports parts", () => {
		const rootClass = new State<string | undefined>("field-wrap")
		const inputClass = new State<string | undefined>("inner-input-a")
		const field = new BrInput({
			id: "email-field",
			className: rootClass,
			attributes: { "data-field": "email" },
			leading: new BrText("@"),
			trailing: new BrText(".com"),
			parts: {
				leading: { className: "slot-lead", attributes: { "data-slot": "leading" } },
				input: {
					id: "ignored-part-id",
					className: inputClass,
					attributes: { "data-part": "input" },
				},
				trailing: { className: "slot-trail", attributes: { "data-slot": "trailing" } },
			},
		})

		expect(field).toBeInstanceOf(BrElement)
		const el = field.element() as unknown as MockElement
		const leadingEl = el.children[0] as MockElement
		const inputEl = el.children[1] as MockElement
		const trailingEl = el.children[2] as MockElement

		expect(el.classList.contains("br:input")).toBe(true)
		expect(el.classList.contains("field-wrap")).toBe(true)
		expect(el.getAttribute("data-field")).toBe("email")
		expect(el.getAttribute("id")).toBeNull()

		expect(leadingEl.classList.contains("slot-lead")).toBe(true)
		expect(leadingEl.getAttribute("data-slot")).toBe("leading")
		expect(inputEl.getAttribute("id")).toBe("email-field")
		expect(inputEl.classList.contains("inner-input-a")).toBe(true)
		expect(inputEl.getAttribute("data-part")).toBe("input")
		expect(trailingEl.classList.contains("slot-trail")).toBe(true)

		// parts.input.id is preserved when top-level id is omitted
		const partOnly = new BrInput({
			parts: { input: { id: "part-only-id" } },
		})
		expect((partOnly.element().children[0] as unknown as MockElement).getAttribute("id"))
			.toBe("part-only-id")

		inputClass.set("inner-input-b")
		expect(inputEl.classList.contains("inner-input-b")).toBe(true)

		field.remove()
		inputClass.set("after-remove")
		expect(inputEl.classList.contains("after-remove")).toBe(false)

		const reopened = field.element() as unknown as MockElement
		expect((reopened.children[1] as MockElement).classList.contains("after-remove")).toBe(true)
		field.remove()
	})
})
