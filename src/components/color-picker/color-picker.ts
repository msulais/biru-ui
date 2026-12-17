import type { RgbColor } from "../_color.ts"
import type {
	BrColorPickerViewOptions,
	BrColorPickerViewParts,
} from "../color-picker-view/color-picker-view.ts"
import type { BrPopoverOpenOptions, BrPopoverOptions } from "../popover/popover.ts"
import type { BrDefaultProvider, BrDefaultScope } from "../default/default.ts"
import { State } from "../../utils/state.ts"
import { withoutDefaults } from "../component/component.ts"
import { createDefaultScope } from "../default/default.ts"
import { BrColorPickerView, ColorFormat } from "../color-picker-view/color-picker-view.ts"
import { BrPopover } from "../popover/popover.ts"
import './color-picker.css.ts'

/** Options for `BrColorPicker.open()`, specifying lazy mount container and placement overrides. */
export type BrColorPickerOpenOptions = BrPopoverOpenOptions

/**
 * Configuration options for `BrColorPicker`, extending `BrPopoverOptions` with
 * `BrColorPickerView` options (`value`, `format`, `alpha`, `swatches`, `eyedropper`,
 * `copyable`, `disabled`, `readOnly`, `onChange`, `viewParts`) and `onClose`.
 */
export type BrColorPickerOptions = Omit<BrPopoverOptions, 'children'>
	& Omit<
		BrColorPickerViewOptions,
		'parts' | 'style' | 'className' | 'id' | 'attributes' | 'events' | 'ref' | 'effect' | 'onCreate' | 'onRemove'
	>
	& {
		viewParts?: BrColorPickerViewParts
		onClose  ?: () => unknown
	}

/** Scoped default options inherited by descendant `BrColorPicker` instances via `BrColorPicker.Default`. */
export type BrColorPickerDefaultOptions = Pick<
	BrColorPickerOptions,
	| 'style'
	| 'mode'
	| 'position'
	| 'gap'
	| 'padding'
	| 'margin'
	| 'format'
	| 'alpha'
	| 'swatches'
	| 'eyedropper'
	| 'copyable'
	| 'disabled'
	| 'readOnly'
>

const DEFAULT_GAP = 4
const _colorPickerDefault: BrDefaultScope<BrColorPickerDefaultOptions> = createDefaultScope(
	'br:color-picker:default'
)

function _pickPopoverOptions(options: BrColorPickerOptions): BrPopoverOptions {
	return {
		id: options.id,
		className: options.className,
		attributes: options.attributes,
		style: options.style,
		events: options.events,
		ref: options.ref,
		effect: options.effect,
		mode: options.mode,
		open: options.open,
		role: options.role ?? BrPopover.Role.Dialog,
		ariaLabel: options.ariaLabel ?? 'Color picker',
		ariaLabelledBy: options.ariaLabelledBy,
		ariaDescribedBy: options.ariaDescribedBy,
		anchor: options.anchor,
		pointer: options.pointer,
		position: options.position ?? BrPopover.Position.CenterBottomToRight,
		gap: options.gap ?? DEFAULT_GAP,
		padding: options.padding,
		margin: options.margin,
	}
}

/**
 * Popover-backed color picker (`<div popover role="dialog">`) wrapping `BrColorPickerView`
 * with anchor/pointer placement and `BrColorPicker.open()` support.
 */
export class BrColorPicker extends BrPopover {
	#view          ?: BrColorPickerView
	#pickerOptions  : BrColorPickerOptions
	#subscribers    : (() => void)[] = []

