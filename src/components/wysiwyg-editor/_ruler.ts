import type { Locale } from "../../locales/types.ts"
import type { BrWysiwygBlockIndentPayload } from "./_commands.ts"
import { State } from "../../utils/state.ts"
import { BrElement } from "../element/element.ts"
import { BrTooltip } from "../tooltip/tooltip.ts"
import { withoutDefaults } from "../component/component.ts"

const MIN_CONTENT_WIDTH_PX = 120
const SNAP_STEP_PX = 4
const KEYBOARD_STEP_PX = 8
const KEYBOARD_LARGE_STEP_PX = 24
const MAJOR_TICK_PX = 96

type _RulerHandleKind = 'firstLine' | 'hanging' | 'left' | 'right'

/** Host callbacks and reactive state passed to `buildMarginRuler`. */
export type RulerHost = {
	labels         : State<Locale['wysiwygEditor']>
	marginLeft     : State<number>
	marginRight    : State<number>
	textIndent     : State<number>
	boundsLeft     : State<number>
	boundsRight    : State<number>
	disabled       : State<boolean>
	readOnly       : State<boolean>
	onDragStart    : () => void
	onIndentPreview: (patch: BrWysiwygBlockIndentPayload) => void
	onIndentCommit : (patch: BrWysiwygBlockIndentPayload) => void
	onDragGuide    : (xPx: number | null) => void
}

/** Handles returned by `buildMarginRuler`. */
export type BuiltRuler = {
	element     : BrElement<'div'>
	refresh     : () => void
	getTrackRect: () => DOMRect | null
	cleanup     : () => void
}

function _snap(value: number, step: number): number {
	return Math.round(value / step) * step
}

/**
 * Builds an interactive MS Word-style top horizontal ruler with:
 * - Top downward triangle: First-line indent (`text-indent`)
 * - Middle upward triangle: Hanging / continuation-line indent (`margin-left`, keeping first line fixed)
 * - Bottom rectangle: Left indent (moves both `margin-left` and first-line indent together)
 * - Right upward triangle: Right margin (`margin-right`)
 */
