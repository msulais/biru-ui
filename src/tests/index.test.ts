import { describe, expect, it } from "vitest"
import type {
	AccentPalette,
	BrButtonSize,
	BrButtonType,
	BrButtonVariant,
	BrConfigAnimation,
	BrConfigColor,
	BrConfigDefaultOptions,
	BrConfigDensity,
	BrConfigOptions,
	BrConfigTheme,
	BrDialogRole,
	BrDrawerRole,
	BrHeadingLevel,
	BrLinkButtonSize,
	BrLinkButtonTarget,
	BrLinkButtonVariant,
	BrLinkTarget,
	BrPopoverMode,
	BrPopoverRole,
	BrSkeletonAnimation,
	BrSkeletonVariant,
	BrTabsActivation,
	BrTabsOrientation,
	BrTabsSize,
	BrTabsVariant,
	BrToolBarOrientation,
	ColorFormat as ColorFormatType,
	DateParts,
	DateRange,
	HslColor,
	InputSize as InputSizeType,
	InputVariant as InputVariantType,
	NavigationGuard,
	RouterHistory,
	RouterLocation,
	TimeHourCycle as TimeHourCycleType,
	TimeParts,
} from "../index"
import type { MockElement, MockTextNode } from "./_mock-dom"
import "./_mock-dom"
import {
	BrBreadcrumb,
	BrBreadcrumbItem,
	BrButton,
	BrCard,
	BrCheckBox,
	BrCircularProgressIndicator,
	BrColorPicker,
	BrColorPickerView,
	BrComboBox,
	BrComboBoxGroup,
	BrComboBoxItem,
	BrComponent,
	BrConfig,
	BrContext,
	BrDateInput,
	BrDatePicker,
	BrDatePickerView,
	BrDefault,
	BrDialog,
	BrDrawer,
	BrElement,
	BrExpander,
	BrFilePickerArea,
	BrFilterChip,
	BrFor,
	BrFragment,
	BrHeading,
	BrIcon,
	BrIf,
	BrImage,
	BrInput,
	BrInputChip,
	BrLinearProgressIndicator,
	BrLink,
	BrLinkButton,
	BrList,
	BrListDivider,
	BrListItem,
	BrMenu,
	BrMenuItem,
	BrMenuItemCheckBox,
	BrMenuItemDivider,
	BrMenuItemHeader,
	BrMenuItemRadio,
	BrMultiLineInput,
	BrNavigationRail,
	BrNavigationRailItem,
	BrPagination,
	BrPopover,
	BrRadioButton,
	BrScrollArea,
	BrSkeleton,
	BrSlider,
	BrSnackBar,
	BrSubMenu,
	BrSwitch,
	BrTab,
	BrTabPanel,
	BrTabs,
	BrTimeInput,
	BrTimePicker,
	BrToggleButton,
	BrToolBar,
	BrTooltip,
	BrVideo,
	BrView,
	BrViews,
	ColorFormat,
	Icons,
	InputSize,
	InputVariant,
	Router,
	State,
	TimeHourCycle,
	bindRouterLink,
	colorContrastPercentage,
	colorContrastRatio,
	colorLuminance,
	compareDate,
	createContext,
	createDate,
	createDefaultScope,
	createMediaQuery,
	createMemoryHistory,
	dateToParts,
	generateAccentPalette,
	generateColorAccent,
	injectStyle,
	isSameDate,
	isValidDate,
	isValidEnumValue,
	normalizeDate,
	parseColor,
	parseIsoDate,
	parseIsoTime,
	todayDate,
} from "../index"

