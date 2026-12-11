import { compile } from "sass"
import { beforeEach, describe, expect, it } from "vitest"
import { MockElement } from "./_mock-dom"
import { State } from "../utils/state"
import { BrCircularProgressIndicator } from "../components/circular-progress-indicator/circular-progress-indicator"

describe("BrCircularProgressIndicator", () => {
	beforeEach(() => {
		document.body.replaceChildren()
	})

	it("exports static constants", () => {
		expect(BrCircularProgressIndicator.Classes.CircularProgressIndicator).toBe(
			"br:circular-progress-indicator"
		)
		expect(BrCircularProgressIndicator.Attributes).toEqual({
			Size: "br:size",
			Indeterminate: "br:indeterminate",
			HideTrack: "br:hide-track",
		})
		expect(BrCircularProgressIndicator.CSSVars).toEqual({
			Progress: "--br-circular-progress",
			Size: "--br-circular-progress-size",
			Thickness: "--br-circular-progress-thickness",
		})
		expect(BrCircularProgressIndicator.Size).toEqual({
			Small: "small",
			Medium: "medium",
			Large: "large",
		})
	})

	it("renders indeterminate progressbar with SVG circles by default", () => {
		const indicator = new BrCircularProgressIndicator()
		const el = indicator.element() as unknown as MockElement

		expect(el.tagName).toBe("DIV")
		expect(el.classList.contains("br:circular-progress-indicator")).toBe(true)
		expect(el.getAttribute("role")).toBe("progressbar")
		expect(el.getAttribute("aria-label")).toBe("Loading")
		expect(el.getAttribute("br:size")).toBe("medium")
		expect(el.getAttribute("br:indeterminate")).toBe("")
		expect(el.getAttribute("aria-valuenow")).toBeNull()
		expect(indicator.isIndeterminate).toBe(true)
		expect(indicator.value).toBeUndefined()
		expect(indicator.progress).toBe(0)

		const svg = el.children[0] as MockElement
		expect(svg.tagName).toBe("SVG")
		expect(svg.getAttribute("viewBox")).toBe("0 0 36 36")
		expect(svg.children.length).toBe(2)

		indicator.remove()
	})

	it("toggles br:hide-track reactively and hides the track circle in styles", () => {
		const hideTrack = new State(false)
		const indicator = new BrCircularProgressIndicator({ value: 50, hideTrack })
		const el = indicator.element() as unknown as MockElement

		expect(indicator.hideTrack).toBe(false)
		expect(el.getAttribute("br:hide-track")).toBeNull()

		hideTrack.set(true)
		expect(indicator.hideTrack).toBe(true)
		expect(el.getAttribute("br:hide-track")).toBe("")

		hideTrack.set(false)
		expect(el.getAttribute("br:hide-track")).toBeNull()
		indicator.remove()

		const css = compile("src/components/circular-progress-indicator/circular-progress-indicator.scss").css
		expect(css).toMatch(
			/\[br\\:hide-track\]\s*>\s*svg\s*>\s*circle:first-child\s*\{[^}]*display:\s*none/
		)
	})

	it("supports reactive transition between indeterminate and clamped determinate progress", () => {
		const value = new State<number | undefined>(undefined)
		const min = new State(10)
		const max = new State(50)
		const size = new State<"small" | "medium" | "large">(
			BrCircularProgressIndicator.Size.Small
		)
		const valueText = new State<string | undefined>(undefined)

		const indicator = new BrCircularProgressIndicator({
			value,
			min,
			max,
			size,
			ariaLabel: "Syncing",
			ariaValueText: valueText,
		})
		const el = indicator.element() as unknown as MockElement

		expect(el.getAttribute("br:size")).toBe("small")
		expect(el.getAttribute("aria-label")).toBe("Syncing")
		expect(el.getAttribute("br:indeterminate")).toBe("")

		value.set(30)
		expect(indicator.isIndeterminate).toBe(false)
		expect(indicator.value).toBe(30)
		expect(indicator.progress).toBe(0.5)
		expect(el.getAttribute("br:indeterminate")).toBeNull()
		expect(el.getAttribute("aria-valuemin")).toBe("10")
		expect(el.getAttribute("aria-valuemax")).toBe("50")
		expect(el.getAttribute("aria-valuenow")).toBe("30")
		expect(el.style.getPropertyValue("--br-circular-progress")).toBe("0.5")

		// Clamping outside [min, max]
		value.set(999)
		expect(indicator.value).toBe(50)
		expect(indicator.progress).toBe(1)
		expect(el.getAttribute("aria-valuenow")).toBe("50")

		valueText.set("100%")
		expect(el.getAttribute("aria-valuetext")).toBe("100%")

		size.set(BrCircularProgressIndicator.Size.Large)
		expect(el.getAttribute("br:size")).toBe("large")

		// Return to indeterminate
		value.set(undefined)
		expect(indicator.isIndeterminate).toBe(true)
		expect(el.getAttribute("br:indeterminate")).toBe("")
		expect(el.getAttribute("aria-valuenow")).toBeNull()
		expect(el.style.getPropertyValue("--br-circular-progress")).toBe("")

		indicator.remove()
	})

	it("supports BrCircularProgressIndicator.Default and clean remove/reopen", () => {
		const indicator = new BrCircularProgressIndicator({ value: 25 })
		const scope = new BrCircularProgressIndicator.Default({
			size: BrCircularProgressIndicator.Size.Large,
			min: 0,
			max: 50,
			ariaLabel: "Downloading",
		}, {}, [indicator])

		const host = document.createElement("div")
		document.body.append(host)
		host.append(...(scope.nodes() as unknown as Node[]))

		const el = indicator.element() as unknown as MockElement
		expect(el.getAttribute("br:size")).toBe("large")
		expect(el.getAttribute("aria-label")).toBe("Downloading")
		expect(indicator.progress).toBe(0.5)

		scope.remove()
		expect(el.removed).toBe(true)

		const reopened = indicator.element() as unknown as MockElement
		expect(reopened).not.toBe(el)
		expect(reopened.classList.contains("br:circular-progress-indicator")).toBe(true)
		indicator.remove()
	})

	it("loops indeterminate rotation and dash keyframes seamlessly without stutter", () => {
		const scssUrl = new URL(
			"../components/circular-progress-indicator/circular-progress-indicator.scss",
			import.meta.url
		)
		const scssPath = decodeURIComponent(scssUrl.pathname).replace(
			/^\/([A-Za-z]:)/,
			"$1"
		)
		const { css } = compile(scssPath)

		const rotateKeyframes = css.match(
			/@keyframes br-circular-progress-rotate\s*\{[\s\S]*?\n\}/
		)?.[0]
		expect(rotateKeyframes).toBeDefined()
		expect(rotateKeyframes).toContain("rotate(-90deg)")
		expect(rotateKeyframes).toContain("rotate(270deg)")
		expect(rotateKeyframes).not.toContain("rotate(360deg)")

		const dashKeyframes = css.match(
			/@keyframes br-circular-progress-dash\s*\{[\s\S]*?\n\}/
		)?.[0]
		expect(dashKeyframes).toBeDefined()
		expect(dashKeyframes).toContain("stroke-dasharray: 1 93.2478;")
		expect(dashKeyframes).toContain("stroke-dasharray: 70 24.2478;")
		expect(dashKeyframes).toContain("stroke-dashoffset: -24.2478;")
		expect(dashKeyframes).toContain("stroke-dashoffset: -94.2478;")

		expect(css).toContain("br-circular-progress-rotate 2s linear infinite")
		expect(css).toContain("br-circular-progress-dash 1.5s ease-in-out infinite")
		expect(css).not.toContain("var(--br-config-transition-spring)")
	})
})
