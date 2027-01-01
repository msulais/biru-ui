import type { DemoPage } from '../types'
import type {
	BrSkeletonAnimation,
	BrSkeletonVariant,
} from '../../components/skeleton/skeleton'
import { ViewAgenda } from '../../enums/icons.enum'
import { State } from '../../utils/state'
import { BrButton } from '../../components/button/button'
import { BrCard } from '../../components/card/card'
import { BrElement } from '../../components/element/element'
import { BrHeading } from '../../components/heading/heading'
import { BrRadioButton } from '../../components/radio-button/radio-button'
import { BrSkeleton } from '../../components/skeleton/skeleton'
import { BrSlider } from '../../components/slider/slider'
import { BrSwitch } from '../../components/switch/switch'
import { controlField, el, playground, sectionBlock } from '../helpers'

const VARIANT_OPTIONS: { label: string, value: BrSkeletonVariant }[] = [
	{ label: 'Text', value: BrSkeleton.Variant.Text },
	{ label: 'Rectangular', value: BrSkeleton.Variant.Rectangular },
	{ label: 'Rounded', value: BrSkeleton.Variant.Rounded },
	{ label: 'Circular', value: BrSkeleton.Variant.Circular },
]

const ANIMATION_OPTIONS: { label: string, value: BrSkeletonAnimation }[] = [
	{ label: 'Shimmer', value: BrSkeleton.Animation.Shimmer },
	{ label: 'Pulse', value: BrSkeleton.Animation.Pulse },
	{ label: 'None', value: BrSkeleton.Animation.None },
]