export function buildMarginRuler(host: RulerHost): BuiltRuler {
	let trackEl: HTMLDivElement | undefined
	let dragCleanup: (() => void) | undefined
	const trackWidth = new State(640)
	const draggingKind = new State<_RulerHandleKind | null>(null)
	const interactiveDisabled = State.computed(
		() => host.disabled.value || host.readOnly.value
	)

	const firstLinePos = State.computed(() =>
		Math.max(0, host.marginLeft.value + host.textIndent.value)
	)

	const measureTrack = () => {
		if (!trackEl) {
			return
		}

		const w = trackEl.getBoundingClientRect?.().width || trackEl.clientWidth || 0
		if (w > 0 && Math.abs(w - trackWidth.value) > 1) {
			trackWidth.set(Math.round(w))
		}
	}

	const currentTrackWidth = (): number => {
		return trackEl?.getBoundingClientRect?.().width || trackWidth.value
	}

	const activeWidth = (): number => {
		return Math.max(40, currentTrackWidth() - host.boundsLeft.value - host.boundsRight.value)
	}

	const minContentWidth = (): number => {
		const aw = activeWidth()
		return Math.min(MIN_CONTENT_WIDTH_PX, Math.max(24, Math.floor(aw * 0.35)))
	}

	const maxLeftEdge = (): number => {
		return Math.max(0, Math.floor(activeWidth() - host.marginRight.value - minContentWidth()))
	}

	const maxRightEdge = (): number => {
		const leftOccupied = Math.max(host.marginLeft.value, firstLinePos.value)
		return Math.max(0, Math.floor(activeWidth() - leftOccupied - minContentWidth()))
	}

	const computePatch = (
		kind: _RulerHandleKind,
		targetPx: number,
		anchorFirstLineX: number,
		anchorTextIndent: number,
		snapStep: number
	): { patch: BrWysiwygBlockIndentPayload, guideX: number } => {
		const snapped = snapStep > 1 ? _snap(targetPx, snapStep) : Math.round(targetPx)
		const w = currentTrackWidth()
		const bLeft = host.boundsLeft.value
		const bRight = host.boundsRight.value

		if (kind === 'firstLine') {
			const maxX = maxLeftEdge()
			const x = Math.max(0, Math.min(maxX, snapped))
			return {
				patch: { textIndent: x - host.marginLeft.value },
				guideX: bLeft + x,
			}
		}

		if (kind === 'hanging') {
			const maxX = maxLeftEdge()
			const x = Math.max(0, Math.min(maxX, snapped))
			return {
				patch: {
					marginLeft: x,
					textIndent: anchorFirstLineX - x,
				},
				guideX: bLeft + x,
			}
		}

		if (kind === 'left') {
			const minLeft = Math.max(0, -anchorTextIndent)
			const maxLeft = Math.max(minLeft, maxLeftEdge() - Math.max(0, anchorTextIndent))
			const x = Math.max(minLeft, Math.min(maxLeft, snapped))
			return {
				patch: {
					marginLeft: x,
					textIndent: anchorTextIndent,
				},
				guideX: bLeft + x,
			}
		}

		// Right margin handle
		const maxRight = maxRightEdge()
		const mr = Math.max(0, Math.min(maxRight, snapped))
		return {
			patch: { marginRight: mr },
			guideX: Math.max(0, w - bRight - mr),
		}
	}

	const startDrag = (kind: _RulerHandleKind, ev: PointerEvent) => {
		if (interactiveDisabled.value || !trackEl || ev.button !== 0) {
			return
		}

		ev.preventDefault()
		measureTrack()
		host.onDragStart()
		draggingKind.set(kind)

		const handleEl = ev.currentTarget as HTMLElement | null
		try {
			handleEl?.setPointerCapture?.(ev.pointerId)
		}
		catch {
			// Ignore capture errors in synthetic events
		}

		const anchorFirstLineX = Math.max(0, host.marginLeft.value + host.textIndent.value)
		const anchorTextIndent = host.textIndent.value
		let latestPatch: BrWysiwygBlockIndentPayload = {}

		const updateFromClientX = (clientX: number, fine: boolean) => {
			if (!trackEl) {
				return
			}

			const rect = trackEl.getBoundingClientRect()
			const raw = kind === 'right'
				? (rect.right - host.boundsRight.value) - clientX
				: clientX - (rect.left + host.boundsLeft.value)
			const { patch, guideX } = computePatch(
				kind,
				raw,
				anchorFirstLineX,
				anchorTextIndent,
				fine ? 1 : SNAP_STEP_PX
			)
			latestPatch = patch
			host.onIndentPreview(patch)
			host.onDragGuide(guideX)
		}

		updateFromClientX(ev.clientX, ev.shiftKey)

		const onMove = (moveEv: PointerEvent) => {
			updateFromClientX(moveEv.clientX, moveEv.shiftKey)
		}

		const finish = () => {
			draggingKind.set(null)
			host.onDragGuide(null)
			document.removeEventListener('pointermove', onMove)
			document.removeEventListener('pointerup', finish)
			document.removeEventListener('pointercancel', finish)
			dragCleanup = undefined
			host.onIndentCommit(latestPatch)
		}

		document.addEventListener('pointermove', onMove)
		document.addEventListener('pointerup', finish)
		document.addEventListener('pointercancel', finish)
		dragCleanup = finish
	}

	const resetHandle = (kind: _RulerHandleKind) => {
		host.onDragStart()
		if (kind === 'firstLine') {
			host.onIndentCommit({ textIndent: 0 })
		}
		else if (kind === 'hanging') {
			const curFirstX = Math.max(0, host.marginLeft.value + host.textIndent.value)
			host.onIndentCommit({ marginLeft: 0, textIndent: curFirstX })
		}
		else if (kind === 'left') {
			host.onIndentCommit({
				marginLeft: 0,
				textIndent: Math.max(0, host.textIndent.value),
			})
		}
		else {
			host.onIndentCommit({ marginRight: 0 })
		}
	}

	const handleKeyDown = (kind: _RulerHandleKind, ev: KeyboardEvent) => {
		if (interactiveDisabled.value) {
			return
		}

		if (ev.key === 'Home') {
			ev.preventDefault()
			resetHandle(kind)
			return
		}

		const step = ev.shiftKey ? KEYBOARD_LARGE_STEP_PX : KEYBOARD_STEP_PX
		let delta = 0
		if (ev.key === 'ArrowRight') {
			delta = kind === 'right' ? -step : step
		}
		else if (ev.key === 'ArrowLeft') {
			delta = kind === 'right' ? step : -step
		}
		else {
			return
		}

		ev.preventDefault()
		host.onDragStart()
		const anchorFirstLineX = Math.max(0, host.marginLeft.value + host.textIndent.value)
		const anchorTextIndent = host.textIndent.value
		const currentPos = kind === 'firstLine'
			? anchorFirstLineX
			: kind === 'right'
				? host.marginRight.value
				: host.marginLeft.value
		const { patch } = computePatch(
			kind,
			currentPos + delta,
			anchorFirstLineX,
			anchorTextIndent,
			1
		)
		host.onIndentCommit(patch)
	}

	const makeHandle = (
		kind: _RulerHandleKind,
		label: State<string>,
		posState: State<number>,
		valueTextState: State<string>,
		maxState: State<number>
	) => {
		const isRight = kind === 'right'
		const tipText = State.computed(() => `${label.value}: ${valueTextState.value}`)

		return new BrTooltip({
			content: tipText,
			target: BrTooltip.Target.Anchor,
			position: BrTooltip.Position.CenterBottom,
			gap: 6,
		}, [
			new BrElement('button', {
				attributes: {
					type: 'button',
					role: 'slider',
					'aria-label': label,
					'aria-orientation': 'horizontal',
					'aria-valuemin': '0',
					'aria-valuemax': State.computed(() => String(maxState.value)),
					'aria-valuenow': State.computed(() => String(posState.value)),
					'aria-valuetext': valueTextState,
					'aria-disabled': State.computed(() => interactiveDisabled.value ? 'true' : undefined),
					tabindex: State.computed(() => interactiveDisabled.value ? -1 : 0),
					'data-br-ruler-handle': kind,
					'data-br-dragging': State.computed(() =>
						draggingKind.value === kind ? 'true' : undefined
					),
				},
				style: {
					...(isRight
						? {
							'inset-inline-end': State.computed(
								() => `${(host.boundsRight.value + posState.value) / 16}rem`
							),
						}
						: {
							'inset-inline-start': State.computed(
								() => `${(host.boundsLeft.value + posState.value) / 16}rem`
							),
						}),
				},
				events: {
					mousedown: (ev) => ev.preventDefault(),
					pointerdown: (ev) => startDrag(kind, ev),
					keydown: (ev) => handleKeyDown(kind, ev),
					dblclick: () => {
						if (!interactiveDisabled.value) {
							resetHandle(kind)
						}
					},
				},
			}),
		])
	}

	let resizeObserver: ResizeObserver | undefined

	const element = withoutDefaults(() => new BrElement('div', {
		attributes: {
			'data-br-ruler': '',
			'aria-label': State.computed(() => host.labels.value.rulerAriaLabel),
		},
		onCreate: () => {
			measureTrack()
			if (typeof ResizeObserver === 'function' && trackEl) {
				resizeObserver = new ResizeObserver(() => measureTrack())
				resizeObserver.observe(trackEl)
			}
		},
		onRemove: () => {
			dragCleanup?.()
			resizeObserver?.disconnect()
			resizeObserver = undefined
		},
	}, [
		new BrElement('div', {
			attributes: { 'data-br-ruler-track': '' },
			ref: (el) => { trackEl = el },
		}, [
			new BrElement('div', {
				attributes: { 'data-br-ruler-shade': 'left', 'aria-hidden': 'true' },
				style: {
					width: State.computed(() => `${(host.boundsLeft.value + host.marginLeft.value) / 16}rem`),
				},
			}),
			new BrElement('div', {
				attributes: { 'data-br-ruler-shade': 'right', 'aria-hidden': 'true' },
				style: {
					width: State.computed(() => `${(host.boundsRight.value + host.marginRight.value) / 16}rem`),
				},
			}),
			new BrElement('div', {
				attributes: { 'data-br-ruler-numbers': '', 'aria-hidden': 'true' },
			}, State.computed(() => {
				const count = Math.max(1, Math.floor(trackWidth.value / MAJOR_TICK_PX))
				const labels: BrElement<'span'>[] = []
				for (let i = 1; i <= count; i++) {
					labels.push(new BrElement('span', {
						style: { 'inset-inline-start': `${(i * MAJOR_TICK_PX) / 16}rem` },
					}, [String(i)]))
				}

				return labels
			})),
			makeHandle(
				'firstLine',
				State.computed(() => host.labels.value.firstLineIndent),
				firstLinePos,
				State.computed(() => `${host.textIndent.value}px`),
				State.computed(() => maxLeftEdge())
			),
			makeHandle(
				'hanging',
				State.computed(() => host.labels.value.hangingIndent),
				host.marginLeft,
				State.computed(() => `${host.marginLeft.value}px`),
				State.computed(() => maxLeftEdge())
			),
			makeHandle(
				'left',
				State.computed(() => host.labels.value.leftIndent),
				host.marginLeft,
				State.computed(() => `${host.marginLeft.value}px`),
				State.computed(() => maxLeftEdge())
			),
			makeHandle(
				'right',
				State.computed(() => host.labels.value.rightMargin),
				host.marginRight,
				State.computed(() => `${host.marginRight.value}px`),
				State.computed(() => maxRightEdge())
			),
		]),
	]))

	return {
		element,
		refresh: measureTrack,
		getTrackRect: () => trackEl?.getBoundingClientRect?.() ?? null,
		cleanup: () => {
			dragCleanup?.()
			resizeObserver?.disconnect()
			resizeObserver = undefined
		},
	}
}
