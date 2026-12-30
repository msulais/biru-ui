import { beforeEach, describe, expect, it } from "vitest"
import type { ComponentChildValue } from "../components/_utils"
import type { OptionalStateData, StateData } from "../utils/state"
import type { MockComment } from "./_mock-dom"
import { MockElement } from "./_mock-dom"
import { AddCircle, StarShine } from "../enums/icons.enum"
import { Router } from "../router"
import { State } from "../utils/state"
import { BrBreadcrumb, BrBreadcrumbItem } from "../components/breadcrumb/breadcrumb"
import { BrButton } from "../components/button/button"
import { BrCard, type BrCardVariant } from "../components/card/card"
import { BrCheckBox } from "../components/checkbox/checkbox"
import {
	BrComboBox,
	BrComboBoxGroup,
	BrComboBoxItem,
} from "../components/combobox/combobox"
import { BrComponent } from "../components/component/component"
import { BrConfig } from "../components/config/config"
import { createContext } from "../components/context/context"
import { BrElement, type BrElementOptions } from "../components/element/element"
import { BrDefault, createDefaultScope } from "../components/default/default"
import { BrDialog } from "../components/dialog/dialog"
import { BrDrawer } from "../components/drawer/drawer"
import { BrFor } from "../components/for/for"
import { BrFragment } from "../components/fragment/fragment"
import { BrHeading } from "../components/heading/heading"
import { BrIcon } from "../components/icon/icon"
import { BrIf } from "../components/if/if"
import { BrInput } from "../components/input/input"
import { BrLink } from "../components/link/link"
import { BrLinkButton } from "../components/link-button/link-button"
import { BrMultiLineInput } from "../components/multi-line-input/multi-line-input"
import { BrPopover } from "../components/popover/popover"
import { BrRadioButton } from "../components/radio-button/radio-button"
import { BrSlider } from "../components/slider/slider"
import { BrSnackBar } from "../components/snackbar/snackbar"
import { BrSwitch } from "../components/switch/switch"
import {
	BrToggleButton,
	type BrToggleButtonSize,
	type BrToggleButtonVariant,
} from "../components/toggle-button/toggle-button"
import { BrTooltip } from "../components/tooltip/tooltip"
import { BrView } from "../components/view/view"
import { BrViews } from "../components/views/views"
import { renderChildren } from "../components/_utils"

