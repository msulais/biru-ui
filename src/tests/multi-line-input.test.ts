import { beforeEach, describe, expect, it } from "vitest"
import type { StateData } from "../utils/state"
import type {
	BrMultiLineInputAlign,
	BrMultiLineInputWrap,
} from "../components/multi-line-input"
import type { BrInputSize, BrInputVariant } from "../components/input"
import { MockElement } from "./_mock-dom"
import { Add, EditNote } from "../enums/icons.enum"
import { BrButton } from "../components/button"
import { BrComponent } from "../components/component"
import { BrIcon } from "../components/icon"
import { BrMultiLineInput } from "../components/multi-line-input"
import { BrElement } from "../components/element"
import { BrText } from "../components/text"
import { State } from "../utils/state"

describe("BrMultiLineInput", () => {
	beforeEach(() => {
		document.body.replaceChildren()
	})

	it("exports static constants", () => {
		expect(BrMultiLineInput.Classes.MultiLineInput).toBe("br:multi-line-input")
		expect(BrMultiLineInput.Attributes).toEqual({
			Variant: "br:variant",
			Size: "br:size",
			Align: "br:align",
			AutoResize: "br:auto-resize",
		})
		expect(BrMultiLineInput.CSSVars).toEqual({
			Lines: "--br-multi-line-input-lines",
			MinLines: "--br-multi-line-input-min-lines",
			MaxLines: "--br-multi-line-input-max-lines",
		})
		expect(BrMultiLineInput.Variant).toEqual({
			Outlined: "outlined",
			Tonal: "tonal",
			Transparent: "transparent",
		})
		expect(BrMultiLineInput.Size).toEqual({
			Small: "small",
			Medium: "medium",
			Large: "large",
		})
		expect(BrMultiLineInput.Align).toEqual({
			Top: "top",
			Center: "center",
			Bottom: "bottom",
		})
		expect(BrMultiLineInput.Wrap).toEqual({
			Soft: "soft",
			Hard: "hard",
		})
		expect("Resize" in BrMultiLineInput).toBe(false)
	})

	it("renders div.br:multi-line-input wrapping <textarea> with default attributes", () => {
		const field = new BrMultiLineInput()
		const el = field.element() as unknown as MockElement

		expect(el.tagName).toBe("DIV")
		expect(el.classList.contains("br:multi-line-input")).toBe(true)
		expect(el.getAttribute("br:variant")).toBe("outlined")
		expect(el.getAttribute("br:size")).toBe("medium")
		expect(el.getAttribute("br:align")).toBe("top")
		expect(el.getAttribute("br:resize")).toBeNull()
		expect(el.getAttribute("br:auto-resize")).toBeNull()
		expect(el.children.length).toBe(1)

		expect(el.style.getPropertyValue(BrMultiLineInput.CSSVars.Lines)).toBe("")
		expect(el.style.getPropertyValue(BrMultiLineInput.CSSVars.MinLines)).toBe("")
		expect(el.style.getPropertyValue(BrMultiLineInput.CSSVars.MaxLines)).toBe("")

		const textarea = el.children[0] as MockElement
		expect(textarea.tagName).toBe("TEXTAREA")
		expect(field.textarea).toBe(textarea)
		expect(field.align).toBe("top")
		expect(field.lines).toBe(3)
		expect(field.minLines).toBeUndefined()
		expect(field.maxLines).toBeUndefined()
		expect(field.autoResize).toBe(false)
		expect(field.value).toBe("")
	})

	it("applies reactive variant, size, align, line limits, cols, wrap, and HTML/ARIA attributes", () => {
		const variant = new State<BrInputVariant>("tonal")
		const size = new State<BrInputSize>("small")
		const align = new State<BrMultiLineInputAlign>("center")
		const lines = new State<number | undefined>(2.9)
		const minLines = new State<number | undefined>(2)
		const maxLines = new State<number | undefined>(6)
		const cols = new State<number | undefined>(40)
		const wrap = new State<BrMultiLineInputWrap | undefined>("hard")
		const readOnly = new State(false)
		const ariaInvalid = new State(false)

		const field = new BrMultiLineInput({
			id: "bio-id",
			name: "bio",
			placeholder: "Write a short bio...",
			variant,
			size,
			align,
			lines,
			minLines,
			maxLines,
			cols,
			wrap,
			readOnly,
			required: true,
			minLength: 10,
			maxLength: 500,
			ariaLabel: "Biography",
			ariaInvalid,
		})

		const el = field.element() as unknown as MockElement
		const textarea = el.children[0] as MockElement

		expect(el.getAttribute("br:variant")).toBe("tonal")
		expect(el.getAttribute("br:size")).toBe("small")
		expect(el.getAttribute("br:align")).toBe("center")
		expect(field.lines).toBe(2)
		expect(field.minLines).toBe(2)
		expect(field.maxLines).toBe(6)
		expect(el.style.getPropertyValue(BrMultiLineInput.CSSVars.Lines)).toBe("2")
		expect(el.style.getPropertyValue(BrMultiLineInput.CSSVars.MinLines)).toBe("2")
		expect(el.style.getPropertyValue(BrMultiLineInput.CSSVars.MaxLines)).toBe("6")

		expect(textarea.getAttribute("id")).toBe("bio-id")
		expect(textarea.getAttribute("name")).toBe("bio")
		expect(field.name).toBe("bio")
		expect(textarea.getAttribute("placeholder")).toBe("Write a short bio...")
		expect(textarea.getAttribute("cols")).toBe("40")
		expect(textarea.getAttribute("wrap")).toBe("hard")
		expect(textarea.required).toBe(true)
		expect(textarea.getAttribute("minlength")).toBe("10")
		expect(textarea.getAttribute("maxlength")).toBe("500")
		expect(textarea.getAttribute("aria-label")).toBe("Biography")

		// Clamping: minLines=5 clamps lines (2 -> 5) and maxLines (2 -> 5)
		maxLines.set(2)
		minLines.set(5)
		expect(field.minLines).toBe(5)
		expect(field.maxLines).toBe(5)
		expect(field.lines).toBe(5)
		expect(el.style.getPropertyValue(BrMultiLineInput.CSSVars.MinLines)).toBe("5")
		expect(el.style.getPropertyValue(BrMultiLineInput.CSSVars.MaxLines)).toBe("5")

		// Clamping: lines > maxLines clamps lines down to maxLines
		minLines.set(1)
		maxLines.set(3)
		lines.set(8)
		expect(field.lines).toBe(3)

		// Invalid and undefined line values remove inline CSS vars and fall back to default 3
		lines.set(0)
		minLines.set(-2)
		maxLines.set(Number.NaN)
		expect(el.style.getPropertyValue(BrMultiLineInput.CSSVars.Lines)).toBe("")
		expect(el.style.getPropertyValue(BrMultiLineInput.CSSVars.MinLines)).toBe("")
		expect(el.style.getPropertyValue(BrMultiLineInput.CSSVars.MaxLines)).toBe("")
		expect(field.lines).toBe(3)
		expect(field.minLines).toBeUndefined()
		expect(field.maxLines).toBeUndefined()

		variant.set("transparent")
		size.set("large")
		align.set("bottom")
		cols.set(undefined)
		wrap.set("soft")
		readOnly.set(true)
		ariaInvalid.set(true)

		expect(el.getAttribute("br:variant")).toBe("transparent")
		expect(el.getAttribute("br:size")).toBe("large")
		expect(el.getAttribute("br:align")).toBe("bottom")
		expect(textarea.getAttribute("cols")).toBeNull()
		expect(textarea.getAttribute("wrap")).toBe("soft")
		expect(textarea.readOnly).toBe(true)
		expect(textarea.getAttribute("readonly")).toBe("")
		expect(textarea.getAttribute("aria-invalid")).toBe("true")

		align.set("invalid" as unknown as BrMultiLineInputAlign)
		expect(field.align).toBe("top")

		// Custom style CSS variable is preserved when options.lines is omitted
		const customStyled = new BrMultiLineInput({
			style: { [BrMultiLineInput.CSSVars.Lines]: "6" },
		})
		const customEl = customStyled.element() as unknown as MockElement
		expect(customEl.style.getPropertyValue(BrMultiLineInput.CSSVars.Lines)).toBe("6")
	})

	it("toggles pure-CSS br:auto-resize reactively without writing inline height to <textarea>", () => {
		const autoResize = new State(true)
		const value = new State("line 1")
		const field = new BrMultiLineInput({ autoResize, value })
		const el = field.element() as unknown as MockElement
		const textarea = el.children[0] as MockElement

		expect(field.autoResize).toBe(true)
		expect(el.getAttribute("br:auto-resize")).toBe("")
		expect(el.getAttribute("br:resize")).toBeNull()
		expect(textarea.style.getPropertyValue("height")).toBe("")

		textarea.value = "line 1\nline 2"
		textarea.dispatchEvent({ type: "input" })
		expect(textarea.style.getPropertyValue("height")).toBe("")

		value.set("line 1\nline 2\nline 3")
		expect(textarea.style.getPropertyValue("height")).toBe("")

		autoResize.set(false)
		expect(field.autoResize).toBe(false)
		expect(el.getAttribute("br:auto-resize")).toBeNull()
		expect(textarea.style.getPropertyValue("height")).toBe("")
	})

	it("mounts leading and trailing slots without detaching <textarea>", () => {
		const leading = new State<BrComponent<any> | undefined>(new BrIcon(EditNote))
		const trailing = new State<StateData<BrComponent<any>>[] | undefined>([
			new BrButton({ variant: [BrButton.Variant.Icon] }, [new BrIcon(Add)]),
		])

		const field = new BrMultiLineInput({ leading, trailing })
		const el = field.element() as unknown as MockElement
		expect(el.children.length).toBe(3)

		const leadingDiv = el.children[0] as MockElement
		const textarea = el.children[1] as MockElement
		const trailingDiv = el.children[2] as MockElement
		expect(leadingDiv.tagName).toBe("DIV")
		expect(textarea.tagName).toBe("TEXTAREA")
		expect(trailingDiv.tagName).toBe("DIV")

		let detachCount = 0
		const origRemove = textarea.remove.bind(textarea)
		textarea.remove = () => {
			detachCount++
			origRemove()
		}

		leading.set(undefined)
		expect(el.children.length).toBe(2)
		expect(el.children[0]).toBe(textarea)
		expect(detachCount).toBe(0)

		trailing.set([])
		expect(el.children.length).toBe(1)
		expect(el.children[0]).toBe(textarea)
		expect(detachCount).toBe(0)

		// Single component static slots
		const staticMulti = new BrMultiLineInput({
			leading: new BrIcon(EditNote),
			trailing: new BrElement("span", {}, [new BrText("0/200")]),
		})
		const staticEl = staticMulti.element() as unknown as MockElement
		expect(staticEl.children.length).toBe(3)
		expect((staticEl.children[1] as MockElement).tagName).toBe("TEXTAREA")
	})

	it("supports two-way value binding, unmanaged preservation, events, focus forwarding, methods, and remove()", () => {
		const pre = new BrMultiLineInput({ value: "draft" })
		expect(pre.textarea).toBeUndefined()
		expect(pre.value).toBe("draft")
		pre.value = "updated-draft"
		expect(pre.value).toBe("updated-draft")
		expect((pre.element().children[0] as unknown as MockElement).value).toBe("updated-draft")

		const value = new State("hello")
		const disabled = new State(false)
		const eventsLog: string[] = []
		const inputEventsLog: string[] = []
		const btn = new BrButton({}, [new BrText("Send")])

		const field = new BrMultiLineInput({
			value,
			disabled,
			trailing: btn,
			events: {
				click: (ev) => {
					eventsLog.push((ev.currentTarget as unknown as MockElement).tagName)
				},
			},
			inputEvents: {
				focus: () => inputEventsLog.push("focus"),
				blur: () => inputEventsLog.push("blur"),
			},
		})

		const el1 = field.element() as unknown as MockElement
		const textarea1 = el1.children[0] as MockElement
		const btnEl = btn.element() as unknown as MockElement

		textarea1.value = "multi\nline"
		textarea1.dispatchEvent({ type: "input" })
		expect(value.value).toBe("multi\nline")

		textarea1.dispatchEvent({ type: "focus" })
		textarea1.dispatchEvent({ type: "blur" })
		textarea1.dispatchEvent({ type: "click", bubbles: true })
		expect(inputEventsLog).toEqual(["focus", "blur"])
		expect(eventsLog).toEqual(["DIV"])

		// Wrapper mousedown forwards focus while interactive button click does not
		el1.dispatchEvent({ type: "mousedown", button: 0, target: el1 })
		expect(textarea1.focusCalls).toBe(1)
		btnEl.dispatchEvent({ type: "mousedown", button: 0, target: btnEl, bubbles: true })
		expect(textarea1.focusCalls).toBe(1)

		field.focus()
		field.blur()
		field.select()
		expect(textarea1.focusCalls).toBe(2)
		expect(textarea1.blurCalls).toBe(1)
		expect(textarea1.selectCalls).toBe(1)
		expect(field.checkValidity()).toBe(true)
		expect(field.reportValidity()).toBe(true)

		// Unmanaged value preservation across reactive attribute changes
		const unmanDisabled = new State(false)
		const unmanaged = new BrMultiLineInput({ value: "base", disabled: unmanDisabled })
		const unmanEl = unmanaged.element().children[0] as unknown as MockElement
		unmanEl.value = "typed"
		unmanDisabled.set(true)
		expect(unmanEl.value).toBe("typed")

		// Clean teardown and recreation
		field.remove()
		expect(el1.removed).toBe(true)
		expect(field.textarea).toBeUndefined()
		expect(textarea1.eventListeners.get("input")?.size ?? 0).toBe(0)
		expect(textarea1.eventListeners.get("focus")?.size ?? 0).toBe(0)

		value.set("reopened")
		disabled.set(true)
		expect(textarea1.value).toBe("multi\nline")
		expect(textarea1.disabled).toBe(false)

		const el2 = field.element() as unknown as MockElement
		expect(el2).not.toBe(el1)
		const textarea2 = el2.children[0] as MockElement
		expect(textarea2.value).toBe("reopened")
		expect(textarea2.disabled).toBe(true)
	})

	it("extends BrElement on wrapper without duplicating id and supports parts", () => {
		const areaClass = new State<string | undefined>("area-a")
		const field = new BrMultiLineInput({
			id: "bio-field",
			className: "bio-wrap",
			attributes: { "data-field": "bio" },
			leading: new BrText("Bio"),
			trailing: new BrText("0/100"),
			parts: {
				leading: { className: "ml-lead" },
				textarea: { className: areaClass, attributes: { "data-part": "textarea" } },
				trailing: { className: "ml-trail" },
			},
		})

		expect(field).toBeInstanceOf(BrElement)
		const el = field.element() as unknown as MockElement
		const leadingEl = el.children[0] as MockElement
		const areaEl = el.children[1] as MockElement
		const trailingEl = el.children[2] as MockElement

		expect(el.classList.contains("br:multi-line-input")).toBe(true)
		expect(el.classList.contains("bio-wrap")).toBe(true)
		expect(el.getAttribute("data-field")).toBe("bio")
		expect(el.getAttribute("id")).toBeNull()

		expect(leadingEl.classList.contains("ml-lead")).toBe(true)
		expect(areaEl.getAttribute("id")).toBe("bio-field")
		expect(areaEl.classList.contains("area-a")).toBe(true)
		expect(areaEl.getAttribute("data-part")).toBe("textarea")
		expect(trailingEl.classList.contains("ml-trail")).toBe(true)

		areaClass.set("area-b")
		expect(areaEl.classList.contains("area-b")).toBe(true)

		field.remove()
		areaClass.set("after-remove")
		expect(areaEl.classList.contains("after-remove")).toBe(false)

		const reopened = field.element() as unknown as MockElement
		expect((reopened.children[1] as MockElement).classList.contains("after-remove")).toBe(true)
		field.remove()
	})
})
