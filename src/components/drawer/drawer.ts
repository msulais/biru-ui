import type { OptionalStateData } from "../../utils/state.ts"
import type { BrElementOptions } from "../element/element.ts"
import type { BrDefaultProvider, BrDefaultScope } from "../default/default.ts"
import { State } from "../../utils/state.ts"
import { isValidEnumValue } from "../../utils/enums.ts"
import { BrComponent } from "../component/component.ts"
import { createDefaultScope } from "../default/default.ts"
import { BrElement } from "../element/element.ts"
import {
	afterAnimations,
	manageChildren,
	renderChildren,
	resolveConfigContainer,
	syncChildren,
	type OptionalComponentChildren,
} from "../_utils.ts"
import './drawer.css.ts'

/** WAI-ARIA role value accepted by `BrDrawerOptions.role`. */
export type BrDrawerRole = (typeof BrDrawer.Role)[keyof typeof BrDrawer.Role]

/** Edge from which `BrDrawer` slides into the viewport. */
export type BrDrawerSide = (typeof BrDrawer.Side)[keyof typeof BrDrawer.Side]

/** Internal section element options accepted by `BrDrawerOptions.parts`. */
export type BrDrawerParts = {
	header ?: BrElementOptions<'header'>
	section?: BrElementOptions<'section'>
	footer ?: BrElementOptions<'footer'>
}

/** Options for `BrDrawer.open()`, specifying an optional mount `container`. */
export type BrDrawerOpenOptions = {
	container?: ParentNode
}

/**
 * Configuration options for `BrDrawer`, supporting `side` placement, optional
 * `header` and `footer` slots, reactive modal `open` state, `dismissible`
 * Escape/backdrop handling, ARIA attributes, and `parts` alongside `BrElementOptions<'dialog'>`.
 */
export type BrDrawerOptions = BrElementOptions<'dialog'> & {
	side           ?: OptionalStateData<BrDrawerSide>
	open           ?: OptionalStateData<boolean>
	dismissible    ?: OptionalStateData<boolean>
	role           ?: OptionalStateData<BrDrawerRole>
	ariaLabel      ?: OptionalStateData<string>
	ariaLabelledBy ?: OptionalStateData<string>
	ariaDescribedBy?: OptionalStateData<string>
	header         ?: OptionalComponentChildren
	footer         ?: OptionalComponentChildren
	parts          ?: BrDrawerParts
}

/** Scoped default options inherited by descendant `BrDrawer` instances via `BrDrawer.Default`. */
export type BrDrawerDefaultOptions = Pick<
	BrDrawerOptions,
	'style' | 'side' | 'dismissible' | 'role'
>

const _drawerDefault: BrDefaultScope<BrDrawerDefaultOptions> = createDefaultScope(
	'br:drawer:default'
)

function _isPointInsideRect(ev: MouseEvent, rect: DOMRect): boolean {
	return (
		ev.clientX >= rect.left
		&& ev.clientX <= rect.right
		&& ev.clientY >= rect.top
		&& ev.clientY <= rect.bottom
	)
}

/**
 * Reactive slide-over `<dialog>` drawer component opening via `showModal()`,
 * structured into optional `<header>`, scrollable `<section>`, and optional `<footer>` slots.
 */
export class BrDrawer extends BrElement<'dialog'> {
	#ref                  ?: HTMLDialogElement
	#ref_header_comp      ?: BrElement<'header'>
	#ref_body_comp        ?: BrElement<'section'>
	#ref_body_el          ?: HTMLElement
	#ref_footer_comp      ?: BrElement<'footer'>
	#options               : BrDrawerOptions
	#resolvedOptions      ?: BrDrawerOptions
	#children              : OptionalComponentChildren
	#ref_header            : BrComponent<any>[] = []
	#ref_children          : BrComponent<any>[] = []
	#ref_footer            : BrComponent<any>[] = []
	#subscribers           : (() => void)[] = []
	#headerChildSubscribers = new Map<number, () => void>()
	#childSubscribers       = new Map<number, () => void>()
	#footerChildSubscribers = new Map<number, () => void>()
	#wantOpen              = false
	#autoMounted           = false
	#openToken             = 0
	#openPromise          ?: Promise<string>
	#resolveOpen          ?: (returnValue: string) => void
	#pointerDownInside     = false

