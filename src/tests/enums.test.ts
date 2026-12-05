import { describe, expect, it } from "vitest"
import { BrButton } from "../components/button"
import { isValidEnumValue } from "../utils/enums"
import {
	Colors,
	Durations,
	FontFamilies,
	FontSizes,
	Shadows,
	Transitions,
} from "../enums/css-variables"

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

	it("exports expected CSS variable token references", () => {
		expect(Colors.Accent).toBe("var(--br-config-color-accent)")
		expect(Colors.SurfaceLayer).toBe("var(--br-config-color-surface-layer)")
		expect(Colors.BorderSurface).toBe("var(--br-config-color-border-surface)")
		expect(Colors.BorderElevated).toBe("var(--br-config-color-border-elevated)")
		expect(Colors.OnAccent).toBe("var(--br-config-color-on-accent)")
		expect(Durations.Transition).toBe("var(--br-config-duration-transition)")
		expect(FontFamilies.SansSerif).toBe("var(--br-config-font-family-sans-serif)")
		expect(FontFamilies.Monospace).toBe("var(--br-config-font-family-monospace)")
		expect(FontSizes.XS).toBe("var(--br-config-font-size-xs)")
		expect(Shadows.Shadow1).toBe("var(--br-config-shadow-1)")
		expect(Transitions.Spring).toBe("var(--br-config-transition-spring)")
	})
})
