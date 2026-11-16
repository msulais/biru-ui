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
