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
import './dialog.css.ts'

/** WAI-ARIA role value accepted by `BrDialogOptions.role`. */
export type BrDialogRole = (typeof BrDialog.Role)[keyof typeof BrDialog.Role]

/** Internal section element options accepted by `BrDialogOptions.parts`. */
export type BrDialogParts = {
	header ?: BrElementOptions<'header'>
	section?: BrElementOptions<'section'>
	footer ?: BrElementOptions<'footer'>
}

/** Options for `BrDialog.open()`, specifying an optional mount `container`. */
export type BrDialogOpenOptions = {
	container?: ParentNode
}

/**
 * Configuration options for `BrDialog`, supporting optional `header` and `footer`
 * slots, reactive modal `open` state, `dismissible` Escape handling, ARIA attributes,
 * and `parts` alongside `BrElementOptions<'dialog'>`.
 */
export type BrDialogOptions = BrElementOptions<'dialog'> & {
	open           ?: OptionalStateData<boolean>
	dismissible    ?: OptionalStateData<boolean>
	role           ?: OptionalStateData<BrDialogRole>
	ariaLabel      ?: OptionalStateData<string>
	ariaLabelledBy ?: OptionalStateData<string>
	ariaDescribedBy?: OptionalStateData<string>
	header         ?: OptionalComponentChildren
	footer         ?: OptionalComponentChildren
	parts          ?: BrDialogParts
}

/** Scoped default options inherited by descendant `BrDialog` instances via `BrDialog.Default`. */
export type BrDialogDefaultOptions = Pick<
	BrDialogOptions,
	'style' | 'dismissible' | 'role'
>

const _dialogDefault: BrDefaultScope<BrDialogDefaultOptions> = createDefaultScope(
	'br:dialog:default'
)

/**
 * Reactive modal `<dialog>` component opening via `showModal()`, structured into
 * optional `<header>`, scrollable `<section>`, and optional `<footer>` slots.
 */
export class BrDialog extends BrElement<'dialog'> {
	#ref                  ?: HTMLDialogElement
	#ref_header_comp      ?: BrElement<'header'>
	#ref_body_comp        ?: BrElement<'section'>
	#ref_body_el          ?: HTMLElement
	#ref_footer_comp      ?: BrElement<'footer'>
	#options               : BrDialogOptions
	#resolvedOptions      ?: BrDialogOptions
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

	/** Creates a modal dialog component with `BrDialogOptions` and `children`. */
	constructor(options: BrDialogOptions, children: OptionalComponentChildren) {
		super('dialog', options, undefined, _dialogDefault.key)
		this.#options = options
		this.#children = children
		super.onCreate((ref) => this.#onCreate(ref))
		super.onRemove(() => this.#onRemove())
	}

	/** Whether the dialog is currently open. */
	public get isOpen(): boolean {
		return this.#ref?.open ?? false
	}

	/** Return value passed to the most recent `close(returnValue)` call. */
	public get returnValue(): string {
		return this.#ref?.returnValue ?? ''
	}

	/** Opens the dialog modally via `showModal()`. */
	public show(): void {
		this.#wantOpen = true
		this.#applyOpen(true)
		if (this.#options?.open instanceof State) {
			this.#options.open.set(true)
		}
	}

	/** Closes the dialog via `close(returnValue)`. */
	public close(returnValue?: string): void {
		this.#wantOpen = false
		this.#applyOpen(false, returnValue)
		if (this.#options?.open instanceof State) {
			this.#options.open.set(false)
		}
	}

	#isDismissible(): boolean {
		const opt = this.#resolvedOptions ?? this.#options
		const dismissible = opt?.dismissible
		return (dismissible instanceof State ? dismissible.value : dismissible) ?? true
	}

	#onCreate(ref: HTMLDialogElement): void {
		const opt = _dialogDefault.resolve(this.#options)
		this.#resolvedOptions = opt
		this.#ref = ref
		const bodyComp = new BrElement('section', opt?.parts?.section)
		this.#ref_body_comp = bodyComp
		this.#ref_body_el = bodyComp.element()
		this.#ref.classList.add(BrDialog.Classes.Dialog)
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
			if (this.#options?.open instanceof State) {
				this.#options.open.set(false)
			}
		}

		const onCancel = (ev: Event) => {
			if (!this.#isDismissible()) {
				ev.preventDefault()
			}
		}

		ref.addEventListener('close', onClose)
		ref.addEventListener('cancel', onCancel)
		this.#subscribers.push(() => ref.removeEventListener('close', onClose))
		this.#subscribers.push(() => ref.removeEventListener('cancel', onCancel))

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

		// Detach listeners first so closing on teardown does not update external open State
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

		if (opt?.role !== undefined) {
			const role = opt.role
			const raw = role instanceof State ? role.value : role
			if (raw !== undefined && isValidEnumValue(raw, BrDialog.Role)) {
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
	 * Mounts an unconnected `dialog` to `options.container` (or the active
	 * `BrConfig`, falling back to `document.body`), opens it via `showModal()`,
	 * waits for any closing transitions, unmounts it via `.remove()`, and
	 * resolves with `dialog.returnValue`. Pre-mounted dialogs stay in DOM.
	 */
	static open(dialog: BrDialog, options?: BrDialogOpenOptions): Promise<string> {
		const el = dialog.element()
		if (dialog.#openPromise && dialog.isOpen) {
			return dialog.#openPromise
		}

		if (!el.isConnected) {
			const container = resolveConfigContainer(options?.container)
			if (container) {
				container.append(el)
				dialog.#autoMounted = true
			}
		}

		const token = ++dialog.#openToken
		const prevResolve = dialog.#resolveOpen

		dialog.#openPromise = new Promise<string>((resolve) => {
			dialog.#resolveOpen = resolve
			const onClosed = () => {
				el.removeEventListener('close', onClosed)
				const returnValue = el.returnValue
				afterAnimations(el, () => {
					if (dialog.#openToken !== token) {
						resolve(returnValue)
						return
					}

					dialog.#openPromise = undefined
					dialog.#resolveOpen = undefined
					if (dialog.#autoMounted && !dialog.isOpen && dialog.#ref === el) {
						dialog.remove()
					}
					resolve(returnValue)
				})
			}

			el.addEventListener('close', onClosed)
			dialog.#subscribers.push(() => el.removeEventListener('close', onClosed))
		})

		prevResolve?.(el.returnValue)
		dialog.show()
		return dialog.#openPromise
	}

	/** Scoped default provider propagating `BrDialogDefaultOptions` to descendant `BrDialog` components. */
	static Default: BrDefaultProvider<BrDialogDefaultOptions> = _dialogDefault.Default

	/** CSS class names applied by `BrDialog`. */
	static Classes = {
		Dialog: 'br:dialog'
	} as const

	/** Standard WAI-ARIA roles for modal dialogs. */
	static Role = {
		Dialog     : 'dialog',
		AlertDialog: 'alertdialog',
	} as const
}
