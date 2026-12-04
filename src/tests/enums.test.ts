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
		expect(Colors.Accent).toBe("var(--g-color-accent)")
		expect(Colors.SurfaceLayer).toBe("var(--g-color-surface-layer)")
		expect(Colors.BorderSurface).toBe("var(--g-color-border-surface)")
		expect(Colors.BorderElevated).toBe("var(--g-color-border-elevated)")
		expect(Colors.OnAccent).toBe("var(--g-color-on-accent)")
		expect(Durations.Transition).toBe("var(--g-duration-transition)")
		expect(FontFamilies.SansSerif).toBe("var(--g-font-family-sans-serif)")
		expect(FontFamilies.Monospace).toBe("var(--g-font-family-monospace)")
		expect(FontSizes.XS).toBe("var(--g-font-size-xs)")
		expect(Shadows.Shadow1).toBe("var(--g-shadow-1)")
		expect(Transitions.Spring).toBe("var(--g-transition-spring)")
	})
})
