import { describe, expect, it } from "vitest"
import { BrButton } from "../components/button/button"
import { BrConfig } from "../components/config/config"
import { isValidEnumValue } from "../utils/enums"

describe("enum and CSS variable utilities", () => {
	it("validates enum values for as-const objects and arrays", () => {
		expect(isValidEnumValue("filled", BrButton.Variant)).toBe(true)
		expect(isValidEnumValue("unknown", BrButton.Variant)).toBe(false)

		const tuple = ["small", "medium"] as const
		expect(isValidEnumValue("small", tuple)).toBe(true)
		expect(isValidEnumValue("large", tuple)).toBe(false)

		const list = ["a", 1]
		expect(isValidEnumValue(1, list)).toBe(true)
		expect(isValidEnumValue("b", list)).toBe(false)
	})

	it("exports expected CSS variable token references on BrConfig.Tokens", () => {
		const { Colors, Durations, FontFamilies, FontSizes, Shadows, Transitions } = BrConfig.Tokens
		expect(Colors.Accent).toBe("var(--br-config-color-accent)")
		expect(Colors.SurfaceLayer).toBe("var(--br-config-color-surface-layer)")
		expect(Colors.Border).toBe("var(--br-config-color-border)")
		expect(Colors.BorderSurface).toBe("var(--br-config-color-border-surface)")
		expect(Colors.BorderElevated).toBe("var(--br-config-color-border-elevated)")
		expect(Colors.OnAccent).toBe("var(--br-config-color-on-accent)")
		expect(Durations.Transition).toBe("var(--br-config-duration-transition)")
		expect(FontFamilies.SansSerif).toBe("var(--br-config-font-family-sans-serif)")
		expect(FontFamilies.Monospace).toBe("var(--br-config-font-family-monospace)")
		expect(FontSizes.XS).toBe("var(--br-config-font-size-xs)")
		expect(FontSizes.Caption).toBe("var(--br-config-font-size-caption)")
		expect(FontSizes.Control).toBe("var(--br-config-font-size-control)")
		expect(Shadows.Shadow1).toBe("var(--br-config-shadow-1)")
		expect(Transitions.Spring).toBe("var(--br-config-transition-spring)")
	})
})