describe("src/index barrel entrypoint", () => {
	it("re-exports reactivity, utilities, tokens, icons, components, and router APIs", () => {
		expect(State).toBeTypeOf("function")
		expect(injectStyle).toBeTypeOf("function")
		expect(isValidEnumValue).toBeTypeOf("function")

		expect(BrConfig.Tokens.Colors.Accent).toBe("var(--br-config-color-accent)")
		expect(BrConfig.Tokens.Colors.SurfaceLayer).toBe("var(--br-config-color-surface-layer)")
		expect(BrExpander).toBeTypeOf("function")
		expect(BrFilePickerArea).toBeTypeOf("function")
		expect(BrList).toBeTypeOf("function")
		expect(BrListItem).toBeTypeOf("function")
		expect(BrListDivider).toBeTypeOf("function")
		expect(BrConfig.Tokens.Colors.Border).toBe("var(--br-config-color-border)")
		expect(BrConfig.Tokens.Colors.BorderSurface).toBe("var(--br-config-color-border-surface)")
		expect(BrConfig.Tokens.Colors.BorderElevated).toBe("var(--br-config-color-border-elevated)")
		expect(BrConfig.Tokens.Durations.Transition).toBe("var(--br-config-duration-transition)")
		expect(BrConfig.Tokens.FontFamilies.SansSerif).toBe("var(--br-config-font-family-sans-serif)")
		expect(BrConfig.Tokens.FontSizes.XS).toBe("var(--br-config-font-size-xs)")
		expect(BrConfig.Tokens.FontSizes.Caption).toBe("var(--br-config-font-size-caption)")
		expect(BrConfig.Tokens.FontSizes.Control).toBe("var(--br-config-font-size-control)")
		expect(BrConfig.Tokens.Shadows.Shadow1).toBe("var(--br-config-shadow-1)")
		expect(BrConfig.Tokens.Transitions.Spring).toBe("var(--br-config-transition-spring)")

		expect(Icons.Add).toBeTypeOf("string")
		expect(Icons.DateRange).toBeTypeOf("string")

		expect(BrComponent).toBeTypeOf("function")
		expect(BrElement).toBeTypeOf("function")
		expect(BrDefault).toBeTypeOf("function")
		expect(createDefaultScope).toBeTypeOf("function")
		expect(BrContext).toBeTypeOf("function")
		expect(createContext).toBeTypeOf("function")
		expect(BrFragment).toBeTypeOf("function")
		expect(BrIf).toBeTypeOf("function")
		expect(BrFor).toBeTypeOf("function")

		const components = [
			BrBreadcrumb,
			BrBreadcrumbItem,
			BrButton,
			BrCard,
			BrCheckBox,
			BrFilterChip,
			BrInputChip,
			BrCircularProgressIndicator,
			BrColorPicker,
			BrColorPickerView,
			BrComboBox,
			BrComboBoxGroup,
			BrComboBoxItem,
			BrConfig,
			BrDateInput,
			BrDatePicker,
			BrDatePickerView,
			BrDialog,
			BrDrawer,
			BrHeading,
			BrIcon,
			BrImage,
			BrInput,
			BrLinearProgressIndicator,
			BrLink,
			BrLinkButton,
			BrMenu,
			BrMenuItem,
			BrMenuItemCheckBox,
			BrMenuItemDivider,
			BrMenuItemHeader,
			BrMenuItemRadio,
			BrMultiLineInput,
			BrNavigationRail,
			BrNavigationRailItem,
			BrPagination,
			BrPopover,
			BrRadioButton,
			BrScrollArea,
			BrSkeleton,
			BrSlider,
			BrSnackBar,
			BrSubMenu,
			BrSwitch,
			BrTab,
			BrTabPanel,
			BrTabs,
			BrTimeInput,
			BrTimePicker,
			BrToggleButton,
			BrToolBar,
			BrTooltip,
			BrVideo,
		]
		for (const Component of components) {
			expect(Component).toBeTypeOf("function")
		}

		const btnVariant: BrButtonVariant = BrButton.Variant.Filled
		const btnSize: BrButtonSize = BrButton.Size.Medium
		const btnType: BrButtonType = BrButton.Type.Submit
		const dialogRole: BrDialogRole = BrDialog.Role.AlertDialog
		const drawerRole: BrDrawerRole = BrDrawer.Role.Dialog
		const headingLevel: BrHeadingLevel = BrHeading.Level.H2
		const linkTarget: BrLinkTarget = BrLink.Target.Blank
		const linkBtnVariant: BrLinkButtonVariant = BrLinkButton.Variant.Outlined
		const linkBtnSize: BrLinkButtonSize = BrLinkButton.Size.Small
		const linkBtnTarget: BrLinkButtonTarget = BrLinkButton.Target.Self
		const popoverMode: BrPopoverMode = BrPopover.Mode.Auto
		const popoverRole: BrPopoverRole = BrPopover.Role.Menu
		const skeletonVariant: BrSkeletonVariant = BrSkeleton.Variant.Rounded
		const skeletonAnimation: BrSkeletonAnimation = BrSkeleton.Animation.Shimmer
		const fmt: ColorFormatType = ColorFormat.Hex
		const cfgTheme: BrConfigTheme = BrConfig.Theme.Dark
		const cfgAnim: BrConfigAnimation = BrConfig.Animation.Off
		const cfgDensity: BrConfigDensity = BrConfig.Density.Comfortable
		const cfgOpts: BrConfigOptions = { theme: cfgTheme, animation: cfgAnim, density: cfgDensity }
		const cfgDef: BrConfigDefaultOptions = { background: false }
		const hsl: HslColor = { h: 210, s: 100, l: 50, a: 1 }
		const variant: InputVariantType = InputVariant.Outlined
		const size: InputSizeType = InputSize.Medium
		const cycle: TimeHourCycleType = TimeHourCycle.H24
		const orientation: BrToolBarOrientation = BrToolBar.Orientation.Horizontal
		const tabsOrientation: BrTabsOrientation = BrTabs.Orientation.Horizontal
		const tabsSize: BrTabsSize = BrTabs.Size.Medium
		const tabsVariant: BrTabsVariant = BrTabs.Variant.Transparent
		const tabsActivation: BrTabsActivation = BrTabs.Activation.Automatic
		const parts: DateParts = { year: 2026, month: 12, day: 3 }
		const range: DateRange = [new Date(2026, 11, 1), new Date(2026, 11, 3)]
		const time: TimeParts = { hours: 12, minutes: 30, seconds: 0 }
		const history: RouterHistory = createMemoryHistory()
		const loc: RouterLocation = history.read()
		const guard: NavigationGuard = () => true

		expect(btnVariant).toBe("filled")
		expect(btnSize).toBe("medium")
		expect(btnType).toBe("submit")
		expect(dialogRole).toBe("alertdialog")
		expect(drawerRole).toBe("dialog")
		expect(headingLevel).toBe(2)
		expect(linkTarget).toBe("_blank")
		expect(linkBtnVariant).toBe("outlined")
		expect(linkBtnSize).toBe("small")
		expect(linkBtnTarget).toBe("_self")
		expect(popoverMode).toBe("auto")
		expect(popoverRole).toBe("menu")
		expect(skeletonVariant).toBe("rounded")
		expect(skeletonAnimation).toBe("shimmer")
		expect(fmt).toBe("hex")
		expect(cfgTheme).toBe("dark")
		expect(cfgAnim).toBe("off")
		expect(cfgDensity).toBe("comfortable")
		expect(cfgOpts.theme).toBe("dark")
		expect(cfgDef.background).toBe(false)
		expect(hsl.h).toBe(210)
		expect(variant).toBe("outlined")
		expect(size).toBe("medium")
		expect(cycle).toBe(24)
		expect(orientation).toBe("horizontal")
		expect(tabsOrientation).toBe("horizontal")
		expect(tabsSize).toBe("medium")
		expect(tabsVariant).toBe("transparent")
		expect(tabsActivation).toBe("automatic")
		expect(parts.year).toBe(2026)
		expect(range[0]).toEqual(new Date(2026, 11, 1))
		expect(time.minutes).toBe(30)
		expect(loc.pathname).toBe("/")
		expect(guard(loc, loc)).toBe(true)

		expect(parseColor).toBeTypeOf("function")
		expect(colorLuminance).toBeTypeOf("function")
		expect(colorContrastRatio).toBeTypeOf("function")
		expect(colorContrastPercentage).toBeTypeOf("function")
		expect(generateColorAccent).toBeTypeOf("function")
		expect(generateAccentPalette).toBeTypeOf("function")
		expect(parseIsoDate).toBeTypeOf("function")
		expect(parseIsoTime).toBeTypeOf("function")
		expect(createDate).toBeTypeOf("function")
		expect(dateToParts).toBeTypeOf("function")
		expect(normalizeDate).toBeTypeOf("function")
		expect(compareDate).toBeTypeOf("function")
		expect(isSameDate).toBeTypeOf("function")
		expect(isValidDate).toBeTypeOf("function")
		expect(todayDate).toBeTypeOf("function")

		const palette: AccentPalette = generateAccentPalette({ r: 16, g: 185, b: 129, a: 1 })
		const cfgColor: BrConfigColor = "#10b981"
		expect(palette.onLight).toEqual({ r: 255, g: 255, b: 255, a: 1 })
		expect(cfgColor).toBe("#10b981")

		expect(Router).toBeTypeOf("function")
		expect(BrView).toBeTypeOf("function")
		expect(BrViews).toBeTypeOf("function")
		expect(createMemoryHistory).toBeTypeOf("function")
		expect(createMediaQuery).toBeTypeOf("function")
		expect(bindRouterLink).toBeTypeOf("function")
	})

	it("renders and updates a reactive State + BrButton imported from src/index", () => {
		const count = new State(0)
		const label = State.computed(() => `Count: ${count.value}`)

		const btn = new BrButton({
			variant: [BrButton.Variant.Filled],
			size: BrButton.Size.Medium,
			events: {
				click: () => {
					count.set(v => v + 1)
				},
			},
		}, [label])

		const el = btn.element() as unknown as MockElement
		expect(el.tagName).toBe("BUTTON")
		expect((el.children[0] as MockTextNode).nodeValue).toBe("Count: 0")

		el.dispatchEvent({ type: "click", bubbles: true })
		expect(count.value).toBe(1)
		expect((el.children[0] as MockTextNode).nodeValue).toBe("Count: 1")

		btn.remove()
	})
})