	/** Creates a color picker popover with optional `BrColorPickerOptions`. */
	constructor(options: BrColorPickerOptions = {}) {
		super(_pickPopoverOptions(options), undefined, _colorPickerDefault.key)
		this.#pickerOptions = options
		super.onCreate((ref) => this.#onPickerCreate(ref))
		super.onRemove(() => this.#onPickerRemove())
	}

	protected override resolvePopoverOptions(
		options: BrPopoverOptions
	): BrPopoverOptions | undefined {
		const resolved = _colorPickerDefault.resolve(this.#pickerOptions)
		return {
			..._pickPopoverOptions(resolved ?? this.#pickerOptions),
			...options,
			role: options.role ?? BrPopover.Role.Dialog,
		}
	}

	/** Underlying `BrColorPickerView` instance when mounted. */
	public get view(): BrColorPickerView | undefined {
		return this.#view
	}

	/** Current formatted color string. */
	public get value(): string {
		if (this.#view) {
			return this.#view.value
		}

		const val = this.#pickerOptions.value
		return (val instanceof State ? val.value : val) ?? '#01427f'
	}

	/** Updates the color picker value and syncs any reactive `value` `State`. */
	public set value(next: string) {
		if (this.#view) {
			this.#view.value = next
			return
		}

		if (this.#pickerOptions.value instanceof State) {
			this.#pickerOptions.value.set(next)
		}
	}

	/** Current RGBA color channels when mounted. */
	public get rgba(): RgbColor | undefined {
		return this.#view?.rgba
	}

	/** Active color format (`'hex'`, `'rgb'`, or `'hsl'`). */
	public get format(): ColorFormat {
		if (this.#view) {
			return this.#view.format
		}

		const fmt = this.#pickerOptions.format
		return (fmt instanceof State ? fmt.value : fmt) ?? ColorFormat.Hex
	}

	/** Updates the active color format. */
	public set format(next: ColorFormat) {
		if (this.#view) {
			this.#view.format = next
			return
		}

		if (this.#pickerOptions.format instanceof State) {
			this.#pickerOptions.format.set(next)
		}
	}

	#onPickerCreate(ref: HTMLDivElement): void {
		const opt = _colorPickerDefault.resolve(this.#pickerOptions) ?? this.#pickerOptions
		ref.classList.add(BrColorPicker.Classes.ColorPicker)

		const view = withoutDefaults(() => new BrColorPickerView({
			value: opt.value,
			format: opt.format,
			alpha: opt.alpha,
			swatches: opt.swatches,
			eyedropper: opt.eyedropper,
			copyable: opt.copyable,
			disabled: opt.disabled,
			readOnly: opt.readOnly,
			onChange: opt.onChange,
			parts: opt.viewParts,
		}))
		this.#view = view
		ref.replaceChildren(view.element())

		const onToggle = (ev: Event) => {
			if ((ev as ToggleEvent).newState === 'closed') {
				opt.onClose?.()
			}
		}
		ref.addEventListener('toggle', onToggle)
		this.#subscribers.push(() => ref.removeEventListener('toggle', onToggle))
	}

	#onPickerRemove(): void {
		this.#subscribers.forEach(fn => fn())
		this.#subscribers.length = 0
		this.#view?.remove()
		this.#view = undefined
	}

	/**
	 * Mounts an unconnected `picker` to `options.container` (or `document.body`),
	 * opens it, waits for closing transitions, and unmounts it via `.remove()`.
	 */
	static override open(
		picker: BrColorPicker,
		options?: BrColorPickerOpenOptions
	): Promise<void> {
		return BrPopover.open(picker, options)
	}

	/** Scoped default provider propagating `BrColorPickerDefaultOptions`. */
	static Default: BrDefaultProvider<BrColorPickerDefaultOptions>	= _colorPickerDefault.Default

	/** CSS class names applied by `BrColorPicker`. */
	static Classes: {
		readonly Popover    : typeof BrPopover.Classes.Popover
		readonly ColorPicker: 'br:color-picker'
	} = {
		Popover    : BrPopover.Classes.Popover,
		ColorPicker: 'br:color-picker',
	} as const

	/** Supported color string formats. */
	static Format: typeof ColorFormat = ColorFormat

	/** Re-exported `BrPopover.Mode` constants. */
	static override Mode: typeof BrPopover.Mode = BrPopover.Mode

	/** Re-exported `BrPopover.Position` constants. */
	static override Position: typeof BrPopover.Position = BrPopover.Position
}
