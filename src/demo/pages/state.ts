import type { DemoPage } from '../types'
import { Add, Autorenew, RestartAlt } from '../../enums/icons.enum'
import { State } from '../../utils/state'
import { BrButton } from '../../components/button/button'
import { BrIcon } from '../../components/icon/icon'
import { BrSwitch } from '../../components/switch/switch'
import { codeTag, controlField, el, playground } from '../helpers'
import { BrElement } from '../../components/element/element'

/** Documentation and interactive playground page for `State` reactivity primitives. */
export const statePage: DemoPage = {
	id: 'state',
	category: 'Foundations',
	title: 'Reactivity',
	subtitle: 'State · subscribe · batch · effect · computed · scope',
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
		'StateScope',
		'scope',
		'onCleanup',
		'Object.is',
	],
	description: 'Fine-grained reactive container with Object.is equality checks, '
		+ 'direct listener subscriptions (state.subscribe), batched notifications (State.batch), '
		+ 'auto-tracked side effects (State.effect), and lazily activated derived states '
		+ '(State.computed).',
	api: {
		importFrom: './utils/state',
		exports: ['State', 'type StateData', 'type OptionalStateData', 'type StateScope'],
		signatures: [
			'new State<T>(defaultValue: T)',
			'state.subscribe(fn: (value: T) => unknown, immediate = false): () => void',
			'state.unsubscribe(fn: (value: T) => unknown): void',
			'State.batch(callback: () => unknown): void',
			'State.scope<R>(callback: () => R): StateScope<R>',
			'State.onCleanup(fn: () => void): void',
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
			title: 'Subscribing & Unsubscribing (state.subscribe)',
			paragraphs: [
				'Call `state.subscribe(fn, immediate = false)` to attach a listener directly '
					+ 'to a single `State<T>` without creating an auto-tracked `State.effect()`. '
					+ 'It returns an unsubscribe cleanup function, or you can remove the listener '
					+ 'later with `state.unsubscribe(fn)` using the same callback reference.',
				'By default (`immediate = false`), `fn` only fires on future changes; passing '
					+ '`immediate = true` invokes `fn` synchronously right away with the current '
					+ 'value before future updates arrive.',
			],
			code: [
				{
					title: 'Future Changes vs. Immediate Invocation',
					code: [
						'const count = new State(0)',
						'',
						'// Fires only on future updates (default immediate = false)',
						'const stopFuture = count.subscribe((value) => {',
						'\tconsole.log(`Next value: ${value}`)',
						'})',
						'',
						'// Fires immediately with 0, then on every subsequent change',
						'const stopImmediate = count.subscribe((value) => {',
						'\tconsole.log(`Current or next: ${value}`)',
						'}, true)',
						'',
						'count.set(1)',
						'stopFuture()',
						'stopImmediate()',
					].join('\n'),
				},
				{
					title: 'Manual Unsubscribe by Function Reference',
					code: [
						'const count = new State(0)',
						'const onCount = (value: number) => console.log(value)',
						'',
						'count.subscribe(onCount)',
						'count.set(5)',
						'count.unsubscribe(onCount)',
					].join('\n'),
				},
			],
			callouts: [
				{
					variant: 'info',
					title: 'When to use .subscribe() vs. State.effect()',
					text: 'Use `state.subscribe(fn)` when observing a single known `State` '
						+ '(especially when you want to skip the initial value with `immediate = false`). '
						+ 'Use `State.effect()` when coordinating multiple or conditional dependencies.',
				},
				{
					variant: 'tip',
					title: 'Snapshot notifications & computed activation',
					text: 'Notifications iterate over a listener snapshot, so adding or removing '
						+ 'subscribers mid-pass does not affect the current pass. On `State.computed()`, '
						+ 'the first `.subscribe()` wakes its upstream effect and the last '
						+ 'unsubscribe puts it back to sleep.',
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
		{
			title: 'Ownership Scopes (State.scope & State.onCleanup)',
			paragraphs: [
				'`State.scope(callback)` runs `callback` inside an ownership scope that collects '
					+ 'all `State.effect()`, `state.subscribe()`, nested `State.scope()`, and '
					+ '`State.onCleanup()` registrations and returns `{ result, dispose }`. Disposing '
					+ 'tears down all cleanups in reverse (LIFO) order.',
				'Function children (`() => ComponentChild`), `BrIf`, `BrFor`, and `BrContext` '
					+ 'render callbacks automatically run inside a `State.scope()` so local effects, '
					+ 'subscriptions, and `State.onCleanup()` hooks clean up on unmount. Inside '
					+ '`State.effect()`, `State.onCleanup()` also runs before each re-execution.',
			],
			code: {
				title: 'Automatic Cleanup with State.scope() & State.onCleanup()',
				code: [
					'const { dispose } = State.scope(() => {',
					'\tState.effect(() => {',
					'\t\tconsole.log(`Price: ${price.value}`)',
					'\t})',
					'\tconst timer = setInterval(() => price.set(p => p + 1), 1000)',
					'\tState.onCleanup(() => clearInterval(timer))',
					'})',
					'',
					'dispose()',
				].join('\n'),
			},
			callouts: [
				{
					variant: 'tip',
					title: 'Function components with effects or subscribers',
					text: 'Pass them as functions in `children` — `[Counter]` (no props), '
						+ '`[Counter(props)]` when `Counter = (props) => () => ...`, or '
						+ '`[() => Counter(props)]` — so their effects and subscribers '
						+ 'auto-dispose on unmount.',
				},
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
			name: 'scope',
			signature: 'State.scope<R>(callback: () => R)',
			returns: 'StateScope<R>',
			isStatic: true,
			description: 'Runs `callback` inside an ownership scope collecting effects, subscriptions, and `State.onCleanup()` hooks, returning `{ result, dispose }`.',
		},
		{
			name: 'onCleanup',
			signature: 'State.onCleanup(fn: () => void)',
			returns: 'void',
			isStatic: true,
			description: 'Registers a cleanup callback on the active `State.scope()` or `State.effect()` run.',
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
		const subActive = new State(false)
		const subImmediate = new State(false)
		const subCalls = new State(0)
		const lastSubValue = new State<number | undefined>(undefined)
		const mergeWatched = new State(false)
		const mergeComputes = new State(0)

		const lazyDouble = State.computed(() => {
			mergeComputes.set(c => c + 1)
			return price.value * 2
		})

		const total = State.computed(() => price.value * qty.value)

		let stopEffect: (() => void) | undefined
		let stopPriceSub: (() => void) | undefined
		let stopSubSwitch: (() => void) | undefined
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
			codeTag(State.computed(() => `subCalls=${subCalls.value} (last=${lastSubValue.value ?? '—'})`)),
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
				stopSubSwitch = subActive.subscribe((active) => {
					stopPriceSub?.()
					stopPriceSub = undefined
					if (active) {
						stopPriceSub = price.subscribe((value) => {
							subCalls.set(c => c + 1)
							lastSubValue.set(value)
						}, subImmediate.value)
					}
				}, true)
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
				stopPriceSub?.()
				stopPriceSub = undefined
				stopSubSwitch?.()
				stopSubSwitch = undefined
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
							`subscribe (${subActive.value ? 'active' : 'stopped'}) calls=${subCalls.value} • `
							+ `effectRuns=${effectRuns.value} • `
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
					controlField('Direct state.subscribe()', [
						new BrSwitch({
							name: 'demo-state-subscribe',
							checked: subActive,
						}, ['Subscribe to price']),
						new BrSwitch({
							name: 'demo-state-subscribe-immediate',
							checked: subImmediate,
							disabled: subActive,
						}, ['immediate = true']),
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