describe("Scoped Defaults (<Component>.Default & BrDefault)", () => {
	beforeEach(() => {
		document.body.replaceChildren()
	})

	it("renders BrDefault between Comment markers without adding wrapper DOM elements", () => {
		const btn1 = new BrButton({}, ["One"])
		const btn2 = new BrButton({}, ["Two"])
		const scope = new BrButton.Default({ size: BrButton.Size.Small }, {}, [btn1, btn2])

		expect(scope instanceof BrDefault).toBe(true)
		expect(scope instanceof BrFragment).toBe(true)

		const host = document.createElement("div")
		renderChildren(host, [scope])
		const mockHost = host as unknown as MockElement

		expect(mockHost.children.length).toBe(4)
		expect((mockHost.children[0] as MockComment).data).toBe("br:button:default")
		expect((mockHost.children[3] as MockComment).data).toBe("/br:button:default")
		expect((mockHost.children[1] as MockElement).tagName).toBe("BUTTON")
		expect((mockHost.children[2] as MockElement).tagName).toBe("BUTTON")

		scope.remove()
	})

	it("applies BrButton.Default, preserves overrides, supports nesting, Reactive State, and standalone remount", () => {
		type ButtonSize = (typeof BrButton.Size)[keyof typeof BrButton.Size]
		type ButtonVariant = (typeof BrButton.Variant)[keyof typeof BrButton.Variant]

		const standalone = new BrButton({}, ["Standalone"])
		const inherited = new BrButton({}, ["Inherited"])
		const overrideState = new State<ButtonSize | undefined>(BrButton.Size.Large)
		const overridden = new BrButton({
			size: overrideState,
			type: BrButton.Type.Submit,
		}, ["Override"])
		const nestedBtn = new BrButton({}, ["Nested"])

		const defaultSize = new State<ButtonSize>(BrButton.Size.Small)
		const defaultDisabled = new State(false)
		const defaultVariant = new State<ButtonVariant[]>([BrButton.Variant.Tonal])

		const scope = new BrButton.Default({
			size: defaultSize,
			variant: defaultVariant,
			disabled: defaultDisabled,
			style: { width: "10rem", color: "blue" },
		}, {}, [
			inherited,
			overridden,
			new BrButton.Default({
				size: BrButton.Size.Medium,
				style: { color: "green" },
			}, {}, [nestedBtn]),
		])

		const standaloneEl = standalone.element() as unknown as MockElement
		expect(standaloneEl.getAttribute("br:size")).toBeNull()
		expect(standaloneEl.getAttribute("br:variant")).toBeNull()

		scope.nodes()
		const inheritedEl = inherited.element() as unknown as MockElement
		const overriddenEl = overridden.element() as unknown as MockElement
		const nestedEl = nestedBtn.element() as unknown as MockElement

		expect(inheritedEl.getAttribute("br:size")).toBe("small")
		expect(inheritedEl.getAttribute("br:variant")).toBe("tonal")
		expect(inheritedEl.disabled).toBe(false)
		expect(inheritedEl.style.getPropertyValue("width")).toBe("10rem")
		expect(inheritedEl.style.getPropertyValue("color")).toBe("blue")

		expect(overriddenEl.getAttribute("br:size")).toBe("large")
		expect(overriddenEl.getAttribute("br:variant")).toBe("tonal")
		expect(overriddenEl.type).toBe("submit")

		expect(nestedEl.getAttribute("br:size")).toBe("medium")
		expect(nestedEl.getAttribute("br:variant")).toBe("tonal")
		expect(nestedEl.style.getPropertyValue("width")).toBe("10rem")
		expect(nestedEl.style.getPropertyValue("color")).toBe("green")

		// Reactive State updates on Default propagate to descendants
		defaultDisabled.set(true)
		defaultVariant.set([BrButton.Variant.Filled, BrButton.Variant.Colored])
		expect(inheritedEl.disabled).toBe(true)
		expect(nestedEl.disabled).toBe(true)
		expect(inheritedEl.getAttribute("br:variant")).toBe("filled colored")

		// Clearing an explicit State override falls back to the enclosing Default
		overrideState.set(undefined)
		expect(overriddenEl.getAttribute("br:size")).toBe("small")
		defaultSize.set(BrButton.Size.Large)
		expect(inheritedEl.getAttribute("br:size")).toBe("large")
		expect(overriddenEl.getAttribute("br:size")).toBe("large")

		// Teardown and standalone remount outside Default resets to built-in defaults
		scope.remove()
		const remountedEl = inherited.element() as unknown as MockElement
		expect(remountedEl.getAttribute("br:size")).toBeNull()
		expect(remountedEl.getAttribute("br:variant")).toBeNull()
		expect(remountedEl.disabled).toBe(false)
		expect(remountedEl.style.getPropertyValue("width")).toBe("")
		inherited.remove()
		standalone.remove()
	})

	it("propagates defaults across dynamic BrIf, BrFor, BrView, BrViews, State slots, and effects", () => {
		const showBranch = new State(false)
		const items = new State<string[]>([])
		const slotState = new State<ComponentChildValue>("Placeholder")
		const triggerEffect = new State(false)
		const router = new Router({
			mode: Router.Mode.Memory,
			initialEntries: ["/start"],
		})

		let dynamicIfBtn: BrButton | undefined
		const dynamicForBtns: BrButton[] = []
		let dynamicRouteBtn: BrButton | undefined
		let dynamicEffectBtn: BrButton | undefined

		const effectHost = new BrComponent(() => document.createElement("div"), {
			effect: (div) => {
				if (triggerEffect.value) {
					dynamicEffectBtn = new BrButton({}, ["From Effect"])
					div.replaceChildren(dynamicEffectBtn.element())
				}
			},
		})

		const scope = new BrButton.Default({
			size: BrButton.Size.Small,
			variant: [BrButton.Variant.Outlined],
		}, {}, [
			slotState,
			effectHost,
			new BrIf(showBranch, {}, () => {
				dynamicIfBtn = new BrButton({}, ["From BrIf"])
				return [dynamicIfBtn]
			}),
			new BrFor(items, {}, (item) => {
				const btn = new BrButton({}, [item])
				dynamicForBtns.push(btn)
				return btn
			}),
			new BrViews({ router }, [
				new BrView("/start", {}, () => ["Start"]),
				new BrView("/actions", {}, () => {
					dynamicRouteBtn = new BrButton({}, ["From Route"])
					return [dynamicRouteBtn]
				}),
			]),
		])

		const container = document.createElement("div")
		renderChildren(container, [scope])

		// Trigger all dynamic branches after initial mount
		showBranch.set(true)
		expect((dynamicIfBtn!.element() as unknown as MockElement).getAttribute("br:size"))
			.toBe("small")
		expect((dynamicIfBtn!.element() as unknown as MockElement).getAttribute("br:variant"))
			.toBe("outlined")

		items.set(["Alpha", "Beta"])
		expect(dynamicForBtns.length).toBe(2)
		for (const btn of dynamicForBtns) {
			const el = btn.element() as unknown as MockElement
			expect(el.getAttribute("br:size")).toBe("small")
			expect(el.getAttribute("br:variant")).toBe("outlined")
		}

		const swappedBtn = new BrButton({}, ["Swapped Slot"])
		slotState.set(swappedBtn)
		expect((swappedBtn.element() as unknown as MockElement).getAttribute("br:size"))
			.toBe("small")

		router.navigate("/actions")
		expect((dynamicRouteBtn!.element() as unknown as MockElement).getAttribute("br:size"))
			.toBe("small")

		triggerEffect.set(true)
		expect((dynamicEffectBtn!.element() as unknown as MockElement).getAttribute("br:size"))
			.toBe("small")

		dynamicEffectBtn?.remove()
		scope.remove()
		router.destroy()
	})

	it("applies defaults to BrHeading, BrIcon, BrLink, and BrLinkButton", () => {
		const router = new Router({
			mode: Router.Mode.Memory,
			initialEntries: ["/docs"],
		})

		const hDefault = new BrHeading({}, ["Subheading"])
		const hExplicit = new BrHeading({ level: BrHeading.Level.H1 }, ["Main"])
		const icon = new BrIcon(StarShine)
		const link = new BrLink({ href: "/docs" }, ["Docs"])
		const linkBtn = new BrLinkButton({ href: "/next" }, ["Go"])

		const root = new BrHeading.Default({
			level: BrHeading.Level.H4,
			style: { "letter-spacing": "0.02rem" },
		}, {}, [
			hDefault,
			hExplicit,
			new BrIcon.Default({ style: { width: "1.5rem", height: "1.5rem" } }, {}, [icon]),
			new BrLink.Default({ router, target: BrLink.Target.Self }, {}, [link]),
			new BrLinkButton.Default({
				router,
				size: BrLinkButton.Size.Small,
				variant: [BrLinkButton.Variant.Filled],
			}, {}, [linkBtn]),
		])

		root.nodes()

		expect((hDefault.element() as unknown as MockElement).tagName).toBe("H4")
		expect((hDefault.element() as unknown as MockElement).style.getPropertyValue("letter-spacing"))
			.toBe("0.02rem")
		expect((hExplicit.element() as unknown as MockElement).tagName).toBe("H1")
		expect((icon.element() as unknown as MockElement).style.getPropertyValue("width"))
			.toBe("1.5rem")

		const linkEl = link.element() as unknown as MockElement
		expect(linkEl.getAttribute("aria-current")).toBe("page")
		expect(linkEl.getAttribute("target")).toBe("_self")

		const linkBtnEl = linkBtn.element() as unknown as MockElement
		expect(linkBtnEl.getAttribute("br:size")).toBe("small")
		expect(linkBtnEl.getAttribute("br:variant")).toBe("filled")
		linkBtnEl.dispatchEvent({ type: "click" })
		expect(router.pathname.value).toBe("/next")

		root.remove()
		router.destroy()
	})

	it("applies defaults to BrCheckBox, BrRadioButton, BrSwitch, BrSlider, BrInput, and BrMultiLineInput", () => {
		const cb = new BrCheckBox({}, ["Accept"])
		const rb = new BrRadioButton({ name: "plan", value: "a" }, ["Plan A"])
		const sw = new BrSwitch({}, ["Alerts"])
		const slider = new BrSlider()
		const input = new BrInput()
		const area = new BrMultiLineInput()

		const form = new BrCheckBox.Default({
			name: "terms",
			size: BrCheckBox.Size.Small,
			required: true,
			disabled: true,
		}, {}, [
			cb,
			new BrRadioButton.Default({
				size: BrRadioButton.Size.Small,
				disabled: true,
				required: true,
			}, {}, [rb]),
			new BrSwitch.Default({
				name: "notifications",
				size: BrSwitch.Size.Small,
				disabled: true,
			}, {}, [sw]),
			new BrSlider.Default({
				min: 10,
				max: 30,
				step: 5,
				orientation: BrSlider.Orientation.Vertical,
				ticks: true,
				tickPlacement: BrSlider.TickPlacement.Top,
				tooltip: true,
				disabled: true,
			}, {}, [slider]),
			new BrInput.Default({
				type: BrInput.Type.Email,
				size: BrInput.Size.Small,
				variant: BrInput.Variant.Tonal,
				placeholder: "user@example.com",
				readOnly: true,
			}, {}, [input]),
			new BrMultiLineInput.Default({
				size: BrMultiLineInput.Size.Large,
				variant: BrMultiLineInput.Variant.Tonal,
				lines: 5,
				align: BrMultiLineInput.Align.Center,
				autoResize: true,
			}, {}, [area]),
		])

		form.nodes()

		expect(cb.name).toBe("terms")
		expect((cb.element() as unknown as MockElement).getAttribute("br:size")).toBe("small")
		expect(cb.input?.disabled).toBe(true)
		expect(cb.input?.required).toBe(true)

		expect((rb.element() as unknown as MockElement).getAttribute("br:size")).toBe("small")
		expect(rb.input?.disabled).toBe(true)
		expect(rb.input?.required).toBe(true)

		expect(sw.name).toBe("notifications")
		expect((sw.element() as unknown as MockElement).getAttribute("br:size")).toBe("small")
		expect(sw.input?.disabled).toBe(true)

		expect(slider.min).toBe(10)
		expect(slider.max).toBe(30)
		expect(slider.step).toBe(5)
		expect(slider.orientation).toBe(BrSlider.Orientation.Vertical)
		expect(slider.value).toBe(20)
		expect(slider.input?.disabled).toBe(true)
		expect(slider.input?.getAttribute("aria-orientation")).toBe("vertical")
		const sliderEl = slider.element() as unknown as MockElement
		const ticksEl = sliderEl.children.find(
			c => c instanceof MockElement && c.getAttribute("br:ticks") !== null
		) as MockElement | undefined
		expect(ticksEl?.getAttribute("br:ticks")).toBe("top")
		const tooltipEl = sliderEl.children.find(
			c => c instanceof MockElement && c.getAttribute("br:tooltip") !== null
		) as MockElement | undefined
		expect(tooltipEl?.textContent).toBe("20")

		const inputEl = input.element() as unknown as MockElement
		expect(input.type).toBe("email")
		expect(inputEl.getAttribute("br:size")).toBe("small")
		expect(inputEl.getAttribute("br:variant")).toBe("tonal")
		expect(input.input?.getAttribute("placeholder")).toBe("user@example.com")
		expect(input.input?.readOnly).toBe(true)

		const areaEl = area.element() as unknown as MockElement
		expect(area.lines).toBe(5)
		expect(area.align).toBe("center")
		expect(area.autoResize).toBe(true)
		expect(areaEl.getAttribute("br:size")).toBe("large")
		expect(areaEl.getAttribute("br:variant")).toBe("tonal")
		expect(areaEl.getAttribute("br:align")).toBe("center")
		expect(areaEl.getAttribute("br:auto-resize")).toBe("")

		form.remove()
	})

	it("applies BrComboBox/Item/Group defaults while isolating internal chrome from outer defaults", () => {
		const leadingIcon = new BrIcon(AddCircle)
		const itemIcon = new BrIcon(StarShine)
		const item1 = new BrComboBoxItem({ value: "one" }, [itemIcon, "One"])
		const item2 = new BrComboBoxItem({
			value: "two",
			disabled: false,
		}, ["Two"])
		const group = new BrComboBoxGroup("Items", {}, [item1, item2])
		const combo = new BrComboBox({
			leading: leadingIcon,
		}, [group])
		const cb = new BrCheckBox({}, ["Check"])

		const tree = new BrIcon.Default({ style: { width: "2rem" } }, {}, [
			new BrInput.Default({ disabled: true, size: BrInput.Size.Large }, {}, [
				new BrPopover.Default({ role: "dialog", margin: 40 }, {}, [
					new BrComboBox.Default({
						size: BrComboBox.Size.Small,
						variant: BrComboBox.Variant.Outlined,
						placeholder: "Pick one",
						searchable: true,
					}, {}, [
						new BrComboBoxGroup.Default({ style: { padding: "0.25rem" } }, {}, [
							new BrComboBoxItem.Default({ disabled: true }, {}, [
								combo,
							]),
						]),
					]),
				]),
			]),
			cb,
		])

		tree.nodes()
		const comboEl = combo.element() as unknown as MockElement
		expect(comboEl.getAttribute("br:size")).toBe("small")
		expect(comboEl.getAttribute("br:variant")).toBe("outlined")
		expect(combo.searchable).toBe(true)
		expect(combo.trigger?.textContent).toContain("Pick one")

		// User-provided icons & groups/items DO inherit outer defaults
		expect((leadingIcon.element() as unknown as MockElement).style.getPropertyValue("width"))
			.toBe("2rem")
		expect((itemIcon.element() as unknown as MockElement).style.getPropertyValue("width"))
			.toBe("2rem")
		expect((group.element() as unknown as MockElement).style.getPropertyValue("padding"))
			.toBe("0.25rem")
		expect(item1.disabled).toBe(true)
		expect(item2.disabled).toBe(false)

		// Internal chrome (combobox search input, combobox popover, chevron, item check, checkbox check)
		// MUST ignore outer BrInput.Default / BrPopover.Default / BrIcon.Default
		combo.open()
		expect(combo.searchInput?.input?.disabled).toBe(false)
		expect((combo.searchInput?.element() as unknown as MockElement).getAttribute("br:size"))
			.toBe("small")
		expect((combo.popover?.popoverElement as unknown as MockElement).getAttribute("role"))
			.toBeNull()
		combo.close()

		const triggerChildren = (combo.trigger as unknown as MockElement).children
		const chevronSvg = triggerChildren[triggerChildren.length - 1] as MockElement
		expect(chevronSvg.style.getPropertyValue("width")).toBe("")

		const itemChildren = (item1.element() as unknown as MockElement).children
		const itemCheckSvg = itemChildren[itemChildren.length - 1] as MockElement
		expect(itemCheckSvg.style.getPropertyValue("width")).toBe("")

		const cbBox = (cb.element() as unknown as MockElement).children[1] as MockElement
		const cbCheckSvg = cbBox.children[0] as MockElement
		expect(cbCheckSvg.style.getPropertyValue("width")).toBe("")

		tree.remove()
	})

	it("applies defaults to BrPopover, BrDialog, and BrDrawer", () => {
		const popover = new BrPopover({}, ["Menu"])
		const dialog = new BrDialog({}, ["Confirm"])
		const drawer = new BrDrawer({}, ["Nav"])

		const overlays = new BrPopover.Default({
			mode: BrPopover.Mode.Manual,
			role: BrPopover.Role.Menu,
			margin: 24,
		}, {}, [
			popover,
			new BrDialog.Default({
				dismissible: false,
				role: BrDialog.Role.AlertDialog,
			}, {}, [dialog]),
			new BrDrawer.Default({
				side: BrDrawer.Side.Right,
				dismissible: false,
				role: BrDrawer.Role.AlertDialog,
			}, {}, [drawer]),
		])

		const host = document.body as unknown as MockElement
		renderChildren(host as unknown as ParentNode, [overlays])

		// Overlays are lazy and not loaded until opened
		expect(popover.popoverElement).toBeUndefined()
		expect(dialog.dialogElement).toBeUndefined()
		expect(drawer.drawerElement).toBeUndefined()

		void popover.open({ pointer: { x: 50, y: 50 } })
		const popEl = popover.popoverElement as unknown as MockElement
		expect(popEl.getAttribute("popover")).toBe("manual")
		expect(popEl.getAttribute("role")).toBe("menu")
		expect(popEl.style.getPropertyValue("--br-popover-margin")).toBe("24px")
		popover.close()

		void dialog.open()
		const dialogEl = dialog.dialogElement as unknown as MockElement
		expect(dialogEl.getAttribute("role")).toBe("alertdialog")
		let cancelPrevented = false
		dialogEl.dispatchEvent({
			type: "cancel",
			preventDefault: () => {
				cancelPrevented = true
			},
		})
		expect(cancelPrevented).toBe(true)
		dialog.close()

		void drawer.open()
		const drawerEl = drawer.drawerElement as unknown as MockElement
		expect(drawer.side).toBe("right")
		expect(drawerEl.getAttribute("br:side")).toBe("right")
		expect(drawerEl.getAttribute("role")).toBe("alertdialog")
		let drawerCancelPrevented = false
		drawerEl.dispatchEvent({
			type: "cancel",
			preventDefault: () => {
				drawerCancelPrevented = true
			},
		})
		expect(drawerCancelPrevented).toBe(true)
		drawer.close()

		overlays.remove()
	})

	it("supports custom components via createDefaultScope() and reactive StyleRecord maps", () => {
		type ChipOptions = BrElementOptions<"span"> & {
			tone?: StateData<"neutral" | "accent">
		}
		type ChipDefaults = Pick<ChipOptions, "style" | "tone">

		const chipScope = createDefaultScope<ChipDefaults>("custom:chip:default")

		class Chip extends BrElement<"span"> {
			static Default = chipScope.Default
			#options?: ChipOptions

			constructor(text: string, options?: ChipOptions) {
				super("span", options, undefined, chipScope.key)
				this.#options = options
				super.onCreate((el) => {
					const opt = chipScope.resolve(this.#options)
					const tone = opt?.tone
					el.setAttribute(
						"data-tone",
						(tone instanceof State ? tone.value : tone) ?? "neutral"
					)
					el.textContent = text
				})
			}
		}

		const defaultStyle = new State<Record<string, OptionalStateData<string>> | undefined>({
			padding: "0.25rem",
			color: "gray",
		})
		const instanceStyle = new State<Record<string, OptionalStateData<string>> | undefined>({
			color: "red",
		})

		const chip = new Chip("Tag", { style: instanceStyle })
		const scope = new Chip.Default(
			{ tone: "accent", style: defaultStyle },
			{ label: "my-chip-scope" },
			[chip]
		)

		const nodes = scope.nodes()
		expect((nodes[0] as unknown as MockComment).data).toBe("my-chip-scope")

		const chipEl = chip.element() as unknown as MockElement
		expect(chipEl.getAttribute("data-tone")).toBe("accent")
		expect(chipEl.style.getPropertyValue("padding")).toBe("0.25rem")
		expect(chipEl.style.getPropertyValue("color")).toBe("red")

		instanceStyle.set(undefined)
		expect(chipEl.style.getPropertyValue("padding")).toBe("0.25rem")
		expect(chipEl.style.getPropertyValue("color")).toBe("gray")

		defaultStyle.set({ margin: "0.5rem" })
		expect(chipEl.style.getPropertyValue("padding")).toBe("")
		expect(chipEl.style.getPropertyValue("margin")).toBe("0.5rem")

		scope.remove()
	})

	it("applies BrTooltip.Default while isolating internal BrPopover and preserving outer defaults for rich content", () => {
		const tipIcon = new BrIcon(StarShine)
		const btn = new BrButton({}, ["Help"])
		const tooltip = new BrTooltip({
			content: [tipIcon, " Help hint"],
		}, [btn])

		const tree = new BrIcon.Default({ style: { width: "1.5rem" } }, {}, [
			new BrPopover.Default({ role: BrPopover.Role.Dialog, margin: 40 }, {}, [
				new BrTooltip.Default({
					target: BrTooltip.Target.Anchor,
					position: BrTooltip.Position.CenterBottom,
					interactive: true,
					style: { padding: "0.75rem" },
				}, {}, [tooltip]),
			]),
		])

		document.body.append(...(tree.nodes() as unknown as Node[]))
		tooltip.show()

		const popEl = tooltip.popover!.popoverElement as unknown as MockElement
		expect(popEl.getAttribute("role")).toBe("tooltip")
		expect(popEl.getAttribute(BrTooltip.Attributes.Target)).toBe("anchor")
		expect(popEl.getAttribute(BrTooltip.Attributes.Interactive)).toBe("")
		expect(popEl.getAttribute(BrTooltip.Attributes.Rich)).toBe("")
		expect(popEl.style.getPropertyValue("padding")).toBe("0.75rem")
		// Isolated from outer BrPopover.Default margin=40
		expect(popEl.style.getPropertyValue(BrPopover.CSSVars.Margin)).toBe("")
		// Rich content inherits outer BrIcon.Default
		expect((tipIcon.element() as unknown as MockElement).style.getPropertyValue("width"))
			.toBe("1.5rem")

		tree.remove()
	})

	it("applies BrCard.Default, preserves overrides, supports nesting, Reactive State, and standalone remount", () => {
		const standalone = new BrCard({}, ["Standalone"])
		const inherited = new BrCard({}, ["Inherited"])
		const overrideVariant = new State<BrCardVariant | undefined>(BrCard.Variant.Elevated)
		const overridden = new BrCard({
			variant: overrideVariant,
			style: { width: "24rem" },
		}, ["Overridden"])
		const nested = new BrCard({}, ["Nested"])

		const defaultVariant = new State<BrCardVariant>(BrCard.Variant.Outlined)
		const defaultInteractive = new State(true)
		const defaultRole = new State<string | undefined>("listitem")

		const scope = new BrCard.Default({
			variant: defaultVariant,
			interactive: defaultInteractive,
			role: defaultRole,
			style: { padding: "1.25rem", width: "16rem" },
		}, {}, [
			inherited,
			overridden,
			new BrCard.Default({
				style: { width: "20rem" },
			}, {}, [nested]),
		])

		const standaloneEl = standalone.element() as unknown as MockElement
		expect(standaloneEl.getAttribute("br:variant")).toBe("elevated")
		expect(standaloneEl.getAttribute("br:interactive")).toBeNull()

		scope.nodes()
		const inheritedEl = inherited.element() as unknown as MockElement
		const overriddenEl = overridden.element() as unknown as MockElement
		const nestedEl = nested.element() as unknown as MockElement

		expect(inheritedEl.getAttribute("br:variant")).toBe("outlined")
		expect(inheritedEl.getAttribute("br:interactive")).toBe("")
		expect(inheritedEl.getAttribute("role")).toBe("listitem")
		expect(inheritedEl.getAttribute("tabindex")).toBe("0")
		expect(inheritedEl.style.getPropertyValue("padding")).toBe("1.25rem")
		expect(inheritedEl.style.getPropertyValue("width")).toBe("16rem")

		expect(overriddenEl.getAttribute("br:variant")).toBe("elevated")
		expect(overriddenEl.getAttribute("br:interactive")).toBe("")
		expect(overriddenEl.style.getPropertyValue("width")).toBe("24rem")

		expect(nestedEl.getAttribute("br:variant")).toBe("outlined")
		expect(nestedEl.style.getPropertyValue("padding")).toBe("1.25rem")
		expect(nestedEl.style.getPropertyValue("width")).toBe("20rem")

		defaultInteractive.set(false)
		defaultRole.set(undefined)
		expect(inheritedEl.getAttribute("br:interactive")).toBeNull()
		expect(inheritedEl.getAttribute("role")).toBeNull()
		expect(inheritedEl.getAttribute("tabindex")).toBeNull()

		overrideVariant.set(undefined)
		expect(overriddenEl.getAttribute("br:variant")).toBe("outlined")
		defaultVariant.set(BrCard.Variant.Elevated)
		expect(inheritedEl.getAttribute("br:variant")).toBe("elevated")
		expect(overriddenEl.getAttribute("br:variant")).toBe("elevated")

		scope.remove()
		const remountedEl = inherited.element() as unknown as MockElement
		expect(remountedEl.getAttribute("br:variant")).toBe("elevated")
		expect(remountedEl.getAttribute("br:interactive")).toBeNull()
		expect(remountedEl.getAttribute("role")).toBeNull()
		expect(remountedEl.style.getPropertyValue("width")).toBe("")
		inherited.remove()
		standalone.remove()
	})

	it("applies BrToggleButton.Default, preserves overrides, supports nesting, Reactive State, and standalone remount", () => {
		const standalone = new BrToggleButton({}, ["Standalone"])
		const inherited = new BrToggleButton({}, ["Inherited"])
		const overrideSize = new State<BrToggleButtonSize | undefined>(BrToggleButton.Size.Large)
		const checked = new State(false)
		const overridden = new BrToggleButton({
			size: overrideSize,
			checked,
		}, ["Overridden"])
		const nested = new BrToggleButton({}, ["Nested"])

		const defaultSize = new State<BrToggleButtonSize>(BrToggleButton.Size.Small)
		const defaultVariant = new State<BrToggleButtonVariant[]>([BrToggleButton.Variant.Outlined])
		const defaultDisabled = new State(false)

		const scope = new BrToggleButton.Default({
			size: defaultSize,
			variant: defaultVariant,
			name: "toolbar",
			disabled: defaultDisabled,
			required: true,
			ariaDescribedBy: "toolbar-hint",
			ariaInvalid: true,
			style: { width: "10rem", color: "blue" },
		}, {}, [
			inherited,
			overridden,
			new BrToggleButton.Default({
				size: BrToggleButton.Size.Medium,
				style: { color: "green" },
			}, {}, [nested]),
		])

		const standaloneEl = standalone.element() as unknown as MockElement
		expect(standaloneEl.getAttribute("br:size")).toBeNull()
		expect(standaloneEl.getAttribute("br:variant")).toBeNull()

		scope.nodes()
		const inheritedEl = inherited.element() as unknown as MockElement
		const overriddenEl = overridden.element() as unknown as MockElement
		const nestedEl = nested.element() as unknown as MockElement

		expect(inheritedEl.getAttribute("br:size")).toBe("small")
		expect(inheritedEl.getAttribute("br:variant")).toBe("outlined")
		expect(inherited.name).toBe("toolbar")
		expect(inherited.input?.disabled).toBe(false)
		expect(inherited.input?.required).toBe(true)
		expect(inherited.input?.getAttribute("aria-describedby")).toBe("toolbar-hint")
		expect(inherited.input?.getAttribute("aria-invalid")).toBe("true")
		expect(inheritedEl.style.getPropertyValue("width")).toBe("10rem")
		expect(inheritedEl.style.getPropertyValue("color")).toBe("blue")

		expect(overriddenEl.getAttribute("br:size")).toBe("large")
		expect(overriddenEl.getAttribute("br:variant")).toBe("outlined")
		checked.set(true)
		expect(overriddenEl.getAttribute("br:variant")).toBe("filled")

		expect(nestedEl.getAttribute("br:size")).toBe("medium")
		expect(nestedEl.style.getPropertyValue("width")).toBe("10rem")
		expect(nestedEl.style.getPropertyValue("color")).toBe("green")

		defaultDisabled.set(true)
		defaultVariant.set([BrToggleButton.Variant.Tonal])
		expect(inherited.input?.disabled).toBe(true)
		expect(nested.input?.disabled).toBe(true)
		expect(inheritedEl.getAttribute("br:variant")).toBe("tonal")
		expect(overriddenEl.getAttribute("br:variant")).toBe("filled")

		overrideSize.set(undefined)
		expect(overriddenEl.getAttribute("br:size")).toBe("small")
		defaultSize.set(BrToggleButton.Size.Large)
		expect(inheritedEl.getAttribute("br:size")).toBe("large")
		expect(overriddenEl.getAttribute("br:size")).toBe("large")

		scope.remove()
		const remountedEl = inherited.element() as unknown as MockElement
		expect(remountedEl.getAttribute("br:size")).toBeNull()
		expect(remountedEl.getAttribute("br:variant")).toBeNull()
		expect(inherited.name).toBe("")
		expect(inherited.input?.disabled).toBe(false)
		expect(remountedEl.style.getPropertyValue("width")).toBe("")
		inherited.remove()
		standalone.remove()
	})

	it("unambiguously inherits defaults and BrContext from tree position across multiple Default scopes", async () => {
		const ScopeCtx = createContext("root", "test:overlay:scope")
		let seenCtx = ""

		const dialogBtn = new BrButton({}, ["Confirm"])
		const drawerBtn = new BrButton({}, ["Save"])
		const popoverBtn = new BrButton({}, ["Action"])
		const snackBtn = new BrButton({}, ["Undo"])

		const dialog = new BrDialog({}, [
			() => {
				seenCtx = ScopeCtx.current()
				return dialogBtn
			},
		])
		const drawer = new BrDrawer({}, [drawerBtn])
		const popover = new BrPopover({}, [popoverBtn])
		const snackbar = new BrSnackBar({ actions: [snackBtn] }, ["Saved"])

		// Trigger buttons live in Scope A (Small + Filled), while overlays live in Scope B (Large + Outlined)
		const openAllBtn = new BrButton({
			events: {
				click: () => {
					void dialog.open()
					void drawer.open()
					void popover.open({ anchor: openAllBtn })
					void snackbar.open()
				},
			},
		}, ["Open"])

		const tree = new BrElement("div", {}, [
			new ScopeCtx.Provider("toolbar", {}, [
				new BrButton.Default({
					size: BrButton.Size.Small,
					variant: [BrButton.Variant.Filled],
				}, {}, [openAllBtn]),
			]),
			new ScopeCtx.Provider("overlays", {}, [
				new BrButton.Default({
					size: BrButton.Size.Large,
					variant: [BrButton.Variant.Outlined],
				}, {}, [
					new BrDialog.Default({ role: BrDialog.Role.AlertDialog }, {}, [dialog]),
					new BrDrawer.Default({ side: BrDrawer.Side.Right }, {}, [drawer]),
					new BrPopover.Default({ role: BrPopover.Role.Dialog }, {}, [popover]),
					new BrSnackBar.Default({ variant: BrSnackBar.Variant.Accent }, {}, [snackbar]),
				]),
			]),
		])

		document.body.append(tree.element() as unknown as Node)

		// None of the overlays are loaded before open
		expect(dialog.dialogElement).toBeUndefined()
		expect(drawer.drawerElement).toBeUndefined()
		expect(popover.popoverElement).toBeUndefined()
		expect(snackbar.snackbarElement).toBeUndefined()
		expect(seenCtx).toBe("")

		;(openAllBtn.element() as unknown as MockElement).dispatchEvent({ type: "click" })

		// Overlays inherit Scope B (their tree position), NOT Scope A (the trigger button)
		expect(seenCtx).toBe("overlays")
		expect((dialog.dialogElement as unknown as MockElement).getAttribute("role"))
			.toBe("alertdialog")
		expect((dialogBtn.element() as unknown as MockElement).getAttribute("br:size"))
			.toBe("large")
		expect((dialogBtn.element() as unknown as MockElement).getAttribute("br:variant"))
			.toBe("outlined")

		expect(drawer.side).toBe("right")
		expect((drawerBtn.element() as unknown as MockElement).getAttribute("br:size"))
			.toBe("large")

		expect((popover.popoverElement as unknown as MockElement).getAttribute("role"))
			.toBe("dialog")
		expect((popoverBtn.element() as unknown as MockElement).getAttribute("br:size"))
			.toBe("large")

		expect((snackbar.snackbarElement as unknown as MockElement).getAttribute("br:variant"))
			.toBe("accent")
		expect((snackBtn.element() as unknown as MockElement).getAttribute("br:size"))
			.toBe("large")

		dialog.close("ok")
		drawer.close("done")
		popover.close()
		snackbar.close("dismiss")

		expect(dialog.dialogElement).toBeUndefined()
		expect(drawer.drawerElement).toBeUndefined()
		expect(popover.popoverElement).toBeUndefined()
		expect(snackbar.snackbarElement).toBeUndefined()

		tree.remove()
	})

	it("supports reactive compact and comfortable density overrides on .Default providers", () => {
		const density = new State<(typeof BrConfig.Density)[keyof typeof BrConfig.Density]>(
			BrConfig.Density.Compact
		)
		const inheritedBtn = new BrButton({}, ["Inherited"])
		const explicitBtn = new BrButton({ size: BrButton.Size.Large }, ["Explicit"])
		const nav = new BrBreadcrumb({}, [
			new BrBreadcrumbItem({}, ["Home"]),
		])

		const tree = new BrConfig({ density }, [
			new BrButton.Default({
				variant: [BrButton.Variant.Outlined],
				style: {
					color: "rgb(10, 20, 30)",
					"--btn-pad": "1rem",
				},
				compact: {
					size: BrButton.Size.Small,
					style: { "--btn-pad": "0.25rem", "letter-spacing": "0.01rem" },
				},
				comfortable: {
					size: BrButton.Size.Medium,
				},
			}, {}, [
				inheritedBtn,
				explicitBtn,
			]),
			new BrBreadcrumb.Default({
				labels: { nav: "Base nav", expandCollapsed: "More" },
				compact: {
					size: BrBreadcrumb.Size.Small,
					labels: { nav: "Compact nav" },
				},
				comfortable: {
					size: BrBreadcrumb.Size.Medium,
				},
			}, {}, [nav]),
		])

		document.body.append(tree.element() as unknown as Node)

		const inheritedEl = inheritedBtn.element() as unknown as MockElement
		const explicitEl = explicitBtn.element() as unknown as MockElement
		const navEl = nav.element() as unknown as MockElement

		// Compact density active
		expect(inheritedEl.getAttribute("br:size")).toBe("small")
		expect(inheritedEl.getAttribute("br:variant")).toBe("outlined")
		expect(inheritedEl.style.getPropertyValue("color")).toBe("rgb(10, 20, 30)")
		expect(inheritedEl.style.getPropertyValue("--btn-pad")).toBe("0.25rem")
		expect(inheritedEl.style.getPropertyValue("letter-spacing")).toBe("0.01rem")
		// Explicit instance option overrides .Default
		expect(explicitEl.getAttribute("br:size")).toBe("large")
		// Shallow-merged labels
		expect(navEl.getAttribute("br:size")).toBe("small")
		expect(navEl.getAttribute("aria-label")).toBe("Compact nav")

		// Switching BrConfig density updates descendants reactively
		density.set(BrConfig.Density.Comfortable)
		expect(inheritedEl.getAttribute("br:size")).toBe("medium")
		expect(inheritedEl.style.getPropertyValue("color")).toBe("rgb(10, 20, 30)")
		expect(inheritedEl.style.getPropertyValue("--btn-pad")).toBe("1rem")
		expect(inheritedEl.style.getPropertyValue("letter-spacing")).toBe("")
		expect(explicitEl.getAttribute("br:size")).toBe("large")
		expect(navEl.getAttribute("br:size")).toBe("medium")
		expect(navEl.getAttribute("aria-label")).toBe("Base nav")

		tree.remove()
	})

	it("disallows recursive compact/comfortable nesting in ScopedDefaultOptions", () => {
		const def = new BrButton.Default({
			compact: {
				size: BrButton.Size.Small,
				// @ts-expect-error compact overrides must not allow recursive compact nesting
				compact: { size: BrButton.Size.Large },
			},
			comfortable: {
				size: BrButton.Size.Medium,
				// @ts-expect-error comfortable overrides must not allow recursive comfortable nesting
				comfortable: { size: BrButton.Size.Large },
			},
		}, {}, [])
		def.remove()
	})
})
