import { beforeEach, describe, expect, it } from "vitest"
import type { MockNode, MockTextNode } from "./_mock-dom"
import { MockElement } from "./_mock-dom"
import { BrButton } from "../components/button/button"
import { BrMenu, BrMenuItem } from "../components/menu/menu"
import { BrSnackBar } from "../components/snackbar/snackbar"
import {
	colorContrastPercentage,
	colorContrastRatio,
	colorLuminance,
	generateAccentPalette,
	generateColorAccent,
	parseColor,
	type RgbColor,
} from "../components/_color"
import {
	BrConfig,
	type BrConfigAnimation,
	type BrConfigDensity,
	type BrConfigDirection,
	type BrConfigResolvedAnimation,
	type BrConfigResolvedDensity,
	type BrConfigResolvedTheme,
	type BrConfigSnapshot,
	type BrConfigTheme,
} from "../components/config/config"
import { withoutDefaults } from "../components/component/component"
import { arSA, enUS, isRtlLocale, mergeLocale, resolveLocaleDirection } from "../locales/index"
import { BrTab, BrTabs } from "../components/tabs/tabs"
import { BrDatePickerView } from "../components/date-picker-view/date-picker-view"
import {
	findTopLayerContainer,
	isRtlElement,
	resolveConfigContainer,
} from "../components/_utils"
import { css as buttonCss } from "../components/button/button.css"
import { css as cardCss } from "../components/card/card.css"
import { css as checkboxCss } from "../components/checkbox/checkbox.css"
import { css as circularCss } from "../components/circular-progress-indicator/circular-progress-indicator.css"
import { css as colorPickerViewCss } from "../components/color-picker-view/color-picker-view.css"
import { css as comboboxCss } from "../components/combobox/combobox.css"
import { css as configCss } from "../components/config/config.css"
import { css as dateInputCss } from "../components/date-input/date-input.css"
import { css as datePickerViewCss } from "../components/date-picker-view/date-picker-view.css"
import { css as dialogCss } from "../components/dialog/dialog.css"
import { css as drawerCss } from "../components/drawer/drawer.css"
import { css as iconCss } from "../components/icon/icon.css"
import { css as imageCss } from "../components/image/image.css"
import { css as inputCss } from "../components/input/input.css"
import { css as linearCss } from "../components/linear-progress-indicator/linear-progress-indicator.css"
import { css as menuCss } from "../components/menu/menu.css"
import { css as multiLineInputCss } from "../components/multi-line-input/multi-line-input.css"
import { css as popoverCss } from "../components/popover/popover.css"
import { css as radioButtonCss } from "../components/radio-button/radio-button.css"
import { css as scrollAreaCss } from "../components/scroll-area/scroll-area.css"
import { css as sliderCss } from "../components/slider/slider.css"
import { css as snackbarCss } from "../components/snackbar/snackbar.css"
import { css as switchCss } from "../components/switch/switch.css"
import { css as tabsCss } from "../components/tabs/tabs.css"
import { css as timeInputCss } from "../components/time-input/time-input.css"
import { css as timePickerCss } from "../components/time-picker/time-picker.css"
import { css as toolbarCss } from "../components/toolbar/toolbar.css"
import { css as tooltipCss } from "../components/tooltip/tooltip.css"
import { css as videoCss } from "../components/video/video.css"
import { BrDialog } from "../components/dialog/dialog"
import { BrDrawer } from "../components/drawer/drawer"
import { BrElement } from "../components/element/element"
import { BrImage } from "../components/image/image"
import { BrPopover } from "../components/popover/popover"
import { BrTooltip } from "../components/tooltip/tooltip"
import { State } from "../utils/state"

