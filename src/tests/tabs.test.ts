import { beforeEach, describe, expect, it, vi } from "vitest"
import { MockElement } from "./_mock-dom"
import { State } from "../utils/state"
import { BrButton } from "../components/button/button"
import { BrElement } from "../components/element/element"
import { BrFor } from "../components/for/for"
import { BrIcon } from "../components/icon/icon"
import { BrIf } from "../components/if/if"
import {
	BrTab,
	BrTabPanel,
	BrTabs,
	type BrTabsActivation,
	type BrTabsOrientation,
	type BrTabsVariant,
} from "../components/tabs/tabs"
import { css as tabsCss } from "../components/tabs/tabs.css"
import { Home, Info, Settings } from "../enums/icons.enum"

function findAll(
	root: MockElement,
	predicate: (el: MockElement) => boolean
): MockElement[] {
	const results: MockElement[] = []
	const visit = (node: MockElement) => {
		if (predicate(node)) {
			results.push(node)
		}

		for (const child of node.children) {
			if (child instanceof MockElement) {
				visit(child)
			}
		}
	}

	visit(root)
	return results
}

function findFirst(
	root: MockElement,
	predicate: (el: MockElement) => boolean
): MockElement | undefined {
	return findAll(root, predicate)[0]
}

describe("BrTabs, BrTab, BrTabPanel", () => {
	beforeEach(() => {
		document.body.replaceChildren()
	})

	it("mounts only the selected panel into the DOM and auto-wires ARIA IDs", () => {
		const panelHome = new BrTabPanel({}, [new BrElement("p", {}, ["Home content"])])
		const panelAbout = new BrTabPanel({}, [new BrElement("p", {}, ["About content"])])

		const tabHome = new BrTab({ panel: panelHome }, ["Home"])
		const tabAbout = new BrTab({ panel: panelAbout }, ["About"])
		const tabs = new BrTabs({ ariaLabel: "Main sections" }, [tabHome, tabAbout])

		const rootEl = tabs.element() as unknown as MockElement
		document.body.append(
			rootEl as unknown as Node,
			panelHome.element() as unknown as Node,
			panelAbout.element() as unknown as Node
		)

		const body = document.body as unknown as MockElement
		const listEl = findFirst(rootEl, el => el.getAttribute("role") === "tablist")!
		expect(rootEl.classList.contains("br:tabs")).toBe(true)
		expect(rootEl.getAttribute("br:size")).toBe("medium")
		expect(rootEl.getAttribute("br:variant")).toBe("transparent")
		expect(listEl.getAttribute("aria-orientation")).toBe("horizontal")
		expect(listEl.getAttribute("aria-label")).toBe("Main sections")

		const tabHomeEl = tabHome.element() as unknown as MockElement
		const tabAboutEl = tabAbout.element() as unknown as MockElement

		expect(panelHome.mounted).toBe(true)
		expect(panelAbout.mounted).toBe(false)
		expect(panelAbout.panelElement).toBeUndefined()

		const mountedPanels1 = findAll(body, el => el.getAttribute("role") === "tabpanel")
		expect(mountedPanels1.length).toBe(1)
		const homeEl = mountedPanels1[0]!
		expect(homeEl).toBe(panelHome.panelElement)
		expect(homeEl.textContent).toBe("Home content")
		expect(homeEl.getAttribute("aria-labelledby")).toBe(tabHomeEl.getAttribute("id"))
		expect(homeEl.getAttribute("hidden")).toBeNull()
		expect(homeEl.getAttribute("tabindex")).toBe("0")

		expect(tabHomeEl.tagName).toBe("BUTTON")
		expect(tabHomeEl.getAttribute("type")).toBe("button")
		expect(tabHomeEl.getAttribute("role")).toBe("tab")
		expect(tabHomeEl.getAttribute("aria-selected")).toBe("true")
		expect(tabHomeEl.getAttribute("tabindex")).toBe("0")
		expect(tabHomeEl.getAttribute("aria-controls")).toBe(homeEl.getAttribute("id"))

		expect(tabAboutEl.getAttribute("aria-selected")).toBe("false")
		expect(tabAboutEl.getAttribute("tabindex")).toBe("-1")
		expect(tabAboutEl.getAttribute("aria-controls")).toBeNull()

		tabAboutEl.click()
		expect(tabs.selectedTab).toBe(tabAbout)
		expect(panelHome.mounted).toBe(false)
		expect(panelHome.panelElement).toBeUndefined()
		expect(panelAbout.mounted).toBe(true)

		const mountedPanels2 = findAll(body, el => el.getAttribute("role") === "tabpanel")
		expect(mountedPanels2.length).toBe(1)
		const aboutEl = mountedPanels2[0]!
		expect(aboutEl).toBe(panelAbout.panelElement)
		expect(aboutEl.textContent).toBe("About content")
		expect(aboutEl.getAttribute("aria-labelledby")).toBe(tabAboutEl.getAttribute("id"))
		expect(aboutEl.getAttribute("hidden")).toBeNull()

		expect(tabHomeEl.getAttribute("aria-selected")).toBe("false")
		expect(tabHomeEl.getAttribute("tabindex")).toBe("-1")
		expect(tabHomeEl.getAttribute("aria-controls")).toBeNull()
		expect(tabAboutEl.getAttribute("aria-selected")).toBe("true")
		expect(tabAboutEl.getAttribute("tabindex")).toBe("0")
		expect(tabAboutEl.getAttribute("aria-controls")).toBe(aboutEl.getAttribute("id"))

		tabs.remove()
		panelHome.remove()
		panelAbout.remove()
	})

	it("works identically regardless of panel vs tabs instantiation order", () => {
		const panelOne = new BrTabPanel({}, ["One"])
		const panelTwo = new BrTabPanel({}, ["Two"])

		// Append panels to DOM before tabs exist — neither panel div is in the DOM yet
		const body = document.body as unknown as MockElement
		document.body.append(
			panelOne.element(),
			panelTwo.element()
		)
		expect(findAll(body, el => el.getAttribute("role") === "tabpanel").length).toBe(0)
		expect(panelOne.mounted).toBe(false)
		expect(panelTwo.mounted).toBe(false)

		const tabs = new BrTabs({}, [
			new BrTab({ panel: panelOne, value: "one" }, ["One"]),
			new BrTab({ panel: panelTwo, value: "two" }, ["Two"]),
		])
		document.body.append(tabs.element())

		expect(panelOne.mounted).toBe(true)
		expect(panelTwo.mounted).toBe(false)
		expect(findAll(body, el => el.getAttribute("role") === "tabpanel").length).toBe(1)
		expect((panelOne.panelElement as unknown as MockElement).getAttribute("aria-labelledby")).toBeTruthy()

		tabs.select("two")
		expect(panelOne.mounted).toBe(false)
		expect(panelTwo.mounted).toBe(true)
		expect(findAll(body, el => el.getAttribute("role") === "tabpanel").length).toBe(1)
		expect((panelTwo.panelElement as unknown as MockElement).textContent).toBe("Two")

		tabs.remove()
		panelOne.remove()
		panelTwo.remove()
	})

	it("supports reactive value State, tabs.value setter, onChange, and onSelect", () => {
		const active = new State<"overview" | "settings">("settings")
		const onChange = vi.fn()
		const onSelectOverview = vi.fn()

		const tabOverview = new BrTab({
			value: "overview",
			onSelect: onSelectOverview,
		}, ["Overview"])
		const tabSettings = new BrTab({
			value: "settings",
		}, ["Settings"])

		const tabs = new BrTabs<"overview" | "settings">({
			value: active,
			onChange,
		}, [tabOverview, tabSettings])

		tabs.element()
		expect(tabs.selectedTab).toBe(tabSettings)
		expect(tabs.value).toBe("settings")
		expect(onChange).not.toHaveBeenCalled()

		active.set("overview")
		expect(tabs.selectedTab).toBe(tabOverview)
		expect(tabOverview.selected).toBe(true)
		expect(tabSettings.selected).toBe(false)

		tabSettings.element().click()
		expect(active.value).toBe("settings")
		expect(onChange).toHaveBeenCalledWith("settings", tabSettings)

		tabs.value = "overview"
		expect(active.value).toBe("overview")
		expect(tabs.selectedTab).toBe(tabOverview)

		tabOverview.element().click()
		expect(onSelectOverview).toHaveBeenCalledTimes(1)

		tabs.remove()
	})

	it("supports uncontrolled selected: true and two-way selected: State<boolean>", () => {
		const secondSelected = new State(false)
		const tab1 = new BrTab({ value: "a" }, ["Alpha"])
		const tab2 = new BrTab({ value: "b", selected: secondSelected }, ["Beta"])
		const tab3 = new BrTab({ value: "c", selected: true }, ["Gamma"])

		const tabs = new BrTabs({}, [tab1, tab2, tab3])
		tabs.element()
		expect(tabs.selectedTab).toBe(tab3)
		expect(secondSelected.value).toBe(false)

		secondSelected.set(true)
		expect(tabs.selectedTab).toBe(tab2)
		expect(tab3.selected).toBe(false)

		tab1.select()
		expect(tabs.selectedTab).toBe(tab1)
		expect(secondSelected.value).toBe(false)

		tabs.remove()
	})

	it("defaults to keepMounted: false (unmounts on deselect) and preserves DOM with hidden when keepMounted: true", () => {
		let defaultMounts = 0
		let defaultRemoves = 0
		let keepMounts = 0
		let keepRemoves = 0

		const pHome = new BrTabPanel({}, ["Home"])
		const pDefault = new BrTabPanel({}, () => [
			new BrElement("div", {
				onCreate: () => { defaultMounts++ },
				onRemove: () => { defaultRemoves++ },
			}, ["Default unmount"]),
		])
		const pKeep = new BrTabPanel({ keepMounted: true }, () => [
			new BrElement("div", {
				onCreate: () => { keepMounts++ },
				onRemove: () => { keepRemoves++ },
			}, ["Keep mounted"]),
		])

		const tabs = new BrTabs({ value: "home" }, [
			new BrTab({ value: "home", panel: pHome }, ["Home"]),
			new BrTab({ value: "drop", panel: pDefault }, ["Default"]),
			new BrTab({ value: "keep", panel: pKeep }, ["Keep"]),
		])

		document.body.append(
			tabs.element(),
			pHome.element(),
			pDefault.element(),
			pKeep.element()
		)

		expect(pDefault.keepMounted).toBe(false)
		expect(pKeep.keepMounted).toBe(true)
		expect(defaultMounts).toBe(0)
		expect(keepMounts).toBe(0)
		expect(pDefault.mounted).toBe(false)
		expect(pKeep.mounted).toBe(false)

		tabs.select("drop")
		expect(defaultMounts).toBe(1)
		expect(pDefault.mounted).toBe(true)
		expect((pDefault.panelElement as unknown as MockElement).textContent).toBe("Default unmount")

		tabs.select("keep")
		expect(defaultRemoves).toBe(1)
		expect(pDefault.mounted).toBe(false)
		expect(pDefault.panelElement).toBeUndefined()
		expect(keepMounts).toBe(1)
		expect(pKeep.mounted).toBe(true)
		const keepDiv = pKeep.panelElement as unknown as MockElement
		expect(keepDiv.getAttribute("hidden")).toBeNull()

		tabs.select("drop")
		expect(defaultMounts).toBe(2)
		expect(keepRemoves).toBe(0)
		expect(pKeep.mounted).toBe(true)
		expect(pKeep.panelElement).toBe(keepDiv)
		expect(keepDiv.getAttribute("hidden")).toBe("")

		tabs.select("keep")
		expect(keepMounts).toBe(1)
		expect(keepDiv.getAttribute("hidden")).toBeNull()
		expect(defaultRemoves).toBe(2)

		tabs.remove()
		pHome.remove()
		pDefault.remove()
		pKeep.remove()
		expect(keepRemoves).toBe(1)
		expect(defaultRemoves).toBe(2)
	})

	it("propagates scoped .Default providers into mounted BrTabPanel and lazy factory children", () => {
		const panelHome = new BrTabPanel({}, ["Home"])
		const panelLazy = new BrTabPanel({}, () => [
			new BrButton({}, ["Inside lazy panel"]),
		])

		const tabs = new BrTabs({ value: "home" }, [
			new BrTab({ value: "home", panel: panelHome }, ["Home"]),
			new BrTab({ value: "lazy", panel: panelLazy }, ["Lazy"]),
		])

		const provider = new BrTabPanel.Default({
			keepMounted: true,
			style: { padding: "1rem" },
		}, {}, [
			new BrButton.Default({
				style: { color: "rgb(1, 2, 3)" },
			}, {}, [tabs, panelHome, panelLazy]),
		])

		document.body.append(...provider.nodes())

		expect(panelLazy.mounted).toBe(false)
		tabs.select("lazy")
		expect(panelLazy.mounted).toBe(true)

		const lazyEl = panelLazy.panelElement as unknown as MockElement
		expect(lazyEl.style.getPropertyValue("padding")).toBe("1rem")
		const btnEl = lazyEl.children[0] as MockElement
		expect(btnEl.style.getPropertyValue("color")).toBe("rgb(1, 2, 3)")

		// Inherited keepMounted: true keeps lazyEl in DOM when switching back
		tabs.select("home")
		expect(panelLazy.mounted).toBe(true)
		expect(lazyEl.getAttribute("hidden")).toBe("")

		provider.remove()
	})

	it("handles horizontal/vertical keyboard navigation, wrapping, disabled skipping, and manual activation", () => {
		const t1 = new BrTab({ value: "t1" }, ["First"])
		const t2 = new BrTab({ value: "t2", disabled: true }, ["Disabled"])
		const t3 = new BrTab({ value: "t3" }, ["Third"])
		const t4 = new BrTab({ value: "t4" }, ["Fourth"])

		const orientation = new State<BrTabsOrientation>(BrTabs.Orientation.Horizontal)
		const activation = new State<BrTabsActivation>(BrTabs.Activation.Automatic)

		const tabs = new BrTabs({ orientation, activation }, [t1, t2, t3, t4])
		const rootEl = tabs.element() as unknown as MockElement
		const listEl = findFirst(rootEl, el => el.getAttribute("role") === "tablist")!

		const e1 = t1.element() as unknown as MockElement
		const e2 = t2.element() as unknown as MockElement
		const e3 = t3.element() as unknown as MockElement
		const e4 = t4.element() as unknown as MockElement

		expect(e2.disabled).toBe(true)
		expect(e2.getAttribute("aria-disabled")).toBe("true")
		e2.click()
		expect(tabs.selectedTab).toBe(t1)

		// Automatic horizontal: skips disabled t2
		listEl.dispatchEvent({ type: "keydown", key: "ArrowRight", target: e1, bubbles: true })
		expect(e3.focusCalls).toBe(1)
		expect(tabs.selectedTab).toBe(t3)

		listEl.dispatchEvent({ type: "keydown", key: "End", target: e3, bubbles: true })
		expect(e4.focusCalls).toBe(1)
		expect(tabs.selectedTab).toBe(t4)

		listEl.dispatchEvent({ type: "keydown", key: "ArrowRight", target: e4, bubbles: true })
		expect(e1.focusCalls).toBe(1)
		expect(tabs.selectedTab).toBe(t1)

		listEl.dispatchEvent({ type: "keydown", key: "ArrowLeft", target: e1, bubbles: true })
		expect(e4.focusCalls).toBe(2)
		expect(tabs.selectedTab).toBe(t4)

		listEl.dispatchEvent({ type: "keydown", key: "Home", target: e4, bubbles: true })
		expect(e1.focusCalls).toBe(2)
		expect(tabs.selectedTab).toBe(t1)

		// Vertical + manual mode
		orientation.set(BrTabs.Orientation.Vertical)
		activation.set(BrTabs.Activation.Manual)
		expect(listEl.getAttribute("aria-orientation")).toBe("vertical")

		listEl.dispatchEvent({ type: "keydown", key: "ArrowDown", target: e1, bubbles: true })
		expect(e3.focusCalls).toBe(2)
		expect(tabs.selectedTab).toBe(t1)

		listEl.dispatchEvent({ type: "keydown", key: "Enter", target: e3, bubbles: true })
		expect(tabs.selectedTab).toBe(t3)

		listEl.dispatchEvent({ type: "keydown", key: "ArrowUp", target: e3, bubbles: true })
		expect(e1.focusCalls).toBe(3)
		expect(tabs.selectedTab).toBe(t3)

		listEl.dispatchEvent({ type: "keydown", key: " ", target: e1, bubbles: true })
		expect(tabs.selectedTab).toBe(t1)

		tabs.remove()
	})

	it("isolates nested BrTabs inside a BrTabPanel", () => {
		const innerA = new BrTab({ value: "ia" }, ["Inner A"])
		const innerB = new BrTab({ value: "ib" }, ["Inner B"])
		const innerTabs = new BrTabs({}, [innerA, innerB])

		const outerPanel1 = new BrTabPanel({}, [innerTabs])
		const outerPanel2 = new BrTabPanel({}, ["Outer 2"])
		const outerA = new BrTab({ value: "oa", panel: outerPanel1 }, ["Outer A"])
		const outerB = new BrTab({ value: "ob", panel: outerPanel2 }, ["Outer B"])
		const outerTabs = new BrTabs({}, [outerA, outerB])

		const rootEl = outerTabs.element() as unknown as MockElement
		document.body.append(
			rootEl as unknown as Node,
			outerPanel1.element() as unknown as Node,
			outerPanel2.element() as unknown as Node
		)

		expect(outerTabs.tabs).toEqual([outerA, outerB])
		expect(innerTabs.tabs).toEqual([innerA, innerB])

		innerB.element().click()
		expect(innerTabs.selectedTab).toBe(innerB)
		expect(outerTabs.selectedTab).toBe(outerA)

		const p1El = outerPanel1.panelElement as unknown as MockElement
		const innerList = findFirst(p1El, el => el.getAttribute("role") === "tablist")!
		innerList.dispatchEvent({
			type: "keydown",
			key: "ArrowLeft",
			target: innerB.element(),
			bubbles: true,
		})
		expect(innerTabs.selectedTab).toBe(innerA)
		expect(outerTabs.selectedTab).toBe(outerA)

		outerTabs.remove()
		outerPanel1.remove()
		outerPanel2.remove()
	})

	it("handles dynamic tab lists with State, BrIf, and BrFor and unmounts removed panels", () => {
		const items = new State([
			{ id: "one", label: "One", panel: new BrTabPanel({}, ["Panel 1"]) },
			{ id: "two", label: "Two", panel: new BrTabPanel({}, ["Panel 2"]) },
		])
		const showExtra = new State(true)
		const extraPanel = new BrTabPanel({}, ["Extra"])

		const tabs = new BrTabs({}, [
			new BrFor(items, { key: item => item.id }, (item) => (
				new BrTab({
					value: item.value.id,
					panel: item.value.panel,
				}, [item.value.label])
			)),
			new BrIf(showExtra, {}, [
				new BrTab({ value: "extra", panel: extraPanel }, ["Extra"]),
			]),
		])

		document.body.append(
			tabs.element() as unknown as Node,
			extraPanel.element() as unknown as Node
		)
		expect(tabs.tabs.length).toBe(3)
		expect(tabs.select("extra")).toBe(true)
		expect(extraPanel.mounted).toBe(true)

		// Hide extra tab via BrIf -> extraPanel unmounts from DOM and fallback selects first tab
		showExtra.set(false)
		expect(tabs.tabs.length).toBe(2)
		expect(extraPanel.mounted).toBe(false)
		expect(tabs.selectedTab?.value).toBe("one")

		tabs.remove()
		extraPanel.remove()
		for (const item of items.value) {
			item.panel.remove()
		}
	})

	it("renders leading/trailing slots, text width-reserve attribute, size, variant, and Default scopes", () => {
		const tab = new BrTab({
			value: "home",
			leading: new BrIcon(Home),
			trailing: "4",
		}, ["Home"])
		const tabAbout = new BrTab({
			value: "about",
			leading: new BrIcon(Info),
		}, ["About"])

		const labelState = new State("Settings")
		const tabSettings = new BrTab({
			value: "settings",
			leading: new BrIcon(Settings),
		}, [labelState])

		const scoped = new BrTabs.Default({
			size: BrTabs.Size.Large,
			variant: BrTabs.Variant.Subtle,
		}, {}, [
			new BrTabs({
				leading: [new BrElement("span", {}, ["Nav"])],
				trailing: [new BrElement("span", {}, ["Actions"])],
			}, [tab, tabAbout, tabSettings]),
		])

		const nodes = scoped.nodes() as unknown as MockElement[]
		const rootEl = nodes.find(
			(n): n is MockElement => n instanceof MockElement && n.classList.contains("br:tabs")
		)!
		expect(rootEl.getAttribute("br:size")).toBe("large")
		expect(rootEl.getAttribute("br:variant")).toBe("subtle")
		const leadingSlot = rootEl.children.find(
			(n): n is MockElement => n instanceof MockElement && n.getAttribute("br:leading") !== null
		)
		const trailingSlot = rootEl.children.find(
			(n): n is MockElement => n instanceof MockElement && n.getAttribute("br:trailing") !== null
		)
		expect(leadingSlot?.textContent).toBe("Nav")
		expect(trailingSlot?.textContent).toBe("Actions")

		const settingsEl = tabSettings.element() as unknown as MockElement
		const contentEl = findFirst(settingsEl, el => el.getAttribute("br:content") !== null)!
		expect(contentEl.getAttribute("br:text")).toBe("Settings")
		labelState.set("Preferences")
		expect(contentEl.getAttribute("br:text")).toBe("Preferences")

		const homeEl = tab.element() as unknown as MockElement
		expect(findFirst(homeEl, el => el.getAttribute("br:trailing") !== null)?.textContent).toBe("4")

		scoped.remove()
	})

	it("computes sliding indicator CSS custom properties from tab dimensions", () => {
		const variant = new State<BrTabsVariant>(BrTabs.Variant.Transparent)
		const t1 = new BrTab({ value: "a" }, ["Alpha"])
		const t2 = new BrTab({ value: "b" }, ["Beta"])
		const tabs = new BrTabs({ variant }, [t1, t2])
		const rootEl = tabs.element() as unknown as MockElement
		const listEl = findFirst(rootEl, el => el.getAttribute("role") === "tablist")!
		const indicatorEl = findFirst(rootEl, el => el.getAttribute("br:indicator") !== null)!

		const e1 = t1.element() as unknown as MockElement
		const e2 = t2.element() as unknown as MockElement
		;(e1 as unknown as { offsetLeft: number }).offsetLeft = 0
		;(e1 as unknown as { offsetWidth: number }).offsetWidth = 100
		;(e2 as unknown as { offsetLeft: number }).offsetLeft = 100
		;(e2 as unknown as { offsetWidth: number }).offsetWidth = 80

		// Transparent horizontal tabs have no start padding, so only the end inset is subtracted
		tabs.select("b")
		expect(indicatorEl.getAttribute("br:positioned")).toBe("true")
		expect(indicatorEl.style.getPropertyValue("--br-tabs-indicator-offset")).toBe("100px")
		expect(indicatorEl.style.getPropertyValue("--br-tabs-indicator-size")).toBe("68px")

		listEl.dispatchEvent({ type: "keydown", key: "ArrowLeft", target: e2, bubbles: true })
		expect(indicatorEl.style.getPropertyValue("--br-tabs-indicator-offset")).toBe("0px")
		expect(indicatorEl.style.getPropertyValue("--br-tabs-indicator-size")).toBe("88px")

		// Subtle horizontal tabs keep symmetric inline padding on both sides
		variant.set(BrTabs.Variant.Subtle)
		expect(indicatorEl.style.getPropertyValue("--br-tabs-indicator-offset")).toBe("12px")
		expect(indicatorEl.style.getPropertyValue("--br-tabs-indicator-size")).toBe("76px")

		tabs.select("b")
		expect(indicatorEl.style.getPropertyValue("--br-tabs-indicator-offset")).toBe("112px")
		expect(indicatorEl.style.getPropertyValue("--br-tabs-indicator-size")).toBe("56px")

		tabs.remove()
	})

	it("removes inline-start padding and indicator start inset for horizontal transparent tabs", () => {
		expect(tabsCss).toMatch(
			/\[br\\:variant=transparent\]:not\(:has\(>\[role=tablist\]\[aria-orientation=vertical\]\)\)>\[br\\:list\]>\.br\\:tab\{padding-inline-start:0\}/
		)
		expect(tabsCss).toMatch(
			/\[br\\:variant=transparent\]:not\(:has\(>\[role=tablist\]\[aria-orientation=vertical\]\)\)>\[br\\:list\]>\.br\\:tab:not\(:disabled,\[aria-disabled=true\]\)\[aria-selected=false\]:hover::after\{inset-inline-start:0\}/
		)
	})

	it("cleans up subscriptions on remove and reopens cleanly on re-element()", () => {
		const active = new State<"a" | "b">("a")
		const panelA = new BrTabPanel({}, ["Panel A"])
		const panelB = new BrTabPanel({}, ["Panel B"])
		const tabs = new BrTabs({ value: active }, [
			new BrTab({ value: "a", panel: panelA }, ["A"]),
			new BrTab({ value: "b", panel: panelB }, ["B"]),
		])

		const firstEl = tabs.element() as unknown as MockElement
		document.body.append(
			firstEl as unknown as Node,
			panelA.element() as unknown as Node,
			panelB.element() as unknown as Node
		)
		expect(tabs.selectedTab?.value).toBe("a")
		expect(panelA.mounted).toBe(true)
		expect(panelB.mounted).toBe(false)

		tabs.remove()
		panelA.remove()
		panelB.remove()

		active.set("b")
		const reopenedEl = tabs.element() as unknown as MockElement
		document.body.append(
			reopenedEl as unknown as Node,
			panelA.element() as unknown as Node,
			panelB.element() as unknown as Node
		)
		expect(reopenedEl).not.toBe(firstEl)
		expect(tabs.selectedTab?.value).toBe("b")
		expect(panelA.mounted).toBe(false)
		expect(panelB.mounted).toBe(true)

		tabs.remove()
		panelA.remove()
		panelB.remove()
	})

	it("ignores keyboard navigation when event target is an editable control", () => {
		const active = new State<"a" | "b">("a")
		const tabA = new BrTab({ value: "a" }, ["A"])
		const tabB = new BrTab({ value: "b" }, ["B"])
		const tabs = new BrTabs({ value: active }, [tabA, tabB])
		const root = tabs.element() as unknown as MockElement
		document.body.append(root as unknown as Node)

		const listEl = findFirst(root, e => e.getAttribute("role") === "tablist")!
		const inputEl = document.createElement("input") as unknown as MockElement
		listEl.append(inputEl)

		const tabBEl = tabB.element() as unknown as MockElement
		const ev = {
			type: "keydown",
			key: "ArrowRight",
			target: inputEl,
			bubbles: true,
			preventDefault: vi.fn(),
		}
		listEl.dispatchEvent(ev)

		expect(ev.preventDefault).not.toHaveBeenCalled()
		expect(tabBEl.focusCalls).toBe(0)
		expect(active.value).toBe("a")

		tabs.remove()
	})

	it("supports segmented and folder variants with full-span indicator for segmented", () => {
		const segmentedTabs = new BrTabs({ variant: BrTabs.Variant.Segmented }, [
			new BrTab({ value: "a" }, ["A"]),
			new BrTab({ value: "b" }, ["B"]),
		])
		const segRoot = segmentedTabs.element() as unknown as MockElement
		expect(segRoot.getAttribute(BrTabs.Attributes.Variant)).toBe("segmented")

		const folderTabs = new BrTabs({ variant: BrTabs.Variant.Folder }, [
			new BrTab({ value: "a" }, ["A"]),
			new BrTab({ value: "b" }, ["B"]),
		])
		const folderRoot = folderTabs.element() as unknown as MockElement
		expect(folderRoot.getAttribute(BrTabs.Attributes.Variant)).toBe("folder")

		expect(tabsCss).toContain('[br\\:variant=segmented]')
		expect(tabsCss).toContain('[br\\:variant=folder]')

		segmentedTabs.remove()
		folderTabs.remove()
	})
})
