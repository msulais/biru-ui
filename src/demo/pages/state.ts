import type { DemoPage } from '../types'
import { Add, Autorenew, RestartAlt } from '../../enums/icons.enum'
import { State } from '../../utils/state'
import { BrButton } from '../../components/button'
import { BrIcon } from '../../components/icon'
import { BrSwitch } from '../../components/switch'
import { codeTag, controlField, el, playground } from '../helpers'
import { BrElement } from '../../components/element'

/** Documentation and interactive playground page for `State` reactivity primitives. */
export const statePage: DemoPage = {
	id: 'state',
	category: 'Foundations',
	title: 'Reactivity',
	subtitle: 'State · batch · effect · computed',
	icon: Autorenew,
	keywords: [
		'state',
		'signal',
		'reactive',
		'batch',
		'effect',
		'computed',
		'derived',
		'subscribe',
		'unsubscribe',
		'notify',
		'array',
		'object',
		'mutate',
		'StateData',
		'OptionalStateData',
		'Object.is',
	],
	description: 'Fine-grained reactive container with Object.is equality checks, '
		+ 'batched notifications (State.batch), auto-tracked side effects (State.effect), '
		+ 'and lazily activated derived states (State.computed).',
	api: {
		importFrom: './utils/state',
		exports: ['State', 'type StateData', 'type OptionalStateData'],
		signatures: [
			'new State<T>(defaultValue: T)',
			'State.batch(callback: () => unknown): void',
			'State.effect(callback: () => unknown): () => void',
			'State.computed<T>(callback: () => T): State<T>',
		],
	},
	example: [
		{
			title: 'Creating, Updating & Subscribing',
			code: [
				"import { State } from './utils/state'",
				'',
				'const count = new State(0)',
				'',
				'const stop = count.subscribe((value) => {',
				'\tconsole.log(`Count changed: ${value}`)',
				'}, true)',
				'',
				'count.set(1)',
				'count.set(prev => prev + 1)',
				'stop()',
			].join('\n'),
		},
		{
			title: 'State.batch(), State.effect() & Lazy State.computed()',
			code: [
				"import { State } from './utils/state'",
				'',
				"const first = new State('Biru')",
				"const last = new State('UI')",
				'',
				'// Sleeps (0 upstream listeners) until subscribed to',
				'const fullName = State.computed(() => `${first.value} ${last.value}`)',
				'',
				'// Auto-tracks every .value accessed during execution',
				'const stopEffect = State.effect(() => {',
				'\tconsole.log(fullName.value)',
				'})',
				'',
				'// Flushes subscribers once when the outermost batch exits',
				'State.batch(() => {',
				"\tfirst.set('Hello')",
				"\tlast.set('World')",
				'})',
				'',
				'stopEffect()',
			].join('\n'),
		},
	],
	guides: [
		{
			title: 'StateData<T> & OptionalStateData<T>',
			paragraphs: [
				'Component props and options accept both static literals and reactive `State<T>` '
					+ 'containers through two shared type helpers exported from `src/utils/state.ts`.',
			],
			code: {
				title: 'Type Aliases',
				code: [
					'export type StateData<T> = T | State<T>',
					'export type OptionalStateData<T> = StateData<T> | StateData<T | undefined>',
				].join('\n'),
			},
			callouts: [
				{
					variant: 'info',
					title: 'Object.is change detection',
					text: '`.set(next)` compares `Object.is(newValue, current)` and skips '
						+ 'notifications completely when the value has not changed (handling '
						+ '`NaN` and `-0`/`+0` accurately).',
				},
			],
		},
		{
			title: 'Updating Objects & Arrays',
			paragraphs: [
				'You do not need to clone an object or copy a large array just to trigger a '
					+ 'reactive update. Mutate `.value` directly in place and call `.notify()` once '
					+ 'all changes are complete.',
				'This avoids unnecessary copying and allocations, notifies subscribers only once '
					+ 'across multiple mutations, and participates in `State.batch()` coalescing.',
			],
			code: [
				{
					title: 'Updating Arrays',
					code: [
						'const arr = new State([1, 2, 3])',
						'arr.value.push(100)',
						'arr.value.pop()',
						'arr.notify()',
					].join('\n'),
				},
				{
					title: 'Updating Objects',
					code: [
						"const user = new State({ name: 'Biru', count: 0 })",
						"user.value.name = 'Biru UI'",
						'user.value.count++',
						'user.notify()',
					].join('\n'),
				},
			],
			callouts: [
				{
					variant: 'tip',
					title: 'Why `.notify()` instead of `.set()`',
					text: 'Calling `.set(arr.value)` after an in-place mutation is skipped by '
						+ '`Object.is` because the reference did not change, whereas `.notify()` '
						+ 'emits without copying and propagates through `State.computed()` for '
						+ 'object and array references (while unchanged primitive results still '
						+ 'deduplicate via `Object.is`).',
				},
			],
		},
		{
			title: 'Auto-Tracked Effects & Dependency Cleanup',
			paragraphs: [
				'`State.effect(callback)` invokes `callback` immediately while recording every '
					+ '`State` read via `.value`. When any dependency updates, the effect re-runs '
					+ 'and dynamically subscribes to newly read states while unsubscribing from '
					+ 'stale dependencies no longer read on the latest pass.',
			],
			callouts: [
				{
					variant: 'tip',
					title: 'Untracked subscriber reads',
					text: 'During `.notify()`, the dependency tracking stack pauses (`undefined`) '
						+ 'so reading other states inside a subscriber callback will not '
						+ 'accidentally attach them to an enclosing `State.effect()` or `State.computed()`.',
				},
			],
		},
		{
			title: 'Lazy Derived States (State.computed)',
			paragraphs: [
				'`State.computed(callback)` returns a derived `State<T>` that stays asleep with '
					+ 'zero upstream subscriptions when nobody listens to it. Reading `.value` '
					+ 'while asleep computes a fresh value on demand; attaching the first '
					+ 'subscriber wakes its internal `State.effect()`, and unsubscribing the last '
					+ 'listener puts it back to sleep so temporary derived states can be garbage-collected.',
			],
		},
	],
	options: [
		{
			name: 'defaultValue',
			type: 'T',
			description: 'Initial value stored inside `new State<T>(defaultValue)`.',
		},
		{
			name: 'StateData<T>',
			type: 'T | State<T>',
			description: 'Allows component parameters to receive either a plain value or `State<T>`.',
		},
		{
			name: 'OptionalStateData<T>',
			type: 'StateData<T> | StateData<T | undefined>',
			description: 'Extends `StateData<T>` for optional fields that may hold or emit `undefined`.',
		},
	],
	methods: [
		{
			name: 'value',
			signature: 'state.value (getter)',
			returns: 'T',
			description: 'Returns the current value, tracks inside `State.effect()`, or computes on demand for sleeping `State.computed()`.',
		},
		{
			name: 'set',
			signature: 'state.set(v: T | ((v: T) => T), notify = true)',
			returns: 'void',
			description: 'Updates value directly or from updater callback; skips if `Object.is` unchanged.',
		},
		{
			name: 'notify',
			signature: 'state.notify()',
			returns: 'void',
			description: 'Notifies a snapshot of subscribers untracked (recommended after in-place object/array mutations on `.value`), or queues until outermost `State.batch()` exits.',
		},
		{
			name: 'subscribe',
			signature: 'state.subscribe(fn: (value: T) => unknown, immediate = false)',
			returns: '() => void',
			description: 'Registers a listener (optionally firing immediately) and wakes `State.computed()` on first listener.',
		},
		{
			name: 'unsubscribe',
			signature: 'state.unsubscribe(fn: (value: T) => unknown)',
			returns: 'void',
			description: 'Removes a listener and puts `State.computed()` back to sleep when count drops to `0`.',
		},
		{
			name: 'batch',
			signature: 'State.batch(callback: () => unknown)',
			returns: 'void',
			isStatic: true,
			description: 'Coalesces nested `.set()` calls so modified states notify subscribers once at the outermost exit.',
		},
		{
			name: 'effect',
			signature: 'State.effect(callback: () => unknown)',
			returns: '() => void',
			isStatic: true,
			description: 'Runs `callback` now and on dependency `.value` changes, returning a stop/cleanup function.',
		},
		{
			name: 'computed',
			signature: 'State.computed<T>(callback: () => T)',
			returns: 'State<T>',
			isStatic: true,
			description: 'Creates a lazily activated derived `State<T>` backed by `State.effect()` only while subscribed.',
		},
	],
	related: ['component', 'if', 'for', 'router'],
	render: () => {
		const price = new State(20)
		const qty = new State(2)
		const effectRuns = new State(0)
		const mergeWatched = new State(false)
		const mergeComputes = new State(0)

		const lazyDouble = State.computed(() => {
			mergeComputes.set(c => c + 1)
			return price.value * 2
		})

		const total = State.computed(() => price.value * qty.value)

		let stopEffect: (() => void) | undefined
		let stopLazy: (() => void) | undefined
		let stopWatchSwitch: (() => void) | undefined

		const updateUnbatched = () => {
			price.set(p => p + 5)
			price.set(p => p + 5)
		}

		const updateBatched = () => {
			State.batch(() => {
				price.set(p => p + 5)
				price.set(p => p + 5)
			})
		}

		const triggerNoop = () => {
			price.set(price.value)
			qty.set(qty.value)
		}

		const reset = () => {
			State.batch(() => {
				price.set(20)
				qty.set(2)
			})
		}

		const stageContent = el('div', {
			attrs: { 'data-demo': 'pill-row' },
		}, [
			codeTag(State.computed(() => `price=${price.value}`)),
			codeTag(State.computed(() => `qty=${qty.value}`)),
			codeTag(State.computed(() => `total=${total.value}`)),
			codeTag(State.computed(() => `effectRuns=${effectRuns.value}`)),
			codeTag(State.computed(() => `lazyDouble computes=${mergeComputes.value}`)),
		])

		return el('div', {
			attrs: { 'data-demo': 'stack' },
			onCreate: () => {
				stopEffect = State.effect(() => {
					void price.value
					void qty.value
					effectRuns.set(r => r + 1)
				})
				stopWatchSwitch = mergeWatched.subscribe((active) => {
					stopLazy?.()
					stopLazy = undefined
					if (active) {
						stopLazy = lazyDouble.subscribe(() => undefined, true)
					}
				}, true)
			},
			onRemove: () => {
				stopEffect?.()
				stopEffect = undefined
				stopLazy?.()
				stopLazy = undefined
				stopWatchSwitch?.()
				stopWatchSwitch = undefined
			},
		}, [
			playground({
				preview: [stageContent],
				status: [
					new BrElement('p', {}, [
						State.computed(() => (
							`effectRuns=${effectRuns.value} • `
							+ `lazyDouble (${mergeWatched.value ? 'awake' : 'sleeping'}) `
							+ `computed=${mergeComputes.value} time(s)`
						)),
					]),
				],
				controls: [
					controlField('Batching & Equality', [
						new BrButton({
							variant: [BrButton.Variant.Outlined],
							events: { click: updateUnbatched },
						}, [new BrIcon(Add), 'Update +10 (unbatched)']),
						new BrButton({
							variant: [BrButton.Variant.Filled],
							events: { click: updateBatched },
						}, [new BrIcon(Autorenew), 'Update +10 (State.batch)']),
						new BrButton({
							variant: [BrButton.Variant.Tonal],
							events: { click: triggerNoop },
						}, ['Set same value (Object.is skip)']),
						new BrButton({
							variant: [BrButton.Variant.Outlined],
							events: { click: reset },
						}, [new BrIcon(RestartAlt), 'Reset']),
					]),
					controlField('Lazy State.computed()', [
						new BrSwitch({
							name: 'demo-state-lazy',
							checked: mergeWatched,
						}, ['Subscribe to lazyDouble']),
					]),
				],
			}),
		])
	},
}
