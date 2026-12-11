import { compile } from "sass"
import { beforeEach, describe, expect, it } from "vitest"
import { MockElement } from "./_mock-dom"
import { State } from "../utils/state"
import { BrLinearProgressIndicator } from "../components/linear-progress-indicator/linear-progress-indicator"

describe("BrLinearProgressIndicator", () => {
	beforeEach(() => {
		document.body.replaceChildren()
	})

	it("exports static constants", () => {
		expect(BrLinearProgressIndicator.Classes.LinearProgressIndicator).toBe(
			"br:linear-progress-indicator"
		)
		expect(BrLinearProgressIndicator.Attributes).toEqual({
			Size: "br:size",
			Indeterminate: "br:indeterminate",
			HideTrack: "br:hide-track",
		})
		expect(BrLinearProgressIndicator.CSSVars).toEqual({
			Progress: "--br-linear-progress",
			Buffer: "--br-linear-progress-buffer",
			Height: "--br-linear-progress-height",
		})
		expect(BrLinearProgressIndicator.Size).toEqual({
			Small: "small",
			Medium: "medium",
			Large: "large",
		})
	})

	it("renders indeterminate linear progressbar with buffer and primary bars", () => {
		const indicator = new BrLinearProgressIndicator()
		const el = indicator.element() as unknown as MockElement

		expect(el.tagName).toBe("DIV")
		expect(el.classList.contains("br:linear-progress-indicator")).toBe(true)
		expect(el.getAttribute("role")).toBe("progressbar")
		expect(el.getAttribute("aria-label")).toBe("Loading")
		expect(el.getAttribute("br:size")).toBe("medium")
		expect(el.getAttribute("br:indeterminate")).toBe("")
		expect(el.children.length).toBe(2)
		expect((el.children[0] as MockElement).tagName).toBe("SPAN")
		expect((el.children[1] as MockElement).tagName).toBe("SPAN")
		expect(indicator.isIndeterminate).toBe(true)

		indicator.remove()
	})

	it("toggles br:hide-track reactively and hides the track in styles", () => {
		const hideTrack = new State(false)
		const indicator = new BrLinearProgressIndicator({ value: 50, hideTrack })
		const el = indicator.element() as unknown as MockElement

		expect(indicator.hideTrack).toBe(false)
		expect(el.getAttribute("br:hide-track")).toBeNull()

		hideTrack.set(true)
		expect(indicator.hideTrack).toBe(true)
		expect(el.getAttribute("br:hide-track")).toBe("")

		hideTrack.set(false)
		expect(el.getAttribute("br:hide-track")).toBeNull()
		indicator.remove()

		const hidden = new BrLinearProgressIndicator({ hideTrack: true })
		expect((hidden.element() as unknown as MockElement).getAttribute("br:hide-track")).toBe("")
		hidden.remove()

		const css = compile("src/components/linear-progress-indicator/linear-progress-indicator.scss").css
		expect(css).toMatch(/\[br\\:hide-track\]\s*\{[^}]*background-color:\s*transparent/)
	})

	it("supports reactive value, buffer, min/max clamping, and size", () => {
		const value = new State<number | undefined>(25)
		const buffer = new State<number | undefined>(75)
		const min = new State(0)
		const max = new State(100)
		const size = new State<"small" | "medium" | "large">(
			BrLinearProgressIndicator.Size.Small
		)

		const indicator = new BrLinearProgressIndicator({
			value,
			buffer,
			min,
			max,
			size,
			ariaLabel: "Upload",
		})
		const el = indicator.element() as unknown as MockElement

		expect(el.getAttribute("br:size")).toBe("small")
		expect(el.getAttribute("br:indeterminate")).toBeNull()
		expect(el.getAttribute("aria-valuenow")).toBe("25")
		expect(el.style.getPropertyValue("--br-linear-progress")).toBe("0.25")
		expect(el.style.getPropertyValue("--br-linear-progress-buffer")).toBe("0.75")
		expect(indicator.progress).toBe(0.25)
		expect(indicator.bufferProgress).toBe(0.75)

		max.set(50)
		expect(indicator.value).toBe(25)
		expect(indicator.progress).toBe(0.5)
		expect(indicator.buffer).toBe(50)
		expect(indicator.bufferProgress).toBe(1)

		size.set(BrLinearProgressIndicator.Size.Large)
		expect(el.getAttribute("br:size")).toBe("large")

		value.set(undefined)
		expect(indicator.isIndeterminate).toBe(true)
		expect(el.getAttribute("br:indeterminate")).toBe("")
		expect(el.getAttribute("aria-valuenow")).toBeNull()
		expect(el.style.getPropertyValue("--br-linear-progress")).toBe("")
		expect(el.style.getPropertyValue("--br-linear-progress-buffer")).toBe("1")

		buffer.set(undefined)
		expect(el.style.getPropertyValue("--br-linear-progress-buffer")).toBe("")

		indicator.remove()
	})

	it("supports BrLinearProgressIndicator.Default and clean remove/reopen", () => {
		const indicator = new BrLinearProgressIndicator({ value: 40 })
		const scope = new BrLinearProgressIndicator.Default({
			size: BrLinearProgressIndicator.Size.Small,
			min: 0,
			max: 80,
		}, {}, [indicator])

		const host = document.createElement("div")
		document.body.append(host)
		host.append(...(scope.nodes() as unknown as Node[]))

		const el = indicator.element() as unknown as MockElement
		expect(el.getAttribute("br:size")).toBe("small")
		expect(indicator.progress).toBe(0.5)

		scope.remove()
		expect(el.removed).toBe(true)

		const reopened = indicator.element() as unknown as MockElement
		expect(reopened).not.toBe(el)
		indicator.remove()
	})

	it("uses ease-in-out timing for determinate transitions and indeterminate sweep", () => {
		const scssUrl = new URL(
			"../components/linear-progress-indicator/linear-progress-indicator.scss",
			import.meta.url
		)
		const scssPath = decodeURIComponent(scssUrl.pathname).replace(
			/^\/([A-Za-z]:)/,
			"$1"
		)
		const { css } = compile(scssPath)

		expect(css).toContain("transition-timing-function: ease-in-out;")
		expect(css).not.toContain("var(--br-config-transition-spring)")
		expect(css).toContain(
			"br-linear-progress-indeterminate-translate 1.4s ease-in-out infinite"
		)
		expect(css).toContain(
			"br-linear-progress-indeterminate-scale 1.4s ease-in-out infinite"
		)

		const translateKeyframes = css.match(
			/@keyframes br-linear-progress-indeterminate-translate\s*\{[\s\S]*?\n\}/
		)?.[0]
		expect(translateKeyframes).toBeDefined()
		expect(translateKeyframes).toContain("0%")
		expect(translateKeyframes).toContain("100%")
		expect(translateKeyframes).not.toContain("50%")
	})
})
