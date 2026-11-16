import { State, type StateData } from "../utils/state"

/** Base configuration options for `BrComponent`, combining an optional `CSSStyleSheet` to adopt and DOM event handlers. */
export type ComponentArgs = { style?: CSSStyleSheet } & {
	[K in keyof GlobalEventHandlersEventMap as `on${K}`]?: (ev: GlobalEventHandlersEventMap[K]) => unknown
}

/**
 * Base lazy DOM component wrapper.
 * Manages deferred element instantiation, Constructable Stylesheet (`CSSStyleSheet`) adoption,
 * declarative `on*` event listener binding/cleanup, and `onCreate`/`onRemove` lifecycle hooks.
 */
export class BrComponent<T extends Element | Text | Comment = Element> {
	#element: () => T
	#args: ComponentArgs | undefined
	#ref: T | undefined
	#onCreateListeners = new Set<(v: T) => unknown>()
	#onDeleteListeners = new Set<() => unknown>()
	#cleanups: (() => void)[] = []

	/** Creates a component wrapping a lazy DOM node `element` factory and optional `args`. */
	constructor(element: () => T, args?: ComponentArgs) {
		this.#element = element
		this.#args = args
	}

	/** Registers a callback to run with the created DOM node when `element()` instantiates it, returning an unsubscribe function. */
	public onCreate(fn: (v: T) => unknown): () => ReturnType<Set<any>['delete']> {
		this.#onCreateListeners.add(fn)
		return () => this.#onCreateListeners.delete(fn)
	}

	/** Registers a callback to run when `remove()` tears down the component, returning an unsubscribe function. */
	public onRemove(fn: () => unknown): () => ReturnType<Set<any>['delete']> {
		this.#onDeleteListeners.add(fn)
		return () => this.#onDeleteListeners.delete(fn)
	}