describe("BrConfig", () => {
	beforeEach(() => {
		document.body.replaceChildren()
		;(document as unknown as { activeElement?: Element | null }).activeElement = null
	})

	it("exports Classes, Attributes, Theme, Animation, Density, and Tokens constants", () => {
		expect(BrConfig.Classes.Config).toBe("br:config")
		expect(BrConfig.Attributes.Theme).toBe("br:theme")
		expect(BrConfig.Attributes.Animation).toBe("br:animation")
		expect(BrConfig.Attributes.Density).toBe("br:density")
		expect(BrConfig.Attributes.Direction).toBe("br:direction")
		expect(BrConfig.Attributes.Background).toBe("br:background")
		expect(BrConfig.Theme).toEqual({
			System: "system",
			Light: "light",
			Dark: "dark",
		})
		expect(BrConfig.Animation).toEqual({
			System: "system",
			On: "on",
			Off: "off",
		})
		expect(BrConfig.Density).toEqual({
			Auto: "auto",
			Compact: "compact",
			Comfortable: "comfortable",
		})
		expect(BrConfig.Direction).toEqual({
			Auto: "auto",
			Ltr: "ltr",
			Rtl: "rtl",
		})
		expect(BrConfig.Tokens.Colors.Accent).toBe("var(--br-config-color-accent)")
		expect(BrConfig.Tokens.Colors.Border).toBe("var(--br-config-color-border)")
		expect(configCss).toContain("--br-config-color-border: var(--br-config-color-on-surface), 0.32")
		expect(BrConfig.Tokens.Durations.Transition).toBe("var(--br-config-duration-transition)")
		expect(BrConfig.Tokens.FontFamilies.SansSerif).toBe("var(--br-config-font-family-sans-serif)")
		expect(BrConfig.Tokens.FontSizes.XS).toBe("var(--br-config-font-size-xs)")
		expect(BrConfig.Tokens.FontSizes.Caption).toBe("var(--br-config-font-size-caption)")
		expect(BrConfig.Tokens.FontSizes.Control).toBe("var(--br-config-font-size-control)")
		expect(BrConfig.Tokens.Radii.None).toBe("var(--br-config-radius-none)")
		expect(BrConfig.Tokens.Radii.S).toBe("var(--br-config-radius-s)")
		expect(BrConfig.Tokens.Radii.Pill).toBe("var(--br-config-radius-pill)")
		expect(BrConfig.Tokens.Radii.Full).toBe("var(--br-config-radius-full)")
		expect(BrConfig.Tokens.Shadows.Shadow1).toBe("var(--br-config-shadow-1)")
		expect(BrConfig.Tokens.Spaces.XXS).toBe("var(--br-config-space-xxs)")
		expect(BrConfig.Tokens.Spaces.M).toBe("var(--br-config-space-m)")
		expect(BrConfig.Tokens.Spaces.XXXL).toBe("var(--br-config-space-xxxl)")
		expect(BrConfig.Tokens.Spaces.XXXXXL).toBe("var(--br-config-space-xxxxxl)")
		expect(BrConfig.Tokens.Transitions.Spring).toBe("var(--br-config-transition-spring)")
	})

	it("renders <div> with br:config, default system theme/animation, auto density, and painted background", () => {
		const cfg = new BrConfig({}, [new BrElement("span", {}, ["Hello"])])
		const el = cfg.element() as unknown as MockElement

		expect(el.tagName).toBe("DIV")
		expect(el.classList.contains("br:config")).toBe(true)
		expect(el.getAttribute("br:theme")).toBe("system")
		expect(el.getAttribute("br:animation")).toBe("system")
		expect(el.getAttribute("br:density")).toBe("auto")
		expect(el.getAttribute("br:direction")).toBe("auto")
		expect(el.getAttribute("dir")).toBe("ltr")
		expect(el.getAttribute("br:background")).toBeNull()
		expect(el.children.length).toBe(1)
		expect((el.children[0] as MockElement).tagName).toBe("SPAN")

		cfg.remove()
	})

	it("updates br:theme, br:animation, br:density, br:background, and inline tokens reactively", () => {
		const theme = new State<BrConfigTheme>(BrConfig.Theme.Light)
		const animation = new State<BrConfigAnimation>(BrConfig.Animation.On)
		const density = new State<BrConfigDensity>(BrConfig.Density.Comfortable)
		const background = new State(false)
		const accent = new State("16, 185, 129")

		const cfg = new BrConfig({
			theme,
			animation,
			density,
			background,
			style: { "--br-config-color-accent": accent },
		}, ["Content"])
		const el = cfg.element() as unknown as MockElement

		expect(el.getAttribute("br:theme")).toBe("light")
		expect(el.getAttribute("br:animation")).toBe("on")
		expect(el.getAttribute("br:density")).toBe("comfortable")
		expect(el.getAttribute("br:background")).toBe("false")
		expect(el.style.getPropertyValue("--br-config-color-accent")).toBe("16, 185, 129")
		expect((el.children[0] as MockTextNode).nodeValue).toBe("Content")

		theme.set(BrConfig.Theme.Dark)
		animation.set(BrConfig.Animation.Off)
		density.set(BrConfig.Density.Compact)
		background.set(true)
		accent.set("139, 92, 246")

		expect(el.getAttribute("br:theme")).toBe("dark")
		expect(el.getAttribute("br:animation")).toBe("off")
		expect(el.getAttribute("br:density")).toBe("compact")
		expect(el.getAttribute("br:background")).toBeNull()
		expect(el.style.getPropertyValue("--br-config-color-accent")).toBe("139, 92, 246")

		// Invalid enum values fall back to default mode
		theme.set("sepia" as BrConfigTheme)
		animation.set("instant" as BrConfigAnimation)
		density.set("spacious" as BrConfigDensity)
		expect(el.getAttribute("br:theme")).toBe("system")
		expect(el.getAttribute("br:animation")).toBe("system")
		expect(el.getAttribute("br:density")).toBe("auto")

		cfg.remove()
		expect(el.removed).toBe(true)

		// Subscriptions are cleaned up after remove() and remounting works cleanly
		theme.set(BrConfig.Theme.Dark)
		expect(el.getAttribute("br:theme")).toBe("system")
		const el2 = cfg.element() as unknown as MockElement
		expect(el2).not.toBe(el)
		expect(el2.getAttribute("br:theme")).toBe("dark")

		cfg.remove()
	})

	it("supports BrConfig.Default scoped defaults and nested theme scopes", () => {
		const outer = new BrConfig({ theme: BrConfig.Theme.Dark }, [
			new BrConfig.Default(
				{
					theme: BrConfig.Theme.Light,
					animation: BrConfig.Animation.Off,
					density: BrConfig.Density.Comfortable,
					background: false,
				},
				{},
				[new BrConfig({}, ["Nested"])]
			),
		])

		const outerEl = outer.element() as unknown as MockElement
		const innerEl = outerEl.children.find(
			(n): n is MockElement => n instanceof MockElement && n.classList.contains("br:config")
		)!
		expect(outerEl.getAttribute("br:theme")).toBe("dark")
		expect(innerEl.getAttribute("br:theme")).toBe("light")
		expect(innerEl.getAttribute("br:animation")).toBe("off")
		expect(innerEl.getAttribute("br:density")).toBe("comfortable")
		expect(innerEl.getAttribute("br:background")).toBe("false")

		outer.remove()
	})

	it("scopes all CSS tokens and resets to .br:config with zero :root or global leakage", () => {
		expect(configCss).toContain(".br\\:config{")
		expect(configCss).toContain(".br\\:config[br\\:background=false]{background-color:rgba(0,0,0,0)}")
		expect(configCss).toContain(".br\\:config[br\\:theme=light]{")
		expect(configCss).toContain(".br\\:config[br\\:theme=dark]{")
		expect(configCss).toContain(".br\\:config[br\\:animation=on]{")
		expect(configCss).toContain(".br\\:config[br\\:animation=off]{")
		expect(configCss).toContain(".br\\:config[br\\:density=compact]{")
		expect(configCss).toContain(".br\\:config[br\\:density=comfortable]{")
		expect(configCss).toContain("@media(pointer: coarse){.br\\:config[br\\:density=auto]{")
		expect(configCss).toContain("--br-config-font-size-caption-compact: var(--br-config-font-size-s)")
		expect(configCss).toContain("--br-config-font-size-caption-comfortable: var(--br-config-font-size-xs)")
		expect(configCss).toContain("--br-config-font-size-control-compact: var(--br-config-font-size-xs)")
		expect(configCss).toContain("--br-config-font-size-control-comfortable: var(--br-config-font-size-xxs)")
		expect(configCss).toContain("--br-config-radius-pill-compact: 0.25rem")
		expect(configCss).toContain("--br-config-radius-pill-comfortable: 1.25rem")
		expect(configCss).toContain("--br-config-space-m-compact: 0.75rem")
		expect(configCss).toContain("--br-config-space-m-comfortable: 1rem")
		expect(configCss).toContain("--br-config-space-xxxl-compact: 2rem")
		expect(configCss).toContain("--br-config-space-xxxl-comfortable: 2.5rem")
		expect(configCss).toContain(":where(.br\\:config,.br\\:config *)")

		expect(configCss).not.toContain(":root")
		expect(configCss).not.toMatch(/(^|[},])(\*|body|html)\{/)
		expect(circularCss).not.toContain(":root")
		expect(linearCss).not.toContain(":root")
		expect(imageCss).not.toContain(":root")
		expect(circularCss).toContain(".br\\:config[br\\:animation=off]")
		expect(linearCss).toContain(".br\\:config[br\\:animation=off]")
		expect(imageCss).toContain(".br\\:config[br\\:animation=off]")

		const tokenDrivenStylesheets = [
			cardCss,
			dialogCss,
			drawerCss,
			iconCss,
			imageCss,
			linearCss,
			popoverCss,
			scrollAreaCss,
			toolbarCss,
			tooltipCss,
			videoCss,
		]
		for (const stylesheet of tokenDrivenStylesheets) {
			expect(stylesheet).not.toContain(":root")
			expect(stylesheet).toMatch(/var\(--br-config-(font-size-(caption|control)|radius-|space-)/)
		}

		const densityStylesheets = [
			buttonCss,
			checkboxCss,
			circularCss,
			colorPickerViewCss,
			comboboxCss,
			dateInputCss,
			datePickerViewCss,
			inputCss,
			menuCss,
			multiLineInputCss,
			radioButtonCss,
			sliderCss,
			snackbarCss,
			switchCss,
			tabsCss,
			timeInputCss,
			timePickerCss,
		]
		for (const stylesheet of densityStylesheets) {
			expect(stylesheet).not.toContain(":root")
			expect(stylesheet).toContain(".br\\:config[br\\:density=compact]{")
			expect(stylesheet).toContain(".br\\:config[br\\:density=comfortable]{")
			expect(stylesheet).toContain("@media(pointer: coarse){.br\\:config[br\\:density=auto]{")
		}
	})

	it("mounts Top Layer overlays inside their enclosing or active BrConfig island", async () => {
		const btnA = new BrButton({}, ["Trigger A"])
		const btnB = new BrButton({}, ["Trigger B"])
		const imgA = new BrImage({
			src: "https://example.com/a.png",
			preview: true,
		})
		const tipBtn = new BrButton({}, ["Tip"])
		const tip = new BrTooltip({
			content: "Scoped tooltip",
			openDelay: 0,
			closeDelay: 0,
		}, [tipBtn])

		const islandA = new BrConfig({ id: "island-a", theme: BrConfig.Theme.Light }, [
			btnA,
			imgA,
			tip,
		])
		const pop = new BrPopover({}, ["Pop B"])
		const dialog = new BrDialog({}, ["Hello B"])
		const drawer = new BrDrawer({}, ["Custom"])

		const islandB = new BrConfig({ id: "island-b", theme: BrConfig.Theme.Dark }, [
			btnB,
			pop,
			dialog,
			drawer,
		])

		const elA = islandA.element() as unknown as MockElement
		const elB = islandB.element() as unknown as MockElement
		document.body.append(elA as unknown as Node, elB as unknown as Node)

		// Popover placed inside islandB mounts into islandB, not document.body
		expect(pop.popoverElement).toBeUndefined()
		const popPromise = pop.open({ anchor: btnB })
		const popEl = pop.popoverElement as unknown as MockElement
		expect(popEl.parentNode).toBe(elB)
		pop.close()
		await popPromise
		expect(pop.popoverElement).toBeUndefined()

		// Pointer-mode Tooltip inside islandA mounts into islandA
		const tipTriggerEl = tipBtn.element() as unknown as MockElement
		tipTriggerEl.dispatchEvent({ type: "pointerover", bubbles: true, clientX: 12, clientY: 16 })
		const tipPopover = elA.children.find(
			(n): n is MockElement => n instanceof MockElement && n.classList.contains("br:popover")
		)
		expect(tipPopover).toBeDefined()
		tip.hide()

		// Image preview <dialog> inside islandA mounts into islandA
		imgA.openPreview()
		const previewDialog = elA.children.find(
			(n): n is MockElement => n instanceof MockElement && n.classList.contains("br:image-preview")
		)
		expect(previewDialog).toBeDefined()
		imgA.closePreview()

		// Dialog placed inside islandB mounts into islandB when opened
		expect(dialog.dialogElement).toBeUndefined()
		const dlgPromise = dialog.open()
		expect((dialog.dialogElement as unknown as MockElement).parentNode).toBe(elB)
		dialog.close()
		await dlgPromise
		expect(dialog.dialogElement).toBeUndefined()

		// Drawer placed inside islandB mounts into islandB when opened
		expect(drawer.drawerElement).toBeUndefined()
		const drwPromise = drawer.open()
		expect((drawer.drawerElement as unknown as MockElement).parentNode).toBe(elB)
		drawer.close()
		await drwPromise
		expect(drawer.drawerElement).toBeUndefined()

		islandA.remove()
		islandB.remove()
	})

	it("mounts tree-placed BrDialog inside enclosing BrConfig even when a nested BrConfig exists", async () => {
		const nested = new BrConfig({ theme: BrConfig.Theme.Dark }, ["Preview"])
		const dialog = new BrDialog({}, ["Root fallback"])
		const appShell = new BrConfig({ theme: BrConfig.Theme.Light }, [nested, dialog])
		const appEl = appShell.element() as unknown as MockElement
		document.body.append(appEl as unknown as Node)

		const promise = dialog.open()
		expect((dialog.dialogElement as unknown as MockElement).parentNode).toBe(appEl)
		dialog.close()
		await promise

		appShell.remove()
	})

	it("computes WCAG luminance, contrast ratio, percentage, and accessible accent palettes", () => {
		const white: RgbColor = { r: 255, g: 255, b: 255, a: 1 }
		const black: RgbColor = { r: 0, g: 0, b: 0, a: 1 }
		const biru: RgbColor = { r: 1, g: 66, b: 127, a: 1 }
		const emerald = parseColor("#10b981")!
		const gray = parseColor("#808080")!

		expect(colorLuminance(white)).toBeCloseTo(1, 5)
		expect(colorLuminance(black)).toBeCloseTo(0, 5)
		expect(colorContrastRatio(white, black)).toBeCloseTo(21, 5)
		expect(colorContrastPercentage(white, black)).toBeCloseTo(100, 5)
		expect(colorContrastPercentage(white, white)).toBe(0)

		// Already-high-contrast seed is preserved directly
		expect(generateColorAccent(biru, white, 10)).toEqual(biru)

		// Neutral gray stays achromatic instead of picking up a red hue
		const lightGray = generateColorAccent(gray, white, 10)
		expect(lightGray.r).toBe(lightGray.g)
		expect(lightGray.g).toBe(lightGray.b)
		expect(colorContrastRatio(lightGray, white)).toBeGreaterThanOrEqual(10)

		// NaN channel input is safely clamped and impossible contrast falls back cleanly
		const safe = generateColorAccent({ r: Number.NaN, g: 128, b: 200, a: 1 }, white, 10)
		expect(Number.isFinite(safe.r)).toBe(true)
		expect(generateColorAccent(emerald, gray, 30)).toEqual({ ...emerald, a: 1 })

		const palette = generateAccentPalette(emerald)
		expect(colorContrastRatio(palette.light, white)).toBeGreaterThanOrEqual(10)
		expect(colorContrastRatio(palette.dark, black)).toBeGreaterThanOrEqual(10)
		expect(colorContrastRatio(palette.light, palette.onLight)).toBeGreaterThanOrEqual(10)
		expect(colorContrastRatio(palette.dark, palette.onDark)).toBeGreaterThanOrEqual(10)
		expect(palette.onLight).toEqual(white)
		expect(palette.onDark).toEqual(black)
	})

	it("applies, updates, inherits, and cleans up auto-contrasted BrConfig accent tokens", () => {
		const accent = new State<string | RgbColor | undefined>("#10b981")
		const cfg = new BrConfig({
			accent,
			style: { padding: "1rem" },
		}, ["Accent"])
		const el = cfg.element() as unknown as MockElement

		expect(BrConfig.CSSVars).toEqual({
			AccentLight: "--br-config-color-accent-light",
			OnAccentLight: "--br-config-color-on-accent-light",
			AccentDark: "--br-config-color-accent-dark",
			OnAccentDark: "--br-config-color-on-accent-dark",
		})

		const emeraldPalette = generateAccentPalette(parseColor("#10b981")!)
		const triplet = (c: RgbColor) => `${c.r}, ${c.g}, ${c.b}`
		expect(el.style.getPropertyValue(BrConfig.CSSVars.AccentLight)).toBe(
			triplet(emeraldPalette.light)
		)
		expect(el.style.getPropertyValue(BrConfig.CSSVars.OnAccentLight)).toBe("255, 255, 255")
		expect(el.style.getPropertyValue(BrConfig.CSSVars.AccentDark)).toBe(
			triplet(emeraldPalette.dark)
		)
		expect(el.style.getPropertyValue(BrConfig.CSSVars.OnAccentDark)).toBe("0, 0, 0")
		expect(el.style.getPropertyValue("padding")).toBe("1rem")

		// Reactive RgbColor object update
		const violet = parseColor("#8b5cf6")!
		accent.set(violet)
		const violetPalette = generateAccentPalette(violet)
		expect(el.style.getPropertyValue(BrConfig.CSSVars.AccentLight)).toBe(
			triplet(violetPalette.light)
		)
		expect(el.style.getPropertyValue(BrConfig.CSSVars.AccentDark)).toBe(
			triplet(violetPalette.dark)
		)

		// Unsetting or passing invalid color clears only managed accent CSS vars
		accent.set(undefined)
		expect(el.style.getPropertyValue(BrConfig.CSSVars.AccentLight)).toBe("")
		expect(el.style.getPropertyValue(BrConfig.CSSVars.OnAccentLight)).toBe("")
		expect(el.style.getPropertyValue(BrConfig.CSSVars.AccentDark)).toBe("")
		expect(el.style.getPropertyValue(BrConfig.CSSVars.OnAccentDark)).toBe("")
		expect(el.style.getPropertyValue("padding")).toBe("1rem")

		// BrConfig.Default propagates accent, and remove() cleans up cleanly
		accent.set("hsl(38, 92%, 50%)")
		const scoped = new BrConfig.Default({ accent: "rgb(239, 68, 68)" }, {}, [
			new BrConfig({}, ["Inherited"]),
		])
		const scopedNodes = scoped.nodes() as unknown as MockNode[]
		const innerEl = scopedNodes.find(
			(n): n is MockElement => n instanceof MockElement && n.classList.contains("br:config")
		)!
		const redPalette = generateAccentPalette({ r: 239, g: 68, b: 68, a: 1 })
		expect(innerEl.style.getPropertyValue(BrConfig.CSSVars.AccentLight)).toBe(
			triplet(redPalette.light)
		)

		scoped.remove()
		expect(innerEl.style.getPropertyValue(BrConfig.CSSVars.AccentLight)).toBe("")

		cfg.remove()
		expect(el.style.getPropertyValue(BrConfig.CSSVars.AccentLight)).toBe("")
		const el2 = cfg.element() as unknown as MockElement
		expect(el2.style.getPropertyValue(BrConfig.CSSVars.AccentLight)).not.toBe("")
		cfg.remove()
	})

	it("resolves isCurrentThemeLight, isCurrentAnimationOn, and isCurrentDensityComfortable in explicit and auto/system modes", () => {
		const win = window as unknown as {
			matchMedia?: (query: string) => {
				matches: boolean
				media: string
				addEventListener: (type: string, fn: (ev: { matches: boolean }) => void) => void
				removeEventListener: (type: string, fn: (ev: { matches: boolean }) => void) => void
			}
		}
		const prevMatchMedia = win.matchMedia

		const matchesByQuery = new Map<string, boolean>([
			["(prefers-color-scheme: dark)", false],
			["(prefers-reduced-motion: reduce)", false],
			["(pointer: coarse)", false],
		])
		const listenersByQuery = new Map<string, Set<(ev: { matches: boolean }) => void>>()

		const setQueryMatch = (query: string, value: boolean) => {
			matchesByQuery.set(query, value)
			const listeners = listenersByQuery.get(query)
			if (listeners) {
				for (const fn of [...listeners]) {
					fn({ matches: value })
				}
			}
		}

		try {
			// Safe fallback when matchMedia is unavailable
			delete win.matchMedia
			const fallbackCfg = new BrConfig()
			expect(fallbackCfg.isCurrentThemeLight).toBe(true)
			expect(fallbackCfg.isCurrentAnimationOn).toBe(true)
			expect(fallbackCfg.isCurrentDensityComfortable).toBe(false)

			win.matchMedia = (query: string) => {
				let listeners = listenersByQuery.get(query)
				if (!listeners) {
					listeners = new Set()
					listenersByQuery.set(query, listeners)
				}

				return {
					get matches() {
						return matchesByQuery.get(query) ?? false
					},
					media: query,
					addEventListener: (_type, fn) => {
						listeners!.add(fn)
					},
					removeEventListener: (_type, fn) => {
						listeners!.delete(fn)
					},
				}
			}

			// Explicit modes ignore OS/pointer preferences
			setQueryMatch("(prefers-color-scheme: dark)", true)
			setQueryMatch("(prefers-reduced-motion: reduce)", true)
			setQueryMatch("(pointer: coarse)", true)
			const lightOnCompact = new BrConfig({
				theme: BrConfig.Theme.Light,
				animation: BrConfig.Animation.On,
				density: BrConfig.Density.Compact,
			})
			expect(lightOnCompact.isCurrentThemeLight).toBe(true)
			expect(lightOnCompact.isCurrentAnimationOn).toBe(true)
			expect(lightOnCompact.isCurrentDensityComfortable).toBe(false)
			expect(lightOnCompact.transitionDuration()).toBe(200)
			expect(lightOnCompact.transitionDuration(350)).toBe(350)
			expect(lightOnCompact.transitionDuration(-10)).toBe(0)
			expect(lightOnCompact.transitionDuration(Number.NaN)).toBe(0)

			setQueryMatch("(prefers-color-scheme: dark)", false)
			setQueryMatch("(prefers-reduced-motion: reduce)", false)
			setQueryMatch("(pointer: coarse)", false)
			const darkOffComfortable = new BrConfig({
				theme: BrConfig.Theme.Dark,
				animation: BrConfig.Animation.Off,
				density: BrConfig.Density.Comfortable,
			})
			expect(darkOffComfortable.isCurrentThemeLight).toBe(false)
			expect(darkOffComfortable.isCurrentAnimationOn).toBe(false)
			expect(darkOffComfortable.isCurrentDensityComfortable).toBe(true)
			expect(darkOffComfortable.transitionDuration()).toBe(0)
			expect(darkOffComfortable.transitionDuration(350)).toBe(0)

			// Reactive State options + live OS/pointer preference tracking in auto/system mode
			const theme = new State<BrConfigTheme>(BrConfig.Theme.System)
			const animation = new State<BrConfigAnimation>(BrConfig.Animation.System)
			const density = new State<BrConfigDensity>(BrConfig.Density.Auto)
			const reactiveCfg = new BrConfig({ theme, animation, density })

			const isLight = State.computed(() => reactiveCfg.isCurrentThemeLight)
			const isAnimOn = State.computed(() => reactiveCfg.isCurrentAnimationOn)
			const isComfortable = State.computed(() => reactiveCfg.isCurrentDensityComfortable)
			const duration = State.computed(() => reactiveCfg.transitionDuration())
			const lightEvents: boolean[] = []
			const animEvents: boolean[] = []
			const comfortableEvents: boolean[] = []
			const durationEvents: number[] = []
			const unsubLight = isLight.subscribe((v) => lightEvents.push(v), true)
			const unsubAnim = isAnimOn.subscribe((v) => animEvents.push(v), true)
			const unsubComfortable = isComfortable.subscribe((v) => comfortableEvents.push(v), true)
			const unsubDuration = duration.subscribe((v) => durationEvents.push(v), true)

			expect(lightEvents).toEqual([true])
			expect(animEvents).toEqual([true])
			expect(comfortableEvents).toEqual([false])
			expect(durationEvents).toEqual([200])

			setQueryMatch("(prefers-color-scheme: dark)", true)
			setQueryMatch("(prefers-reduced-motion: reduce)", true)
			setQueryMatch("(pointer: coarse)", true)
			expect(reactiveCfg.isCurrentThemeLight).toBe(false)
			expect(reactiveCfg.isCurrentAnimationOn).toBe(false)
			expect(reactiveCfg.isCurrentDensityComfortable).toBe(true)
			expect(reactiveCfg.transitionDuration()).toBe(0)
			expect(reactiveCfg.transitionDuration(400)).toBe(0)
			expect(lightEvents).toEqual([true, false])
			expect(animEvents).toEqual([true, false])
			expect(comfortableEvents).toEqual([false, true])
			expect(durationEvents).toEqual([200, 0])

			// Switching away from auto/system mode overrides preferences and detaches media listeners
			theme.set(BrConfig.Theme.Light)
			animation.set(BrConfig.Animation.On)
			density.set(BrConfig.Density.Compact)
			expect(lightEvents).toEqual([true, false, true])
			expect(animEvents).toEqual([true, false, true])
			expect(comfortableEvents).toEqual([false, true, false])
			expect(durationEvents).toEqual([200, 0, 200])
			expect(listenersByQuery.get("(prefers-color-scheme: dark)")?.size ?? 0).toBe(0)
			expect(listenersByQuery.get("(prefers-reduced-motion: reduce)")?.size ?? 0).toBe(0)
			expect(listenersByQuery.get("(pointer: coarse)")?.size ?? 0).toBe(0)

			// Media changes while not in auto/system mode do not re-trigger
			setQueryMatch("(prefers-color-scheme: dark)", false)
			setQueryMatch("(prefers-reduced-motion: reduce)", false)
			setQueryMatch("(pointer: coarse)", false)
			expect(lightEvents).toEqual([true, false, true])
			expect(animEvents).toEqual([true, false, true])
			expect(comfortableEvents).toEqual([false, true, false])
			expect(durationEvents).toEqual([200, 0, 200])

			// Invalid enum values fall back to auto/system mode
			theme.set("sepia" as BrConfigTheme)
			animation.set("instant" as BrConfigAnimation)
			density.set("spacious" as BrConfigDensity)
			setQueryMatch("(prefers-color-scheme: dark)", true)
			setQueryMatch("(prefers-reduced-motion: reduce)", true)
			setQueryMatch("(pointer: coarse)", true)
			expect(reactiveCfg.isCurrentThemeLight).toBe(false)
			expect(reactiveCfg.isCurrentAnimationOn).toBe(false)
			expect(reactiveCfg.isCurrentDensityComfortable).toBe(true)
			expect(reactiveCfg.transitionDuration()).toBe(0)

			unsubLight()
			unsubAnim()
			unsubComfortable()
			unsubDuration()

			// BrConfig.Default inheritance updates effective theme, animation, and density on mount
			const innerCfg = new BrConfig()
			const inheritedLight = State.computed(() => innerCfg.isCurrentThemeLight)
			const inheritedAnim = State.computed(() => innerCfg.isCurrentAnimationOn)
			const inheritedComfortable = State.computed(() => innerCfg.isCurrentDensityComfortable)
			const inheritedLightEvents: boolean[] = []
			const inheritedAnimEvents: boolean[] = []
			const inheritedComfortableEvents: boolean[] = []
			const unsubInheritedLight = inheritedLight.subscribe(
				(v) => inheritedLightEvents.push(v),
				true
			)
			const unsubInheritedAnim = inheritedAnim.subscribe(
				(v) => inheritedAnimEvents.push(v),
				true
			)
			const unsubInheritedComfortable = inheritedComfortable.subscribe(
				(v) => inheritedComfortableEvents.push(v),
				true
			)

			const scoped = new BrConfig.Default(
				{
					theme: BrConfig.Theme.Light,
					animation: BrConfig.Animation.On,
					density: BrConfig.Density.Compact,
				},
				{},
				[innerCfg]
			)
			scoped.nodes()
			expect(innerCfg.isCurrentThemeLight).toBe(true)
			expect(innerCfg.isCurrentAnimationOn).toBe(true)
			expect(innerCfg.isCurrentDensityComfortable).toBe(false)
			expect(inheritedLightEvents).toEqual([false, true])
			expect(inheritedAnimEvents).toEqual([false, true])
			expect(inheritedComfortableEvents).toEqual([true, false])

			unsubInheritedLight()
			unsubInheritedAnim()
			unsubInheritedComfortable()
			scoped.remove()
		}
		finally {
			if (prevMatchMedia === undefined) {
				delete win.matchMedia
			}
			else {
				win.matchMedia = prevMatchMedia
			}
		}
	})

	it("supports RTL/LTR direction modes, locale auto-detection, reactive updates, and BrConfig.Default", () => {
		expect(isRtlLocale("ar-SA")).toBe(true)
		expect(isRtlLocale("he")).toBe(true)
		expect(isRtlLocale("fa-IR")).toBe(true)
		expect(isRtlLocale("ur-PK")).toBe(true)
		expect(isRtlLocale("az-Arab")).toBe(true)
		expect(isRtlLocale("az-Latn")).toBe(false)
		expect(isRtlLocale("en-US")).toBe(false)
		expect(resolveLocaleDirection(arSA)).toBe("rtl")
		expect(resolveLocaleDirection(enUS)).toBe("ltr")
		expect(resolveLocaleDirection(mergeLocale(arSA, { common: { cancel: "إلغاء" } }))).toBe("rtl")
		expect(resolveLocaleDirection(mergeLocale(arSA, { code: "en-US" }))).toBe("ltr")
		expect(resolveLocaleDirection(mergeLocale(enUS, { dir: "rtl" }))).toBe("rtl")

		const direction = new State<BrConfigDirection>(BrConfig.Direction.Auto)
		const locale = new State(enUS)
		const cfg = new BrConfig({ direction, locale })
		const rtlEvents: boolean[] = []
		const computedRtl = State.computed(() => cfg.isCurrentDirectionRtl)
		const unsub = computedRtl.subscribe((v) => rtlEvents.push(v), true)

		const el = cfg.element() as unknown as MockElement
		expect(el.getAttribute("br:direction")).toBe("auto")
		expect(el.getAttribute("dir")).toBe("ltr")
		expect(cfg.currentDirection).toBe("ltr")
		expect(cfg.isCurrentDirectionRtl).toBe(false)
		expect(isRtlElement(el as unknown as Node)).toBe(false)

		// Switching locale to Arabic in auto mode flips dir to rtl automatically
		locale.set(arSA)
		expect(el.getAttribute("br:direction")).toBe("auto")
		expect(el.getAttribute("dir")).toBe("rtl")
		expect(cfg.currentDirection).toBe("rtl")
		expect(cfg.isCurrentDirectionRtl).toBe(true)
		expect(isRtlElement(el as unknown as Node)).toBe(true)

		// Explicit LTR overrides RTL locale
		direction.set(BrConfig.Direction.Ltr)
		expect(el.getAttribute("br:direction")).toBe("ltr")
		expect(el.getAttribute("dir")).toBe("ltr")
		expect(cfg.isCurrentDirectionRtl).toBe(false)

		// Explicit RTL overrides LTR locale
		locale.set(enUS)
		direction.set(BrConfig.Direction.Rtl)
		expect(el.getAttribute("br:direction")).toBe("rtl")
		expect(el.getAttribute("dir")).toBe("rtl")
		expect(cfg.isCurrentDirectionRtl).toBe(true)

		// Invalid direction falls back to auto (resolving enUS -> ltr)
		direction.set("vertical" as BrConfigDirection)
		expect(el.getAttribute("br:direction")).toBe("auto")
		expect(el.getAttribute("dir")).toBe("ltr")
		expect(rtlEvents).toEqual([false, true, false, true, false])

		unsub()
		cfg.remove()

		// BrConfig.Default propagates direction and nested BrConfig overrides parent dir
		const inner = new BrConfig({ direction: BrConfig.Direction.Ltr })
		const outerCfg = new BrConfig({}, [inner])
		const outer = new BrConfig.Default(
			{ direction: BrConfig.Direction.Rtl },
			{},
			[outerCfg]
		)
		outer.nodes()
		const outerEl = outerCfg.element() as unknown as MockElement
		const innerEl = inner.element() as unknown as MockElement
		expect(outerEl.getAttribute("dir")).toBe("rtl")
		expect(innerEl.getAttribute("dir")).toBe("ltr")
		expect(isRtlElement(outerEl as unknown as Node)).toBe(true)
		expect(isRtlElement(innerEl as unknown as Node)).toBe(false)
		outer.remove()
	})

	it("adapts component keyboard navigation for RTL inside BrConfig", () => {
		const findAll = (root: MockElement, pred: (el: MockElement) => boolean): MockElement[] => {
			const out: MockElement[] = []
			const walk = (node: MockNode) => {
				if (node instanceof MockElement) {
					if (pred(node)) {
						out.push(node)
					}

					for (const child of node.children) {
						walk(child)
					}
				}
			}
			walk(root)
			return out
		}

		const tabValue = new State("a")
		const tabs = new BrTabs({ value: tabValue }, [
			new BrTab({ value: "a" }, ["One"]),
			new BrTab({ value: "b" }, ["Two"]),
			new BrTab({ value: "c" }, ["Three"]),
		])
		const cfg = new BrConfig({ direction: BrConfig.Direction.Rtl }, [tabs])
		const root = cfg.element() as unknown as MockElement
		document.body.append(root as unknown as Node)

		const tabsEl = tabs.element() as unknown as MockElement
		const list = findAll(tabsEl, (n) => n.getAttribute("role") === "tablist")[0]!
		const tabButtons = findAll(list, (n) => n.getAttribute("role") === "tab")
		;(tabButtons[0] as unknown as HTMLElement).focus()
		list.dispatchEvent({
			type: "keydown",
			key: "ArrowLeft",
			target: tabButtons[0],
			preventDefault: () => {},
			stopPropagation: () => {},
		})
		expect(tabValue.value).toBe("b")

		list.dispatchEvent({
			type: "keydown",
			key: "ArrowRight",
			target: tabButtons[1],
			preventDefault: () => {},
			stopPropagation: () => {},
		})
		expect(tabValue.value).toBe("a")
		cfg.remove()

		// BrDatePickerView swaps ArrowLeft/ArrowRight in RTL
		const selected = new State<Date | undefined>(new Date(2026, 4, 10))
		const dp = new BrDatePickerView({ value: selected })
		const dpCfg = new BrConfig({ locale: arSA }, [dp])
		const dpRoot = dpCfg.element() as unknown as MockElement
		document.body.append(dpRoot as unknown as Node)

		const dpEl = dp.element() as unknown as MockElement
		const grid = findAll(dpEl, (n) => n.getAttribute("role") === "grid")[0]!
		grid.dispatchEvent({
			type: "keydown",
			key: "ArrowLeft",
			preventDefault: () => {},
			stopPropagation: () => {},
		})
		const focusedAfterLeft = findAll(grid, (n) => n.getAttribute("tabindex") === "0")[0]!
		expect(focusedAfterLeft.getAttribute("data-date")).toBe("2026-05-11")
		dpCfg.remove()
	})

	it("resolveConfigContainer prioritizes nearest top-layer, then .br:config, then document.body", () => {
		// 1. No top-layer and no .br:config -> document.body
		const looseBtn = document.createElement("button") as unknown as MockElement
		document.body.append(looseBtn as unknown as Node)
		expect(resolveConfigContainer(undefined, looseBtn as unknown as Node)).toBe(document.body)

		// 2. Inside .br:config with no top-layer -> .br:config
		const cfg = new BrConfig({}, [])
		const cfgEl = cfg.element() as unknown as MockElement
		document.body.append(cfgEl as unknown as Node)

		const inConfigBtn = document.createElement("button") as unknown as MockElement
		cfgEl.append(inConfigBtn)
		expect(resolveConfigContainer(undefined, inConfigBtn as unknown as Node)).toBe(cfgEl)

		// 3. Non-modal <dialog open> is NOT top-layer -> falls back to .br:config
		const nonModalDialog = document.createElement("dialog") as unknown as MockElement
		nonModalDialog.open = true
		const nonModalBtn = document.createElement("button") as unknown as MockElement
		nonModalDialog.append(nonModalBtn)
		cfgEl.append(nonModalDialog)
		expect(findTopLayerContainer(nonModalBtn as unknown as Node)).toBeUndefined()
		expect(resolveConfigContainer(undefined, nonModalBtn as unknown as Node)).toBe(cfgEl)

		// 4. Open modal <dialog> inside .br:config -> nearest modal dialog
		const modalDialog = document.createElement("dialog") as unknown as MockElement
		const modalBtn = document.createElement("button") as unknown as MockElement
		modalDialog.append(modalBtn)
		cfgEl.append(modalDialog)
		modalDialog.showModal()
		expect(resolveConfigContainer(undefined, modalBtn as unknown as Node)).toBe(modalDialog)

		// 5. Open popover inside modal <dialog> -> nearest top-layer (the popover)
		const innerPopover = document.createElement("div") as unknown as MockElement
		innerPopover.setAttribute("popover", "manual")
		const innerPopoverBtn = document.createElement("button") as unknown as MockElement
		innerPopover.append(innerPopoverBtn)
		modalDialog.append(innerPopover)
		innerPopover.showPopover()
		expect(resolveConfigContainer(undefined, innerPopoverBtn as unknown as Node)).toBe(innerPopover)

		// Closing popover falls back to modal dialog; closing dialog falls back to .br:config
		innerPopover.hidePopover()
		expect(resolveConfigContainer(undefined, innerPopoverBtn as unknown as Node)).toBe(modalDialog)

		modalDialog.close()
		expect(resolveConfigContainer(undefined, modalBtn as unknown as Node)).toBe(cfgEl)

		// 6. Fullscreen element outside .br:config -> fullscreen element
		const fsEl = document.createElement("div") as unknown as MockElement
		const fsBtn = document.createElement("button") as unknown as MockElement
		fsEl.append(fsBtn)
		document.body.append(fsEl as unknown as Node)
		;(document as unknown as { fullscreenElement?: unknown }).fullscreenElement = fsEl
		try {
			expect(resolveConfigContainer(undefined, fsBtn as unknown as Node)).toBe(fsEl)
		}
		finally {
			;(document as unknown as { fullscreenElement?: unknown }).fullscreenElement = null
		}

		// 7. Explicit container always wins
		const customHost = document.createElement("div") as unknown as MockElement
		modalDialog.showModal()
		expect(
			resolveConfigContainer(customHost as unknown as ParentNode, modalBtn as unknown as Node)
		).toBe(customHost)

		modalDialog.close()
		cfg.remove()
	})

	it("exposes currentTheme, currentAnimation, currentDensity, currentBackground, currentAccent, and snapshot getters", () => {
		const theme = new State<BrConfigTheme>(BrConfig.Theme.Dark)
		const animation = new State<BrConfigAnimation>(BrConfig.Animation.Off)
		const density = new State<BrConfigDensity>(BrConfig.Density.Comfortable)
		const direction = new State<BrConfigDirection>(BrConfig.Direction.Rtl)
		const background = new State(false)
		const accent = new State<string | undefined>("#2563eb")
		const locale = new State(arSA)

		const cfg = new BrConfig({
			theme,
			animation,
			density,
			direction,
			background,
			accent,
			locale,
		})
		cfg.element()

		expect(cfg.currentTheme).toBe("dark")
		expect(cfg.currentAnimation).toBe("off")
		expect(cfg.currentDensity).toBe("comfortable")
		expect(cfg.currentDirection).toBe("rtl")
		expect(cfg.currentBackground).toBe(false)
		expect(cfg.currentAccent).toEqual({ r: 37, g: 99, b: 235, a: 1 })
		expect(cfg.currentLocale.code).toBe(arSA.code)
		expect(cfg.snapshot).toEqual({
			theme: "dark",
			animation: "off",
			density: "comfortable",
			direction: "rtl",
			background: false,
			accent: { r: 37, g: 99, b: 235, a: 1 },
			locale: cfg.currentLocale,
		})

		accent.set(undefined)
		expect(cfg.currentAccent).toBeUndefined()
		cfg.remove()
	})

	it("fires declarative and imperative BrConfig change listeners on reactive and media updates", () => {
		type MediaListener = (ev: { matches: boolean }) => void
		const listenersByQuery = new Map<string, Set<MediaListener>>()
		const matchesByQuery = new Map<string, boolean>([
			["(prefers-color-scheme: dark)", false],
			["(prefers-reduced-motion: reduce)", false],
			["(pointer: coarse)", false],
		])
		const setQueryMatch = (query: string, matches: boolean) => {
			matchesByQuery.set(query, matches)
			listenersByQuery.get(query)?.forEach((fn) => fn({ matches }))
		}

		const win = window as unknown as { matchMedia?: unknown }
		const prevMatchMedia = win.matchMedia
		win.matchMedia = (query: string) => ({
			media: query,
			get matches() {
				return matchesByQuery.get(query) ?? false
			},
			addEventListener: (_type: string, listener: MediaListener) => {
				let set = listenersByQuery.get(query)
				if (!set) {
					set = new Set()
					listenersByQuery.set(query, set)
				}

				set.add(listener)
			},
			removeEventListener: (_type: string, listener: MediaListener) => {
				listenersByQuery.get(query)?.delete(listener)
			},
		})

		try {
			const theme = new State<BrConfigTheme>(BrConfig.Theme.System)
			const animation = new State<BrConfigAnimation>(BrConfig.Animation.System)
			const density = new State<BrConfigDensity>(BrConfig.Density.Auto)
			const direction = new State<BrConfigDirection>(BrConfig.Direction.Auto)
			const background = new State(true)
			const accent = new State<string | undefined>("#2563eb")
			const locale = new State(enUS)

			const themeEvents: BrConfigResolvedTheme[] = []
			const animEvents: BrConfigResolvedAnimation[] = []
			const densityEvents: BrConfigResolvedDensity[] = []
			const dirEvents: ("ltr" | "rtl")[] = []
			const bgEvents: boolean[] = []
			const accentEvents: (RgbColor | undefined)[] = []
			const localeEvents: string[] = []
			const snapshotEvents: BrConfigSnapshot[] = []

			const cfg = new BrConfig({
				theme,
				animation,
				density,
				direction,
				background,
				accent,
				locale,
				onThemeChange: (v) => themeEvents.push(v),
				onAnimationChange: (v) => animEvents.push(v),
				onDensityChange: (v) => densityEvents.push(v),
				onDirectionChange: (v) => dirEvents.push(v),
				onBackgroundChange: (v) => bgEvents.push(v),
				onAccentChange: (v) => accentEvents.push(v),
				onLocaleChange: (v) => localeEvents.push(v.code),
				onChange: (s) => snapshotEvents.push(s),
			})
			cfg.element()

			// Declarative listeners do not fire on initial mount
			expect(themeEvents).toEqual([])
			expect(animEvents).toEqual([])
			expect(densityEvents).toEqual([])
			expect(dirEvents).toEqual([])
			expect(bgEvents).toEqual([])
			expect(accentEvents).toEqual([])
			expect(localeEvents).toEqual([])
			expect(snapshotEvents).toEqual([])

			// OS media query changes trigger resolved listeners in system/auto modes
			setQueryMatch("(prefers-color-scheme: dark)", true)
			setQueryMatch("(prefers-reduced-motion: reduce)", true)
			setQueryMatch("(pointer: coarse)", true)
			expect(themeEvents).toEqual(["dark"])
			expect(animEvents).toEqual(["off"])
			expect(densityEvents).toEqual(["comfortable"])
			expect(snapshotEvents.length).toBe(3)

			// Equivalent resolved value does not re-fire (already dark/off/comfortable)
			theme.set(BrConfig.Theme.Dark)
			animation.set(BrConfig.Animation.Off)
			density.set(BrConfig.Density.Comfortable)
			expect(themeEvents).toEqual(["dark"])
			expect(animEvents).toEqual(["off"])
			expect(densityEvents).toEqual(["comfortable"])
			expect(snapshotEvents.length).toBe(3)

			// Equivalent RGB color string does not re-fire onAccentChange
			accent.set("rgb(37, 99, 235)")
			expect(accentEvents).toEqual([])

			// Distinct color, background, and RTL locale updates fire their listeners
			accent.set("#10b981")
			background.set(false)
			locale.set(arSA)
			expect(accentEvents).toEqual([{ r: 16, g: 185, b: 129, a: 1 }])
			expect(bgEvents).toEqual([false])
			expect(localeEvents).toEqual([arSA.code])
			expect(dirEvents).toEqual(["rtl"])

			// Imperative listeners support immediate=true, batching, and unsubscribe
			const imperativeThemes: BrConfigResolvedTheme[] = []
			const imperativeSnapshots: BrConfigSnapshot[] = []
			const unsubTheme = cfg.onThemeChange((v) => imperativeThemes.push(v), true)
			const unsubSnapshot = cfg.onChange((s) => imperativeSnapshots.push(s))
			expect(imperativeThemes).toEqual(["dark"])

			State.batch(() => {
				theme.set(BrConfig.Theme.Light)
				density.set(BrConfig.Density.Compact)
			})
			expect(imperativeThemes).toEqual(["dark", "light"])
			expect(imperativeSnapshots.length).toBe(1)
			expect(imperativeSnapshots[0]!.theme).toBe("light")
			expect(imperativeSnapshots[0]!.density).toBe("compact")

			unsubTheme()
			unsubSnapshot()
			theme.set(BrConfig.Theme.Dark)
			expect(imperativeThemes).toEqual(["dark", "light"])
			expect(imperativeSnapshots.length).toBe(1)

			// Removing BrConfig cleans up declarative listeners without spurious teardown callbacks
			const countBeforeRemove = themeEvents.length
			cfg.remove()
			theme.set(BrConfig.Theme.Light)
			expect(themeEvents.length).toBe(countBeforeRemove)
		}
		finally {
			if (prevMatchMedia === undefined) {
				delete win.matchMedia
			}
			else {
				win.matchMedia = prevMatchMedia
			}
		}
	})

	it("resolves enclosing BrConfig via BrConfig.current() across render stack, withoutDefaults, nested scopes, and DOM hints", () => {
		expect(BrConfig.current()).toBeUndefined()

		const outerTheme = new State<BrConfigTheme>(BrConfig.Theme.Light)
		const innerTheme = new State<BrConfigTheme>(BrConfig.Theme.Dark)
		let outerOnCreateCfg: BrConfig | undefined
		let outerRefCfg: BrConfig | undefined
		let outerEffectCfg: BrConfig | undefined
		let withoutDefaultsCfg: BrConfig | undefined
		let innerOnCreateCfg: BrConfig | undefined
		const observedInnerThemes: BrConfigResolvedTheme[] = []
		let childUnsub: (() => void) | undefined

		const outerChild = new BrElement("span", {
			onCreate: () => {
				outerOnCreateCfg = BrConfig.current()
				withoutDefaultsCfg = withoutDefaults(() => BrConfig.current())
			},
			ref: (el) => {
				if (el) {
					outerRefCfg = BrConfig.current()
				}
			},
			effect: () => {
				outerEffectCfg = BrConfig.current()
			},
		}, ["Outer"])

		const innerChild = new BrElement("button", {
			onCreate: () => {
				innerOnCreateCfg = BrConfig.current()
				childUnsub = innerOnCreateCfg?.onThemeChange((t) => observedInnerThemes.push(t), true)
			},
			onRemove: () => {
				childUnsub?.()
			},
		}, ["Inner"])

		const innerCfg = new BrConfig({ theme: innerTheme }, [innerChild])
		const outerCfg = new BrConfig({ theme: outerTheme }, [outerChild, innerCfg])
		const rootEl = outerCfg.element() as unknown as MockElement
		document.body.append(rootEl as unknown as Node)

		// Render-stack resolution works in onCreate, ref, effect, and through withoutDefaults()
		expect(outerOnCreateCfg).toBe(outerCfg)
		expect(outerRefCfg).toBe(outerCfg)
		expect(outerEffectCfg).toBe(outerCfg)
		expect(withoutDefaultsCfg).toBe(outerCfg)
		expect(innerOnCreateCfg).toBe(innerCfg)

		// Descendant listener tracks nearest BrConfig reactively
		expect(observedInnerThemes).toEqual(["dark"])
		innerTheme.set(BrConfig.Theme.Light)
		expect(observedInnerThemes).toEqual(["dark", "light"])

		// DOM hint resolution works outside render/lifecycle (e.g., event handlers)
		expect(BrConfig.current(outerChild.element())).toBe(outerCfg)
		expect(BrConfig.current(innerChild.element())).toBe(innerCfg)

		// Sole connected root fallback works when called with no hint
		expect(BrConfig.current()).toBe(outerCfg)

		outerCfg.remove()
		expect(BrConfig.current()).toBeUndefined()
		expect(BrConfig.current(innerChild.element())).toBeUndefined()
	})

	it("mounts imperative overlays on BrConfig's built-in overlay host inheriting defaults and locale", () => {
		let dialogFromMenu: BrDialog | undefined
		const menuBtn = new BrButton({}, ["Actions"])
		const triggerMenu = new BrMenu({ anchor: menuBtn }, [
			new BrMenuItem({
				onSelect: () => {
					dialogFromMenu = new BrDialog({
						header: ["Confirm"],
					}, ["Proceed?"])
					void dialogFromMenu.open()
				},
			}, ["Open Dialog"]),
		])

		const cfg = new BrConfig({
			theme: BrConfig.Theme.Dark,
			locale: arSA,
		}, [
			new BrDialog.Default({ role: BrDialog.Role.AlertDialog }, {}, [
				new BrButton({}, ["Open Menu"]),
				menuBtn,
				triggerMenu,
			]),
		])

		document.body.append(cfg.element() as unknown as Node)

		// Imperative BrPopover without consumer-managed host
		const impPopover = new BrPopover({}, ["Pop content"])
		void impPopover.open({ anchor: menuBtn })
		expect(impPopover.isOpen).toBe(true)
		expect(cfg.overlayHost?.contains(impPopover.popoverElement as unknown as Node)).toBe(true)
		impPopover.close()

		// Imperative BrSnackBar without consumer-managed host
		const impSnack = new BrSnackBar({ duration: 0 }, ["Saved"])
		void impSnack.open()
		expect(impSnack.isOpen).toBe(true)
		impSnack.close("dismiss")

		// Opening BrDialog directly inside BrMenuItem.onSelect without queueMicrotask
		void triggerMenu.open({ anchor: menuBtn })
		expect(triggerMenu.isOpen).toBe(true)
		const menuEl = triggerMenu.popoverElement as unknown as MockElement
		const menuItemEl = menuEl.children[0] as MockElement
		menuItemEl.dispatchEvent({ type: "click" })

		expect(triggerMenu.isOpen).toBe(false)
		expect(dialogFromMenu).toBeDefined()
		expect(dialogFromMenu!.isOpen).toBe(true)
		const dialogEl = dialogFromMenu!.dialogElement as unknown as MockElement
		expect(dialogEl.getAttribute("role")).toBe("alertdialog")
		expect(cfg.overlayHost?.contains(dialogEl as unknown as Node)).toBe(true)

		dialogFromMenu!.close("ok")
		expect(dialogFromMenu!.isOpen).toBe(false)
		cfg.remove()
	})

	it("mounts unconnected overlays into the highest open modal before BrConfig overlay host", () => {
		const cfg = new BrConfig({ theme: BrConfig.Theme.Dark }, [
			new BrButton({}, ["App"]),
		])
		document.body.append(cfg.element() as unknown as Node)

		// Open first modal dialog (A)
		const modalA = new BrDialog({ header: ["A"] }, ["Body A"])
		void modalA.open()
		expect(modalA.isOpen).toBe(true)
		const modalAEl = modalA.dialogElement as unknown as MockElement
		expect(cfg.overlayHost?.contains(modalAEl as unknown as Node)).toBe(true)

		// Unconnected popover while A is open -> mounts inside modal A
		const popInA = new BrPopover({}, ["Popover in A"])
		void popInA.open()
		expect(popInA.isOpen).toBe(true)
		expect(modalAEl.contains(popInA.popoverElement as unknown as Node)).toBe(true)
		popInA.close()

		// Open second modal dialog (B) while A is still open -> mounts inside modal A
		const modalB = new BrDialog({ header: ["B"] }, ["Body B"])
		void modalB.open()
		expect(modalB.isOpen).toBe(true)
		const modalBEl = modalB.dialogElement as unknown as MockElement
		expect(modalAEl.contains(modalBEl as unknown as Node)).toBe(true)

		// Unconnected popover while A and B are open -> mounts inside highest modal B
		const popInB = new BrPopover({}, ["Popover in B"])
		void popInB.open()
		expect(popInB.isOpen).toBe(true)
		expect(modalBEl.contains(popInB.popoverElement as unknown as Node)).toBe(true)
		popInB.close()

		// Close B -> next unconnected popover mounts back in A
		modalB.close()
		expect(modalB.isOpen).toBe(false)

		const popBackInA = new BrPopover({}, ["Popover back in A"])
		void popBackInA.open()
		expect(modalAEl.contains(popBackInA.popoverElement as unknown as Node)).toBe(true)
		popBackInA.close()

		// Close A -> next unconnected popover mounts back in BrConfig overlay host
		modalA.close()
		expect(modalA.isOpen).toBe(false)

		const popInConfig = new BrPopover({}, ["Popover in config"])
		void popInConfig.open()
		expect(cfg.overlayHost?.contains(popInConfig.popoverElement as unknown as Node)).toBe(true)
		popInConfig.close()

		cfg.remove()
	})
})