	/** Creates a slide-over drawer component with `BrDrawerOptions` and `children`. */
	constructor(options: BrDrawerOptions, children: OptionalComponentChildren) {
		super('dialog', options, undefined, _drawerDefault.key)
		this.#options = options
		this.#children = children
		super.onCreate((ref) => this.#onCreate(ref))
		super.onRemove(() => this.#onRemove())
	}

	/** Whether the drawer is currently open. */
	public get isOpen(): boolean {
		return this.#ref?.open ?? false
	}

	/** Return value passed to the most recent `close(returnValue)` call. */
	public get returnValue(): string {
		return this.#ref?.returnValue ?? ''
	}

	/** Resolved edge placement (`'left'`, `'right'`, `'top'`, or `'bottom'`). */
	public get side(): BrDrawerSide {
		const opt = this.#resolvedOptions ?? this.#options
		const raw = opt?.side
		const value = raw instanceof State ? raw.value : raw
		return isValidEnumValue(value, BrDrawer.Side)
			? value
			: BrDrawer.Side.Left
	}

	/** Opens the drawer modally via `showModal()`. */
	public show(): void {
		this.#wantOpen = true
		this.#applyOpen(true)
		if (this.#options?.open instanceof State) {
			this.#options.open.set(true)
		}
	}

	/** Closes the drawer via `close(returnValue)`. */
	public close(returnValue?: string): void {
		this.#wantOpen = false
		this.#applyOpen(false, returnValue)
		if (this.#options?.open instanceof State) {
			this.#options.open.set(false)
		}
	}

	/**
	 * Toggles the drawer open or closed (or sets it to `force`), returning the
	 * resulting open state.
	 */
	public toggle(force?: boolean): boolean {
		const next = force ?? !this.isOpen
		if (next) {
			this.show()
		}
		else {
			this.close()
		}

		return next
	}

	#isDismissible(): boolean {
		const opt = this.#resolvedOptions ?? this.#options
		const dismissible = opt?.dismissible
		return (dismissible instanceof State ? dismissible.value : dismissible) ?? true
	}

	#onCreate(ref: HTMLDialogElement): void {
		const opt = _drawerDefault.resolve(this.#options)
		this.#resolvedOptions = opt
		this.#ref = ref
		this.#pointerDownInside = false
		const bodyComp = new BrElement('section', opt?.parts?.section)
		this.#ref_body_comp = bodyComp
		this.#ref_body_el = bodyComp.element()
		this.#ref.classList.add(BrDrawer.Classes.Drawer)
		this.#ref.setAttribute('aria-modal', 'true')

		const onUpdate = () => this.#updateHTMLStructure()
		manageChildren(
			opt?.header,
			this.#ref_header,
			this.#subscribers,
			this.#headerChildSubscribers,
			onUpdate
		)
		manageChildren(
			this.#children,
			this.#ref_children,
			this.#subscribers,
			this.#childSubscribers,
			onUpdate
		)
		manageChildren(
			opt?.footer,
			this.#ref_footer,
			this.#subscribers,
			this.#footerChildSubscribers,
			onUpdate
		)

		const attrStates = [
			opt?.side,
			opt?.role,
			opt?.ariaLabel,
			opt?.ariaLabelledBy,
			opt?.ariaDescribedBy,
		]
		for (const prop of attrStates) {
			if (prop instanceof State) {
				const sb = prop.subscribe(() => this.#updateAttributes())
				this.#subscribers.push(sb)
			}
		}

		if (opt?.open instanceof State) {
			const sb = opt.open.subscribe((v) => {
				this.#wantOpen = v ?? false
				this.#applyOpen(this.#wantOpen)
			})
			this.#subscribers.push(sb)
		}

		const onClose = () => {
			this.#wantOpen = false
			this.#pointerDownInside = false
			if (this.#options?.open instanceof State) {
				this.#options.open.set(false)
			}
		}

		const onCancel = (ev: Event) => {
			if (!this.#isDismissible()) {
				ev.preventDefault()
			}
		}

		// Track drag starts inside the drawer so releasing on the backdrop does not close it
		const onPointerDown = (ev: PointerEvent) => {
			if (ev.target !== ref) {
				this.#pointerDownInside = true
				return
			}

			const rect = ref.getBoundingClientRect()
			this.#pointerDownInside = _isPointInsideRect(ev, rect)
		}

		const onClick = (ev: MouseEvent) => {
			const wasInside = this.#pointerDownInside
			this.#pointerDownInside = false
			if (wasInside || !this.#isDismissible() || ev.target !== ref) {
				return
			}

			// Ignore synthetic keyboard activation clicks at (0, 0)
			if (ev.detail === 0 && ev.clientX === 0 && ev.clientY === 0) {
				return
			}

			const rect = ref.getBoundingClientRect()
			if (!_isPointInsideRect(ev, rect)) {
				this.close('')
			}
		}

		ref.addEventListener('close', onClose)
		ref.addEventListener('cancel', onCancel)
		ref.addEventListener('pointerdown', onPointerDown)
		ref.addEventListener('click', onClick)
		this.#subscribers.push(() => ref.removeEventListener('close', onClose))
		this.#subscribers.push(() => ref.removeEventListener('cancel', onCancel))
		this.#subscribers.push(() => ref.removeEventListener('pointerdown', onPointerDown))
		this.#subscribers.push(() => ref.removeEventListener('click', onClick))

		this.#updateAttributes()
		this.#updateHTMLStructure()

		const openOpt = opt?.open
		const initialOpen = (openOpt instanceof State ? openOpt.value : openOpt) ?? false
		if (initialOpen || this.#wantOpen) {
			this.#wantOpen = true
			this.#applyOpen(true)
		}
	}

	#onRemove(): void {
		const ref = this.#ref
		const resolveOpen = this.#resolveOpen
		const headerComp = this.#ref_header_comp
		const bodyComp = this.#ref_body_comp
		const footerComp = this.#ref_footer_comp
		this.#ref = undefined
		this.#resolvedOptions = undefined
		this.#ref_header_comp = undefined
		this.#ref_body_comp = undefined
		this.#ref_body_el = undefined
		this.#ref_footer_comp = undefined
		this.#wantOpen = false
		this.#autoMounted = false
		this.#openPromise = undefined
		this.#resolveOpen = undefined
		this.#pointerDownInside = false

		// Detach listeners first so closing on teardown does not overwrite external open State
		this.#subscribers.forEach(fn => fn())
		this.#subscribers.length = 0

		if (ref?.open) {
			ref.close()
		}

		headerComp?.remove()
		bodyComp?.remove()
		footerComp?.remove()

		for (const refs of [this.#ref_header, this.#ref_children, this.#ref_footer]) {
			refs.forEach(v => v.remove())
			refs.length = 0
		}

		for (const subs of [
			this.#headerChildSubscribers,
			this.#childSubscribers,
			this.#footerChildSubscribers,
		]) {
			for (const fn of subs.values()) {
				fn()
			}
			subs.clear()
		}

		resolveOpen?.(ref?.returnValue ?? '')
	}

	#applyOpen(nextOpen: boolean, returnValue?: string): void {
		if (!this.#ref) {
			return
		}

		if (nextOpen) {
			if (this.#ref.open) {
				return
			}

			// Defer showModal until the caller appends the returned element to the DOM
			if (!this.#ref.isConnected) {
				queueMicrotask(() => {
					if (this.#ref?.isConnected && this.#wantOpen && !this.#ref.open) {
						this.#ref.showModal()
					}
				})
				return
			}

			this.#ref.showModal()
		}
		else {
			if (!this.#ref.open) {
				return
			}

			this.#ref.close(returnValue)
		}
	}

	#updateAttributes(): void {
		if (!this.#ref) {
			return
		}

		const opt = this.#resolvedOptions ?? this.#options

		this.#ref.setAttribute(BrDrawer.Attributes.Side, this.side)

		if (opt?.role !== undefined) {
			const role = opt.role
			const raw = role instanceof State ? role.value : role
			if (raw !== undefined && isValidEnumValue(raw, BrDrawer.Role)) {
				this.#ref.setAttribute('role', raw)
			}
			else {
				this.#ref.removeAttribute('role')
			}
		}

		const attrs: [string, OptionalStateData<string> | undefined][] = [
			['aria-label', opt?.ariaLabel],
			['aria-labelledby', opt?.ariaLabelledBy],
			['aria-describedby', opt?.ariaDescribedBy],
		]
		for (const [name, attr] of attrs) {
			if (attr === undefined) {
				continue
			}

			const value = (attr instanceof State ? attr.value : attr) ?? ''
			if (value === '') {
				this.#ref.removeAttribute(name)
			}
			else {
				this.#ref.setAttribute(name, value)
			}
		}
	}