	/**
	 * Returns the underlying DOM node, creating it on first call.
	 * Adopts `args.style` onto `document.adoptedStyleSheets`, binds `on*` event listeners,
	 * and triggers `onCreate` hooks. Subsequent calls return the cached instance until `remove()`.
	 */
	public element(): T {
		if (this.#ref) {
			return this.#ref
		}

		this.#ref = this.#element()

		const style = this.#args?.style
		if (style && !document.adoptedStyleSheets.includes(style)) {
			document.adoptedStyleSheets.push(style)
		}

		for (const [key, value] of Object.entries(this.#args ?? {})) {
			if (key.startsWith('on') && typeof value === 'function') {
				const eventName = key.slice(2)
				const handler = value as EventListener
				const ref = this.#ref
				ref.addEventListener(eventName, handler)
				this.#cleanups.push(() => ref.removeEventListener(eventName, handler))
			}
		}

		for (const listener of this.#onCreateListeners) {
			listener(this.#ref)
		}

		return this.#ref
	}

	/** Detaches the DOM node, removes all bound event listeners, clears `#ref`, and invokes `onRemove` hooks. */
	public remove(): void {
		this.#ref?.remove()
		this.#ref = undefined
		this.#cleanups.forEach(fn => fn())
		this.#cleanups.length = 0
		for (const listener of this.#onDeleteListeners) {
			listener()
		}
	}
}

/**
 * Reactive `<i class="br-icon">` component that renders an icon name or numeric code
 * from a static or `State`-wrapped `StateData<number | string>` source.
 */
export class BrIcon extends BrComponent<HTMLElement> {
	#icon: StateData<number | string>
	#unsubscribe?: () => void

	/** Creates an icon component bound to `icon` and optional `ComponentArgs`. */
	constructor(icon: StateData<number | string>, args?: ComponentArgs) {
		super(() => document.createElement('i'), args)
		this.#icon = icon
		super.onCreate(ref => this._onCreate(ref))
		super.onRemove(() => this._onRemove())
	}

	private _onCreate(ref: HTMLElement): void {
		ref.className = 'br-icon'
		const applyIcon = (v: number | string) => {
			ref.dataset.icon = String(v)
			ref.textContent = typeof v === 'string' ? v : ''
		}

		if (this.#icon instanceof State) {
			applyIcon(this.#icon.value)
			this.#unsubscribe = this.#icon.subscribe(applyIcon)
		}
		else {
			applyIcon(this.#icon)
		}
	}

	private _onRemove(): void {
		this.#unsubscribe?.()
		this.#unsubscribe = undefined
	}
}

/** Visual style variants supported by `BrButton`, derived from `BrButton.Variant`. */
export type BrButtonVariant = (typeof BrButton.Variant)[keyof typeof BrButton.Variant]

/** Size presets supported by `BrButton`, derived from `BrButton.Size`. */
export type BrButtonSize = (typeof BrButton.Size)[keyof typeof BrButton.Size]

/** Configuration options for `BrButton`, supporting static or reactive `StateData` values alongside `ComponentArgs`. */
export type BrButtonOptions = ComponentArgs & {
	variant     ?: StateData<BrButtonVariant | BrButtonVariant[] | undefined>
	size        ?: StateData<BrButtonSize | undefined>
	leadingIcon ?: StateData<BrIcon | undefined>
	trailingIcon?: StateData<BrIcon | undefined>
}

/**
 * Reactive `<button>` component supporting static or reactive text labels,
 * visual variant(s), size presets, and optional leading/trailing `BrIcon` elements.
 */
export class BrButton extends BrComponent<HTMLButtonElement> {
	#ref             ?: HTMLButtonElement
	#ref_labelNode   ?: Text
	#ref_leadingIcon ?: BrIcon
	#ref_trailingIcon?: BrIcon
	#options         ?: BrButtonOptions
	#label            : StateData<string>
	#subscribers      : (() => void)[] = []

	static #defaultStyle = new CSSStyleSheet()
	static {
		BrButton.#defaultStyle.replaceSync(`
		.br-btn {
			display: inline-flex;
			align-items: center;
			justify-content: center;
			gap: 0.5em;
			border: 1px solid transparent;
			border-radius: 8px;
			font-family: inherit;
			font-weight: 500;
			line-height: 1;
			cursor: pointer;
			transition: background-color 150ms ease, border-color 150ms ease, opacity 150ms ease, transform 100ms ease;
		}
		.br-btn:active:not(:disabled) {
			transform: scale(0.98);
		}
		.br-btn:disabled {
			opacity: 0.5;
			cursor: not-allowed;
		}
		.br-btn--small {
			padding: 6px 12px;
			font-size: 0.8125rem;
		}
		.br-btn--medium {
			padding: 8px 16px;
			font-size: 0.9375rem;
		}
		.br-btn--large {
			padding: 12px 22px;
			font-size: 1.0625rem;
		}
		.br-btn--filled {
			background-color: #1f2937;
			color: #ffffff;
		}
		.br-btn--filled:hover:not(:disabled) {
			background-color: #374151;
		}
		.br-btn--tonal {
			background-color: #e5e7eb;
			color: #111827;
		}
		.br-btn--tonal:hover:not(:disabled) {
			background-color: #d1d5db;
		}
		.br-btn--colored {
			background-color: #2563eb;
			color: #ffffff;
		}
		.br-btn--colored:hover:not(:disabled) {
			background-color: #1d4ed8;
		}
		.br-btn--transparent {
			background-color: transparent;
			color: #1f2937;
		}
		.br-btn--transparent:hover:not(:disabled) {
			background-color: rgba(0, 0, 0, 0.06);
		}
		.br-btn--outlined {
			background-color: transparent;
			border-color: #d1d5db;
			color: #1f2937;
		}
		.br-btn--outlined:hover:not(:disabled) {
			background-color: rgba(0, 0, 0, 0.04);
		}
	`)
	}

	static #variantClassMap: Record<BrButtonVariant, string> = {
		1: 'br-btn--filled',
		2: 'br-btn--tonal',
		3: 'br-btn--colored',
		4: 'br-btn--transparent',
		5: 'br-btn--outlined',
	}

	static #sizeClassMap: Record<BrButtonSize, string> = {
		1: 'br-btn--small',
		2: 'br-btn--medium',
		3: 'br-btn--large',
	} as const

	static #managedClasses = [
		'br-btn',
		...Object.values(BrButton.#variantClassMap),
		...Object.values(BrButton.#sizeClassMap),
	]

	/** Creates a button component with a static or reactive `label` and optional `BrButtonOptions`. */
	constructor(label: StateData<string>, options?: BrButtonOptions) {
		super(() => document.createElement('button'), options)
		this.#label = label
		this.#options = options
		super.onCreate(ref => this._onCreate(ref))
		super.onRemove(() => this._onRemove())
	}

	private _onCreate(ref: HTMLButtonElement): void {
		const opt = this.#options
		this.#ref = ref
		if (!document.adoptedStyleSheets.includes(BrButton.#defaultStyle)) {
			document.adoptedStyleSheets.push(BrButton.#defaultStyle)
		}

		LABEL_NODE: {
			const label = this.#label
			this.#ref_labelNode = document.createTextNode(label instanceof State ? label.value : label)
			if (!(label instanceof State)) {
				break LABEL_NODE
			}

			const sb = label.subscribe(v =>
				this.#ref_labelNode && (this.#ref_labelNode.nodeValue = v)
			)
			this.#subscribers.push(sb)
		}

		LEADING_ICON: {
			const icon = opt?.leadingIcon
			if (icon instanceof State) {
				this.#ref_leadingIcon = icon.value
				const sb = icon.subscribe(v => {
					if (this.#ref_leadingIcon !== v) {
						this.#ref_leadingIcon?.remove()
						this.#ref_leadingIcon = v
						this._updateHTMLStructure()
					}
				})

				this.#subscribers.push(sb)
			}
			else if (icon !== undefined) {
				this.#ref_leadingIcon = icon
			}

			break LEADING_ICON
		}

		TRAILING_ICON: {
			const icon = opt?.trailingIcon
			if (icon instanceof State) {
				this.#ref_trailingIcon = icon.value
				const sb = icon.subscribe(v => {
					if (this.#ref_trailingIcon !== v) {
						this.#ref_trailingIcon?.remove()
						this.#ref_trailingIcon = v
						this._updateHTMLStructure()
					}
				})

				this.#subscribers.push(sb)
			}
			else if (icon !== undefined) {
				this.#ref_trailingIcon = icon
			}

			break TRAILING_ICON
		}

		VARIANT_AND_SIZE: {
			if (opt?.variant instanceof State) {
				this.#subscribers.push(opt.variant.subscribe(() => this._updateClasses()))
			}
			if (opt?.size instanceof State) {
				this.#subscribers.push(opt.size.subscribe(() => this._updateClasses()))
			}
			break VARIANT_AND_SIZE
		}

		this._updateClasses()
		this._updateHTMLStructure()
	}

	private _onRemove(): void {
		this.#ref = undefined
		this.#ref_labelNode   ?.remove()
		this.#ref_leadingIcon ?.remove()
		this.#ref_trailingIcon?.remove()
		this.#ref_labelNode    = undefined
		this.#ref_leadingIcon  = undefined
		this.#ref_trailingIcon = undefined
		this.#subscribers.forEach(fn => fn())
		this.#subscribers.length = 0
	}

	private _updateClasses(): void {
		if (!this.#ref) {
			return
		}

		const variantOpt = this.#options?.variant
		const variantVal = variantOpt instanceof State ? variantOpt.value : variantOpt
		const variants = variantVal === undefined
			? [BrButton.Variant.Filled]
			: Array.isArray(variantVal)
				? variantVal
				: [variantVal]

		const sizeOpt = this.#options?.size
		const sizeVal = (sizeOpt instanceof State ? sizeOpt.value : sizeOpt) ?? BrButton.Size.Medium

		const classes: string[] = ['br-btn']
		for (const v of variants) {
			const cls = BrButton.#variantClassMap[v]
			if (cls) {
				classes.push(cls)
			}
		}

		const sizeCls = BrButton.#sizeClassMap[sizeVal]
		if (sizeCls) {
			classes.push(sizeCls)
		}

		this.#ref.classList.remove(...BrButton.#managedClasses)
		this.#ref.classList.add(...classes)
	}

	private _updateHTMLStructure(): void {
		if (!this.#ref) {
			return
		}

		const children: Node[] = []
		if (this.#ref_leadingIcon) {
			children.push(this.#ref_leadingIcon.element())
		}
		if (this.#ref_labelNode) {
			children.push(this.#ref_labelNode)
		}
		if (this.#ref_trailingIcon) {
			children.push(this.#ref_trailingIcon.element())
		}
		this.#ref.replaceChildren(...children)
	}

	/** Available button style variants (`Filled`, `Tonal`, `Colored`, `Transparent`, `Outlined`). */
	static Variant = {
		Filled     : 1,
		Tonal      : 2,
		Colored    : 3,
		Transparent: 4,
		Outlined   : 5
	} as const

	/** Available button size presets (`Small`, `Medium`, `Large`). */
	static Size = {
		Small : 1,
		Medium: 2,
		Large : 3
	} as const
}
