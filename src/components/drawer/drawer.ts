import type { OptionalStateData } from "../../utils/state.ts"
import type { DefaultsMap } from "../component/component.ts"
import type { BrElementOptions } from "../element/element.ts"
import type { BrDefaultProvider, BrDefaultScope } from "../default/default.ts"
import { State } from "../../utils/state.ts"
import { isValidEnumValue } from "../../utils/enums.ts"
import {
	BrComponent,
	currentDefaultsMap,
	withDefaultsMap,
} from "../component/component.ts"
import { createDefaultScope } from "../default/default.ts"
import { BrElement } from "../element/element.ts"
import {
	afterAnimations,
	clearRange,
	manageChildren,
	mountOverlayInConfig,
	notifyBeforeOverlayOpen,
	renderChildren,
	syncChildren,
	syncRange,
	trackOpenModal,
	untrackOpenModal,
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
 * Lazy, comment-anchored slide-over `<dialog>` drawer component opening via `showModal()`,
 * structured into optional `<header>`, scrollable `<section>`, and optional `<footer>` slots.
 * Renders only comment markers while closed and mounts its `<dialog>` subtree on open,
 * inheriting the enclosing `DefaultsMap` and `BrContext` from its position in the tree.
 */
export class BrDrawer extends BrComponent<DocumentFragment> {
	#start                ?: Comment
	#end                  ?: Comment
	#capturedDefaults      : DefaultsMap = currentDefaultsMap()
	#hostSubscribers       : (() => void)[] = []
	#drawerComp           ?: BrElement<'dialog'>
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
	#openToken             = 0
	#returnValue           = ''
	#openPromise          ?: Promise<string>
	#resolveOpen          ?: (returnValue: string) => void
	#pointerDownInside     = false
	#autoUnmountOverlay   ?: () => void

	/** Creates a lazy slide-over drawer component with `BrDrawerOptions` and `children`. */
	constructor(options: BrDrawerOptions, children: OptionalComponentChildren) {
		super(() => document.createDocumentFragment())
		this.#options = options
		this.#children = children
		super.onCreate((ref) => this.#onHostCreate(ref))
		super.onRemove(() => this.#onHostRemove())
	}

	/** Opening `Comment` boundary marker when mounted, or `undefined` when removed. */
	public get startMarker(): Comment | undefined {
		return this.#start
	}

	/** Closing `Comment` boundary marker when mounted, or `undefined` when removed. */
	public get endMarker(): Comment | undefined {
		return this.#end
	}

	/** Active `<dialog>` DOM element while open, or `undefined` when closed. */
	public get drawerElement(): HTMLDialogElement | undefined {
		return this.#ref
	}

	/** Whether the drawer is currently open. */
	public get isOpen(): boolean {
		return this.#ref?.open ?? false
	}

	/** Return value passed to the most recent `close(returnValue)` call. */
	public get returnValue(): string {
		return this.#ref?.returnValue ?? this.#returnValue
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

	/**
	 * Opens the drawer modally via `showModal()`, mounting its `<dialog>` and children
	 * inside the tree's captured defaults scope, and resolves with `returnValue` after
	 * closing animations finish and the drawer unmounts.
	 */
	public open(): Promise<string> {
		if (this.#openPromise && (this.isOpen || this.#wantOpen)) {
			return this.#openPromise
		}

		const token = ++this.#openToken
		const prevResolve = this.#resolveOpen
		this.#openPromise = new Promise<string>((resolve) => {
			this.#resolveOpen = resolve
		})
		prevResolve?.(this.#returnValue)

		this.#wantOpen = true
		notifyBeforeOverlayOpen()
		if (this.#start && this.#end) {
			this.#mountAndShow(token)
		}
		else {
			const autoUnmount = mountOverlayInConfig(this, this.#capturedDefaults)
			if (autoUnmount) {
				this.#autoUnmountOverlay = autoUnmount
				if (this.#ref && this.#ref.isConnected && !this.#ref.open && this.#wantOpen) {
					this.#ref.showModal()
					trackOpenModal(this.#ref)
				}
			}
		}

		if (this.#options?.open instanceof State) {
			this.#options.open.set(true)
		}

		return this.#openPromise
	}

	/** Closes the drawer via `close(returnValue)` and tears down its DOM after exit animations. */
	public close(returnValue?: string): void {
		this.#wantOpen = false
		this.#closeActive(returnValue)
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
			void this.open()
		}
		else {
			this.close()
		}

		return next
	}

	/**
	 * Returns `[startMarker, endMarker]` when closed, or `[startMarker, drawerEl, endMarker]`
	 * when open.
	 */
	public override nodes(): Node[] {
		this.element()
		if (!this.#start || !this.#end) {
			return []
		}

		return this.#ref
			? [this.#start, this.#ref, this.#end]
			: [this.#start, this.#end]
	}

	#isDismissible(): boolean {
		const opt = this.#resolvedOptions ?? this.#options
		const dismissible = opt?.dismissible
		return (dismissible instanceof State ? dismissible.value : dismissible) ?? true
	}

	#onHostCreate(ref: DocumentFragment): void {
		this.#capturedDefaults = currentDefaultsMap()
		this.#start = document.createComment('br:drawer')
		this.#end = document.createComment('/br:drawer')
		ref.append(this.#start, this.#end)

		if (this.#options?.open instanceof State) {
			const sb = this.#options.open.subscribe((v) => {
				const next = v ?? false
				if (next === this.#wantOpen && (next ? Boolean(this.#ref) : !this.#ref)) {
					return
				}

				if (next) {
					this.#wantOpen = true
					this.#mountAndShow(++this.#openToken)
				}
				else {
					this.#wantOpen = false
					this.#closeActive()
				}
			})
			this.#hostSubscribers.push(sb)
		}

		const openOpt = this.#options?.open
		const initialOpen = (openOpt instanceof State ? openOpt.value : openOpt) ?? false
		if (initialOpen || this.#wantOpen) {
			this.#wantOpen = true
			const token = this.#openToken || ++this.#openToken
			this.#mountAndShow(token)
		}
	}

	#onHostRemove(): void {
		const resolveOpen = this.#resolveOpen
		const autoUnmount = this.#autoUnmountOverlay
		this.#openToken += 1
		this.#wantOpen = false
		this.#openPromise = undefined
		this.#resolveOpen = undefined
		this.#autoUnmountOverlay = undefined

		this.#hostSubscribers.forEach(fn => fn())
		this.#hostSubscribers.length = 0

		this.#unmountDrawer()
		clearRange(this.#start, this.#end)
		this.#start?.remove()
		this.#end?.remove()
		this.#start = undefined
		this.#end = undefined

		autoUnmount?.()
		resolveOpen?.(this.#returnValue)
	}

	#mountAndShow(token: number): void {
		if (!this.#start || !this.#end) {
			return
		}

		if (this.#ref) {
			if (this.#ref.open) {
				return
			}

			this.#unmountDrawer()
		}

		const ref = withDefaultsMap(this.#capturedDefaults, () => this.#mountDrawer(token))
		if (!ref) {
			return
		}

		if (this.#start.parentNode) {
			syncRange(this.#start, this.#end, [ref])
		}

		if (!ref.isConnected) {
			queueMicrotask(() => {
				if (
					this.#ref === ref
					&& this.#openToken === token
					&& this.#wantOpen
					&& ref.isConnected
					&& !ref.open
				) {
					ref.showModal()
					trackOpenModal(ref)
				}
			})
			return
		}

		ref.showModal()
		trackOpenModal(ref)
	}

	#mountDrawer(token: number): HTMLDialogElement {
		const opt = _drawerDefault.resolve(this.#options)
		this.#resolvedOptions = opt
		this.#pointerDownInside = false

		const drawerComp = new BrElement('dialog', this.#options, undefined, _drawerDefault.key)
		this.#drawerComp = drawerComp
		const ref = drawerComp.element()
		this.#ref = ref

		const bodyComp = new BrElement('section', opt?.parts?.section)
		this.#ref_body_comp = bodyComp
		this.#ref_body_el = bodyComp.element()
		ref.classList.add(BrDrawer.Classes.Drawer)
		ref.setAttribute('aria-modal', 'true')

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

		const onClose = () => {
			untrackOpenModal(ref)
			this.#returnValue = ref.returnValue
			this.#wantOpen = false
			this.#pointerDownInside = false
			if (this.#options?.open instanceof State) {
				this.#options.open.set(false)
			}

			afterAnimations(ref, () => {
				if (this.#openToken !== token || this.#ref !== ref || this.#wantOpen) {
					return
				}

				const resolveOpen = this.#resolveOpen
				const autoUnmount = this.#autoUnmountOverlay
				this.#openPromise = undefined
				this.#resolveOpen = undefined
				this.#autoUnmountOverlay = undefined
				this.#unmountDrawer()
				autoUnmount?.()
				resolveOpen?.(this.#returnValue)
			})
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
		return ref
	}

	#closeActive(returnValue?: string): void {
		const ref = this.#ref
		if (!ref) {
			if (returnValue !== undefined) {
				this.#returnValue = returnValue
			}

			const resolveOpen = this.#resolveOpen
			this.#openPromise = undefined
			this.#resolveOpen = undefined
			resolveOpen?.(this.#returnValue)
			return
		}

		if (ref.open) {
			ref.close(returnValue)
			return
		}

		this.#returnValue = returnValue ?? ref.returnValue ?? ''
		const resolveOpen = this.#resolveOpen
		const autoUnmount = this.#autoUnmountOverlay
		this.#openPromise = undefined
		this.#resolveOpen = undefined
		this.#autoUnmountOverlay = undefined
		this.#unmountDrawer()
		autoUnmount?.()
		resolveOpen?.(this.#returnValue)
	}

	#unmountDrawer(): void {
		const ref = this.#ref
		const drawerComp = this.#drawerComp
		const headerComp = this.#ref_header_comp
		const bodyComp = this.#ref_body_comp
		const footerComp = this.#ref_footer_comp

		this.#ref = undefined
		this.#drawerComp = undefined
		this.#resolvedOptions = undefined
		this.#ref_header_comp = undefined
		this.#ref_body_comp = undefined
		this.#ref_body_el = undefined
		this.#ref_footer_comp = undefined
		this.#pointerDownInside = false

		// Detach listeners first so closing on teardown does not overwrite external open State
		this.#subscribers.forEach(fn => fn())
		this.#subscribers.length = 0

		if (ref) {
			untrackOpenModal(ref)
			if (ref.open) {
				ref.close()
			}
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

		drawerComp?.remove()
		if (this.#start?.parentNode && this.#end?.parentNode) {
			clearRange(this.#start, this.#end)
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