/** Demo page definition for `BrSkeleton`. */
export const skeletonPage: DemoPage = {
	id: 'skeleton',
	category: 'Feedback',
	title: 'Skeleton',
	subtitle: 'BrSkeleton',
	icon: ViewAgenda,
	keywords: [
		'skeleton',
		'placeholder',
		'shimmer',
		'pulse',
		'loading',
		'ghost',
		'lines',
		'avatar',
	],
	description: 'Content-shaped loading placeholder supporting text, rectangular, rounded, '
		+ 'and circular variants, shimmer/pulse animations, multi-line text stacks, '
		+ 'and layout-preserving child wrapping.',
	api: {
		importFrom: './components/skeleton/skeleton',
		exports: [
			'BrSkeleton',
			'type BrSkeletonOptions',
			'type BrSkeletonVariant',
			'type BrSkeletonAnimation',
			'type BrSkeletonDefaultOptions',
		],
		signatures: [
			'new BrSkeleton(options?: BrSkeletonOptions, children?: OptionalComponentChildren)',
		],
		extends: "BrElement<'div'>",
		extendsPageId: 'element',
		domElement: '<div class="br:skeleton">',
		rootClass: 'br:skeleton',
		stylesheet: 'src/components/skeleton/skeleton.scss',
	},
	example: [
		{
			title: 'Standalone Shapes & Multi-Line Text',
			code: [
				"import { BrSkeleton } from './components/skeleton/skeleton'",
				'',
				'const avatar = new BrSkeleton({',
				'\tvariant: BrSkeleton.Variant.Circular,',
				"\twidth: '3rem',",
				'})',
				'',
				'const paragraph = new BrSkeleton({',
				'\tvariant: BrSkeleton.Variant.Text,',
				'\tlines: 3,',
				"\tlastLineWidth: '60%',",
				'})',
				'',
				'document.body.append(avatar.element(), paragraph.element())',
			].join('\n'),
		},
		{
			title: 'Wrapping Live Content',
			code: [
				"import { State } from './utils/state'",
				"import { BrButton } from './components/button/button'",
				"import { BrSkeleton } from './components/skeleton/skeleton'",
				'',
				'const loading = new State(true)',
				'',
				'const action = new BrSkeleton({ loading }, [',
				'\tnew BrButton({ variant: [BrButton.Variant.Filled] }, [\'Save changes\']),',
				'])',
				'',
				'document.body.append(action.element())',
			].join('\n'),
		},
	],
	guides: [
		{
			title: 'Shapes, Aspect Ratios & Multi-Line Paragraphs',
			paragraphs: [
				'Choose `text`, `rectangular`, `rounded`, or `circular` via `variant`. '
					+ 'For `circular`, providing only `width` automatically matches `height` to keep '
					+ 'a square circle. Use `aspectRatio` (for example `16 / 9`) on media placeholders '
					+ 'so height scales responsively without hardcoding pixels.',
				'Pass `lines` (`> 1`) on a standalone skeleton to render a vertical stack of '
					+ 'text lines whose final line defaults to `65%` width (customizable with '
					+ '`lastLineWidth` or `--br-skeleton-last-line-width`).',
			],
		},
		{
			title: 'Wrapping Content Without Layout Shift',
			paragraphs: [
				'Pass `children` alongside a reactive `loading` state to size the placeholder '
					+ 'directly to the rendered content. While `loading` is `true`, children stay '
					+ 'visually hidden (`visibility: hidden`), `aria-hidden="true"`, and `inert` so '
					+ 'screen readers and keyboard focus cannot enter unloaded controls. Flipping '
					+ '`loading` to `false` fades the content in cleanly.',
			],
		},
	],
	inheritsArgs: "BrElementOptions<'div'>",
	options: [
		{
			name: 'variant',
			type: 'OptionalStateData<BrSkeletonVariant>',
			defaultValue: "'text'",
			description: "Shape preset ('text', 'rectangular', 'rounded', or 'circular').",
		},
		{
			name: 'animation',
			type: 'OptionalStateData<BrSkeletonAnimation>',
			defaultValue: "'shimmer'",
			description: "Motion style ('shimmer', 'pulse', or 'none'). Respects BrConfig animation.",
		},
		{
			name: 'loading',
			type: 'OptionalStateData<boolean>',
			defaultValue: 'true',
			description: 'Shows the skeleton while true; reveals wrapped children or hides standalone when false.',
		},
		{
			name: 'width / height',
			type: 'OptionalStateData<number | string>',
			description: 'Optional CSS dimensions (numbers normalize to px; strings pass through verbatim).',
		},
		{
			name: 'aspectRatio',
			type: 'OptionalStateData<string>',
			description: "CSS aspect-ratio value (e.g. '16 / 9') for responsive standalone placeholders.",
		},
		{
			name: 'radius',
			type: 'OptionalStateData<number | string>',
			description: 'Overrides border-radius via --br-skeleton-border-radius.',
		},
		{
			name: 'lines',
			type: 'OptionalStateData<number>',
			defaultValue: '1',
			description: 'Number of stacked skeleton lines rendered when standalone (ignored if children are present).',
		},
		{
			name: 'lastLineWidth',
			type: 'OptionalStateData<number | string>',
			defaultValue: "'65%'",
			description: 'Width of the last line when lines > 1 (--br-skeleton-last-line-width).',
		},
		{
			name: 'inline',
			type: 'OptionalStateData<boolean>',
			defaultValue: 'false',
			description: 'Switches root layout to inline-block (or inline-flex for multi-line) with middle alignment.',
		},
		{
			name: 'ariaLabel / ariaLabelledBy / ariaDescribedBy',
			type: 'OptionalStateData<string>',
			description: 'Optional accessible loading announcement; switches root from decorative aria-hidden to role="status" and aria-busy="true" while loading.',
		},
	],
	methods: [
		{ name: 'variant', signature: 'skeleton.variant', returns: 'BrSkeletonVariant', description: 'Resolved shape preset.' },
		{ name: 'animation', signature: 'skeleton.animation', returns: 'BrSkeletonAnimation', description: 'Resolved animation preset.' },
		{ name: 'loading', signature: 'skeleton.loading', returns: 'boolean', description: 'Whether the skeleton is currently in its loading state.' },
		{ name: 'lines', signature: 'skeleton.lines', returns: 'number', description: 'Normalized positive integer line count.' },
		{ name: 'inline', signature: 'skeleton.inline', returns: 'boolean', description: 'Whether inline display mode is active.' },
		{ name: 'hasChildren', signature: 'skeleton.hasChildren', returns: 'boolean', description: 'Whether wrapped user children are currently mounted.' },
	],
	constants: [
		{
			name: 'BrSkeleton.Classes & Attributes',
			entries: [
				{ key: 'Classes.Skeleton', value: "'br:skeleton'" },
				{ key: 'Attributes.Variant', value: "'br:variant'" },
				{ key: 'Attributes.Animation', value: "'br:animation'" },
				{ key: 'Attributes.Loading', value: "'br:loading'" },
				{ key: 'Attributes.Lines', value: "'br:lines'" },
				{ key: 'Attributes.Inline', value: "'br:inline'" },
				{ key: 'Attributes.HasChildren', value: "'br:has-children'" },
				{ key: 'Attributes.AspectRatio', value: "'br:aspect-ratio'" },
			],
		},
		{
			name: 'BrSkeleton.Variant & Animation',
			entries: [
				{ key: 'Variant', value: "'text' | 'rectangular' | 'rounded' | 'circular'" },
				{ key: 'Animation', value: "'shimmer' | 'pulse' | 'none'" },
			],
		},
		{
			name: 'BrSkeleton.CSSVars',
			entries: [
				{ key: 'Width / Height', value: "'--br-skeleton-width' / '--br-skeleton-height'" },
				{ key: 'AspectRatio / BorderRadius', value: "'--br-skeleton-aspect-ratio' / '--br-skeleton-border-radius'" },
				{ key: 'LineGap / LastLineWidth', value: "'--br-skeleton-line-gap' / '--br-skeleton-last-line-width'" },
				{ key: 'BaseColor / HighlightColor', value: "'--br-skeleton-color' / '--br-skeleton-highlight-color'" },
			],
		},
	],
	accessibility: {
		summary: 'Standalone skeletons default to aria-hidden="true" to avoid noisy screen-reader '
			+ 'announcements when composing multi-part placeholders. Provide ariaLabel, '
			+ 'ariaLabelledBy, or ariaDescribedBy to promote a skeleton to role="status" with '
			+ 'aria-busy="true" while loading. Wrapped children are marked aria-hidden="true" '
			+ 'and inert while loading, and restored cleanly when loading becomes false.',
		aria: [
			{
				attr: 'aria-hidden="true"',
				description: 'Applied on decorative standalone skeletons and hidden wrapped content while loading.',
			},
			{
				attr: 'inert',
				description: 'Applied on wrapped content while loading so focus and pointer interaction are blocked.',
			},
			{
				attr: 'aria-busy="true"',
				description: 'Applied on announced skeletons and wrapped-content skeletons while loading.',
			},
			{
				attr: 'role="status"',
				description: 'Automatically set when ariaLabel / ariaLabelledBy / ariaDescribedBy is provided while loading.',
			},
		],
	},
	related: [
		'linear-progress-indicator',
		'circular-progress-indicator',
		'image',
		'card',
		'default',
	],
	render: () => {
		const variant = new State<BrSkeletonVariant>(BrSkeleton.Variant.Text)
		const animation = new State<BrSkeletonAnimation>(BrSkeleton.Animation.Shimmer)
		const loading = new State(true)
		const lines = new State(3)
		const lastLinePct = new State(65)

		const effectiveLines = State.computed(() => (
			variant.value === BrSkeleton.Variant.Text ? lines.value : 1
		))
		const effectiveWidth = State.computed<string | undefined>(() => {
			if (variant.value === BrSkeleton.Variant.Circular) {
				return '3.5rem'
			}

			return '100%'
		})
		const effectiveHeight = State.computed<string | undefined>(() => {
			if (variant.value === BrSkeleton.Variant.Text) {
				return undefined
			}

			if (variant.value === BrSkeleton.Variant.Circular) {
				return undefined
			}

			return '6rem'
		})
		const lastLineWidth = State.computed(() => `${lastLinePct.value}%`)

		const standalone = new BrSkeleton({
			variant,
			animation,
			loading,
			lines: effectiveLines,
			width: effectiveWidth,
			height: effectiveHeight,
			lastLineWidth,
			style: {
				'max-width': '24rem',
			},
		})

		const variantRadios = VARIANT_OPTIONS.map(opt => {
			const checked = new State(opt.value === BrSkeleton.Variant.Text)
			checked.subscribe(v => v && variant.set(opt.value))
			return new BrRadioButton({
				name: 'demo-skeleton-variant',
				value: opt.value,
				checked,
			}, [opt.label])
		})

		const animationRadios = ANIMATION_OPTIONS.map(opt => {
			const checked = new State(opt.value === BrSkeleton.Animation.Shimmer)
			checked.subscribe(v => v && animation.set(opt.value))
			return new BrRadioButton({
				name: 'demo-skeleton-animation',
				value: opt.value,
				checked,
			}, [opt.label])
		})

		const cardLoading = new State(true)

		const profileCard = new BrCard({
			style: {
				display: 'flex',
				'flex-direction': 'column',
				gap: '0.75rem',
				'max-width': '24rem',
				width: '100%',
			},
		}, [
			new BrElement('div', {
				style: {
					'align-items': 'center',
					display: 'flex',
					gap: '0.75rem',
				},
			}, [
				new BrSkeleton({
					variant: BrSkeleton.Variant.Circular,
					loading: cardLoading,
					animation,
				}, [
					new BrElement('div', {
						style: {
							'align-items': 'center',
							'background-color': 'rgb(var(--br-config-color-accent))',
							'border-radius': 'var(--br-config-radius-full)',
							color: 'rgb(var(--br-config-color-on-accent))',
							display: 'flex',
							'font-weight': '600',
							height: '2.5rem',
							'justify-content': 'center',
							width: '2.5rem',
						},
					}, ['BU']),
				]),
				new BrElement('div', {
					style: {
						display: 'flex',
						flex: '1 1 auto',
						'flex-direction': 'column',
						gap: '0.25rem',
					},
				}, [
					new BrSkeleton({
						loading: cardLoading,
						animation,
					}, [
						new BrHeading({ level: BrHeading.Level.H5 }, ['Biru UI Release Notes']),
					]),
					new BrSkeleton({
						loading: cardLoading,
						animation,
					}, [
						new BrElement('span', {
							style: {
								'font-size': 'var(--br-config-font-size-caption)',
								opacity: '0.72',
							},
						}, ['Published 2 hours ago · 4 min read']),
					]),
				]),
			]),
			new BrSkeleton({
				variant: BrSkeleton.Variant.Rounded,
				loading: cardLoading,
				animation,
				width: '100%',
			}, [
				new BrElement('p', {
					style: {
						'line-height': '1.5',
					},
				}, [
					'BrSkeleton wraps live elements without layout shift, hiding '
						+ 'controls with aria-hidden and inert while data is still loading.',
				]),
			]),
			new BrElement('div', {
				style: {
					display: 'flex',
					gap: '0.5rem',
				},
			}, [
				new BrSkeleton({
					loading: cardLoading,
					animation,
					inline: true,
				}, [
					new BrButton({
						variant: [BrButton.Variant.Filled],
						size: BrButton.Size.Small,
					}, ['Read more']),
				]),
				new BrSkeleton({
					loading: cardLoading,
					animation,
					inline: true,
				}, [
					new BrButton({
						variant: [BrButton.Variant.Outlined],
						size: BrButton.Size.Small,
					}, ['Share']),
				]),
			]),
		])

		return el('div', {
			attrs: { 'data-demo': 'stack' },
		}, [
			playground({
				preview: [standalone],
				status: [
					new BrElement('p', {}, [
						State.computed(() => (
							`variant=${variant.value}`
							+ ` • animation=${animation.value}`
							+ ` • loading=${loading.value}`
							+ (variant.value === BrSkeleton.Variant.Text
								? ` • lines=${lines.value} • lastLineWidth=${lastLinePct.value}%`
								: '')
						)),
					]),
				],
				controls: [
					controlField('Variant', variantRadios),
					controlField('Animation', animationRadios),
					controlField('State', [
						new BrSwitch({
							name: 'demo-skeleton-loading',
							checked: loading,
						}, ['Loading']),
					]),
					controlField('Text Lines', [
						new BrSlider({
							min: 1,
							max: 5,
							step: 1,
							value: lines,
							disabled: State.computed(() => variant.value !== BrSkeleton.Variant.Text),
							ariaLabel: 'Skeleton text lines',
						}),
					]),
					controlField('Last Line Width (%)', [
						new BrSlider({
							min: 30,
							max: 100,
							step: 5,
							value: lastLinePct,
							disabled: State.computed(() => (
								variant.value !== BrSkeleton.Variant.Text || lines.value <= 1
							)),
							ariaLabel: 'Last skeleton line width percentage',
						}),
					]),
				],
			}),
			sectionBlock(
				'Wrapping Live Content',
				[
					playground({
						preview: [profileCard],
						controls: [
							controlField('Card State', [
								new BrSwitch({
									name: 'demo-skeleton-card-loading',
									checked: cardLoading,
								}, ['Loading']),
							]),
						],
					}),
				],
				'Toggle loading to swap between layout-preserving skeletons and interactive controls.'
			),
		])
	},
}