	#syncOptionalSection<T extends 'header' | 'footer'>(
		tag: T,
		existing: BrElement<T> | undefined,
		partOpts: BrElementOptions<T> | undefined,
		refs: BrComponent<any>[],
		sections: Node[]
	): BrElement<T> | undefined {
		if (refs.length === 0) {
			existing?.remove()
			return undefined
		}

		const comp = existing ?? new BrElement(tag, partOpts)
		const el = comp.element()
		renderChildren(el, refs)
		sections.push(el)
		return comp
	}

	#updateHTMLStructure(): void {
		if (!this.#ref || !this.#ref_body_el) {
			return
		}

		const opt = this.#resolvedOptions ?? this.#options
		const sections: Node[] = []
		this.#ref_header_comp = this.#syncOptionalSection(
			'header',
			this.#ref_header_comp,
			opt?.parts?.header,
			this.#ref_header,
			sections
		)

		renderChildren(this.#ref_body_el, this.#ref_children)
		sections.push(this.#ref_body_el)

		this.#ref_footer_comp = this.#syncOptionalSection(
			'footer',
			this.#ref_footer_comp,
			opt?.parts?.footer,
			this.#ref_footer,
			sections
		)

		syncChildren(this.#ref, sections)
	}

	/**
	 * Mounts an unconnected `drawer` to `options.container` (or the active
	 * `BrConfig`, falling back to `document.body`), opens it via `showModal()`,
	 * waits for any closing transitions, unmounts it via `.remove()`, and
	 * resolves with `drawer.returnValue`. Pre-mounted drawers stay in DOM.
	 */
	static open(drawer: BrDrawer, options?: BrDrawerOpenOptions): Promise<string> {
		const el = drawer.element()
		if (drawer.#openPromise && drawer.isOpen) {
			return drawer.#openPromise
		}

		if (!el.isConnected) {
			const container = resolveConfigContainer(options?.container)
			if (container) {
				container.append(el)
				drawer.#autoMounted = true
			}
		}

		const token = ++drawer.#openToken
		const prevResolve = drawer.#resolveOpen

		drawer.#openPromise = new Promise<string>((resolve) => {
			drawer.#resolveOpen = resolve
			const onClosed = () => {
				el.removeEventListener('close', onClosed)
				const returnValue = el.returnValue
				afterAnimations(el, () => {
					if (drawer.#openToken !== token) {
						resolve(returnValue)
						return
					}

					drawer.#openPromise = undefined
					drawer.#resolveOpen = undefined
					if (drawer.#autoMounted && !drawer.isOpen && drawer.#ref === el) {
						drawer.remove()
					}
					resolve(returnValue)
				})
			}

			el.addEventListener('close', onClosed)
			drawer.#subscribers.push(() => el.removeEventListener('close', onClosed))
		})

		prevResolve?.(el.returnValue)
		drawer.show()
		return drawer.#openPromise
	}

	/** Scoped default provider propagating `BrDrawerDefaultOptions` to descendant `BrDrawer` components. */
	static Default: BrDefaultProvider<BrDrawerDefaultOptions> = _drawerDefault.Default

	/** Attribute names managed by `BrDrawer`. */
	static Attributes = {
		Side: 'br:side',
	} as const

	/** CSS class names applied by `BrDrawer`. */
	static Classes = {
		Drawer: 'br:drawer',
	} as const

	/** CSS custom properties used by `BrDrawer`. */
	static CSSVars = {
		Size: '--br-drawer-size',
	} as const

	/** Viewport edge presets for `BrDrawer`. */
	static Side = {
		Left  : 'left',
		Right : 'right',
		Top   : 'top',
		Bottom: 'bottom',
	} as const

	/** Standard WAI-ARIA roles for modal drawers. */
	static Role = {
		Dialog     : 'dialog',
		AlertDialog: 'alertdialog',
	} as const
}
