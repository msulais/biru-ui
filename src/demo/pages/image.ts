import type { ComponentChild } from '../../components/_utils'
import type { DemoPage } from '../types'
import type { BrImageFit } from '../../components/image/image'
import demoImageUrl from '../../assets/demo-image.jpg'
import { Image } from '../../enums/icons.enum'
import { State } from '../../utils/state'
import { BrButton } from '../../components/button/button'
import { BrElement } from '../../components/element/element'
import { BrImage } from '../../components/image/image'
import { BrLink } from '../../components/link/link'
import { BrRadioButton } from '../../components/radio-button/radio-button'
import { BrSwitch } from '../../components/switch/switch'
import { controlField, el, playground } from '../helpers'

const FIT_OPTIONS: { label: string, value: BrImageFit }[] = [
	{ label: 'Contain', value: BrImage.Fit.Contain },
	{ label: 'Cover', value: BrImage.Fit.Cover },
	{ label: 'Fill', value: BrImage.Fit.Fill },
	{ label: 'None', value: BrImage.Fit.None },
	{ label: 'Scale down', value: BrImage.Fit.ScaleDown },
]

const RATIO_OPTIONS: { label: string, value: string }[] = [
	{ label: 'Auto', value: 'auto' },
	{ label: '16 / 9', value: '16 / 9' },
	{ label: '4 / 3', value: '4 / 3' },
	{ label: '1 / 1', value: '1 / 1' },
]

/** Demo page definition for `BrImage`. */
export const imagePage: DemoPage = {
	id: 'image',
	category: 'Media',
	title: 'Image',
	subtitle: 'BrImage',
	icon: Image,
	keywords: [
		'image',
		'picture',
		'img',
		'figure',
		'media',
		'fallback',
		'placeholder',
		'lightbox',
		'preview',
		'zoom',
	],
	description: 'Responsive <figure> + <picture> image component with shimmer/LQIP '
		+ 'loading placeholders, fallback source & Retry recovery, overlay and caption '
		+ 'slots, opt-in lightbox preview, and scoped BrImage.Default support.',
	api: {
		importFrom: './components/image/image',
		exports: [
			'BrImage',
			'type BrImageOptions',
			'type BrImageDefaultOptions',
			'type BrImageParts',
			'type BrImageSource',
			'type BrImageState',
			'type BrImageFit',
			'type BrImageLoading',
			'type BrImageDecoding',
			'type BrImageFetchPriority',
			'type BrImageCrossOrigin',
		],
		signatures: ['new BrImage(options?: BrImageOptions)'],
		extends: "BrElement<'figure'>",
		extendsPageId: 'element',
		domElement: '<figure> + <picture> + <img>',
		rootClass: 'br:image',
		stylesheet: 'src/components/image/image.scss',
	},
	example: [
		{
			title: 'Responsive Image with Fallback & Opt-in Lightbox Preview',
			code: [
				"import { BrImage } from './components/image/image'",
				'',
				'const photo = new BrImage({',
				"\tsrc: '/assets/hero.png',",
				"\talt: 'Mountain landscape',",
				"\taspectRatio: '16 / 9',",
				'\tfit: BrImage.Fit.Cover,',
				'\tpreview: true,',
				'\tallowDownload: true,',
				"\tcaption: ['Click to inspect in full-screen lightbox.'],",
				'})',
				'',
				'document.body.append(photo.element())',
			].join('\n'),
		},
		{
			title: 'Scoped Defaults with BrImage.Default',
			code: [
				"import { BrImage } from './components/image/image'",
				'',
				'const gallery = new BrImage.Default({',
				'\tfit: BrImage.Fit.Cover,',
				"\taspectRatio: '4 / 3',",
				'\tloading: BrImage.Loading.Lazy,',
				'\tpreview: true,',
				'}, {}, [',
				"\tnew BrImage({ src: '/photo-1.jpg', alt: 'First' }),",
				"\tnew BrImage({ src: '/photo-2.jpg', alt: 'Second' }),",
				'])',
			].join('\n'),
		},
	],
	guides: [
		{
			title: 'Loading Lifecycle, LQIP & Error Recovery',
			paragraphs: [
				'`BrImage` tracks `idle`, `loading`, `loaded`, and `error` on `br:state` '
					+ 'and sets `aria-busy="true"` while loading. By default it renders a '
					+ 'reduced-motion-aware shimmer skeleton, or a blurred `placeholderSrc` '
					+ 'preview, or any custom `placeholder` slot.',
				'When the primary source fails, `BrImage` automatically tries `fallbackSrc` '
					+ 'once (if configured) before entering `error` and revealing either a '
					+ 'custom `fallback` slot or the built-in `BrokenImage` icon with an '
					+ 'optional Retry button (`retryable: true` by default).',
			],
		},
		{
			title: 'Opt-in Lightbox Preview & Chrome Isolation',
			paragraphs: [
				'With `preview: false` (default), `BrImage` renders zero `<dialog>` DOM. '
					+ 'Setting `preview: true` makes the loaded frame keyboard- and click-interactive '
					+ 'and lazily mounts a modal `<dialog class="br:image-preview">` with wheel, '
					+ 'double-click, button, and `+`/`-`/`0` keyboard zoom, drag-to-pan, and '
					+ 'optional download.',
				'Built-in Retry and lightbox toolbar controls are mounted inside '
					+ '`withoutDefaults()`, while `placeholder`, `fallback`, `overlay`, and '
					+ '`caption` slots inherit outer `.Default` providers naturally.',
			],
		},
	],
	inheritsArgs: "BrElementOptions<'figure'>",
	options: [
		{
			name: 'src',
			type: 'OptionalStateData<string>',
			description: 'Primary image URL applied to the underlying <img> element.',
		},
		{
			name: 'srcSet / sizes / sources',
			type: 'OptionalStateData<string> / OptionalStateData<readonly BrImageSource[]>',
			description: 'Responsive <img> srcset/sizes and <picture> <source> descriptors.',
		},
		{
			name: 'alt',
			type: 'OptionalStateData<string>',
			defaultValue: "''",
			description: 'Alternative text for accessibility (defaults to empty string for decorative images).',
		},
		{
			name: 'fit / position / aspectRatio',
			type: 'OptionalStateData<BrImageFit> / OptionalStateData<string>',
			defaultValue: "'contain' / 'center' / 'auto'",
			description: 'Object-fit mode, object-position CSS variable, and frame aspect-ratio.',
		},
		{
			name: 'loading / decoding / fetchPriority',
			type: 'OptionalStateData<BrImageLoading | BrImageDecoding | BrImageFetchPriority>',
			defaultValue: "'eager' / 'async' / undefined",
			description: 'Native browser loading, decoding, and fetchpriority hints.',
		},
		{
			name: 'fade',
			type: 'OptionalStateData<boolean>',
			defaultValue: 'true',
			description: 'Fades the image in smoothly on load (skipped automatically for cached images).',
		},
		{
			name: 'placeholderSrc / placeholder',
			type: 'OptionalStateData<string> / OptionalComponentChildren',
			description: 'Blurred LQIP preview image URL or custom placeholder slot shown while loading.',
		},
		{
			name: 'fallbackSrc / fallback / retryable',
			type: 'OptionalStateData<string> / OptionalComponentChildren / OptionalStateData<boolean>',
			defaultValue: 'undefined / undefined / true',
			description: 'Fallback URL attempted on primary error, custom error slot, and built-in Retry toggle.',
		},
		{
			name: 'overlay / caption',
			type: 'OptionalComponentChildren',
			description: 'Optional interactive overlay layer inside the frame and <figcaption> below it.',
		},
		{
			name: 'preview / previewSrc / previewOpen',
			type: 'OptionalStateData<boolean> / OptionalStateData<string>',
			defaultValue: 'false / undefined / false',
			description: 'Opt-in lightbox preview trigger, optional full-res URL, and two-way open State.',
		},
		{
			name: 'allowDownload / minZoom / maxZoom / zoomStep',
			type: 'OptionalStateData<boolean> / OptionalStateData<number>',
			defaultValue: 'false / 1 / 4 / 0.5',
			description: 'Lightbox download button visibility and zoom bounds/increment.',
		},
		{
			name: 'parts',
			type: 'BrImageParts',
			description: 'Per-part BrElementOptions overrides for frame, img, overlay, and caption.',
		},
	],
	optionGroups: [
		{
			title: 'BrImageSource',
			options: [
				{ name: 'srcSet', type: 'string', description: 'Required candidate image set string.' },
				{ name: 'type / media / sizes', type: 'string', description: 'Optional MIME type, media query, and sizes attribute.' },
				{ name: 'width / height', type: 'number', description: 'Optional intrinsic dimensions on <source>.' },
			],
		},
	],
	methods: [
		{ name: 'reload', signature: 'image.reload()', returns: 'void', description: 'Resets fallback state and reloads the primary source.' },
		{ name: 'openPreview', signature: 'image.openPreview()', returns: 'void', description: 'Opens the modal lightbox preview when a source is set.' },
		{ name: 'closePreview', signature: 'image.closePreview()', returns: 'void', description: 'Closes the modal lightbox preview.' },
		{ name: 'togglePreview', signature: 'image.togglePreview()', returns: 'void', description: 'Toggles lightbox preview open/closed.' },
		{ name: 'zoomIn / zoomOut / resetZoom', signature: 'image.zoomIn()', returns: 'void', description: 'Adjusts or resets lightbox zoom within [minZoom, maxZoom].' },
		{ name: 'imageElement', signature: 'image.imageElement', returns: 'HTMLImageElement | undefined', description: 'Underlying <img> element getter.' },
		{ name: 'state / isLoading / isLoaded / isError', signature: 'image.state', returns: 'BrImageState / boolean', description: 'Live loading lifecycle getters.' },
		{ name: 'naturalWidth / naturalHeight / currentSrc', signature: 'image.naturalWidth', returns: 'number / string', description: 'Intrinsic image dimensions and resolved URL.' },
		{ name: 'isPreviewOpen / zoom', signature: 'image.isPreviewOpen', returns: 'boolean / number', description: 'Live lightbox open status and zoom multiplier.' },
	],
	constants: [
		{
			name: 'BrImage.Classes & Attributes',
			entries: [
				{ key: 'Classes.Image / Preview', value: "'br:image' / 'br:image-preview'" },
				{ key: 'Attributes.State', value: "'br:state'" },
				{ key: 'Attributes.Fit', value: "'br:fit'" },
				{ key: 'Attributes.Preview / Fade', value: "'br:preview' / 'br:fade'" },
			],
		},
		{
			name: 'BrImage.State & Fit',
			entries: [
				{ key: 'State', value: "'idle' | 'loading' | 'loaded' | 'error'" },
				{ key: 'Fit', value: "'contain' | 'cover' | 'fill' | 'none' | 'scale-down'" },
			],
		},
		{
			name: 'BrImage.Loading, Decoding & FetchPriority',
			entries: [
				{ key: 'Loading', value: "'eager' | 'lazy'" },
				{ key: 'Decoding', value: "'async' | 'sync' | 'auto'" },
				{ key: 'FetchPriority', value: "'high' | 'low' | 'auto'" },
			],
		},
	],
	accessibility: {
		summary: 'Renders semantic <figure> and optional <figcaption>; sets aria-busy="true" while loading '
			+ 'and upgrades the frame to a focusable role="button" trigger only when preview is enabled and loaded.',
		aria: [
			{ attr: 'alt', description: 'Always present on <img> (defaults to empty string when omitted).' },
			{ attr: 'aria-busy="true"', description: 'Applied on <figure> and preview <dialog> while loading.' },
			{ attr: 'role="button" + tabindex="0"', description: 'Applied on [br:frame] when preview is enabled and the image is loaded.' },
		],
		keyboard: [
			{ keys: ['Enter', 'Space'], context: 'Frame (preview: true)', description: 'Opens the lightbox preview.' },
			{ keys: ['+', '-'], context: 'Lightbox', description: 'Zooms in or out by `zoomStep`.' },
			{ keys: ['0'], context: 'Lightbox', description: 'Resets zoom and pan offset.' },
			{ keys: ['Escape'], context: 'Lightbox', description: 'Closes the lightbox preview.' },
		],
	},
	related: [
		'video',
		'dialog',
		'icon',
		'tooltip',
		'button',
	],
	render: () => {
		const src = new State(demoImageUrl)
		const fit = new State<BrImageFit>(BrImage.Fit.Contain)
		const aspectRatio = new State('16 / 9')
		const preview = new State(false)
		const previewOpen = new State(false)
		const allowDownload = new State(false)
		const retryable = new State(true)
		const showCaption = new State(true)
		const caption = State.computed<ComponentChild[]>(() => (
			showCaption.value
				? [
					'Image by ',
					new BrLink({
						href: 'https://pixabay.com/users/kanenori-4749850/?utm_source=link-attribution&utm_medium=referral&utm_campaign=image&utm_content=10551747',
						target: BrLink.Target.Blank,
						rel: 'noopener noreferrer',
					}, ['Kanenori']),
					' from ',
					new BrLink({
						href: 'https://pixabay.com//?utm_source=link-attribution&utm_medium=referral&utm_campaign=image&utm_content=10551747',
						target: BrLink.Target.Blank,
						rel: 'noopener noreferrer',
					}, ['Pixabay']),
				]
				: []
		))

		const image = new BrImage({
			src,
			alt: 'Seiganto-ji pagoda and Nachi Falls in misty forest',
			fit,
			aspectRatio,
			preview,
			previewOpen,
			allowDownload,
			retryable,
			caption,
			style: {
				'max-width': '32rem',
			},
		})

		const fitRadios = FIT_OPTIONS.map(opt => {
			const checked = new State(opt.value === BrImage.Fit.Contain)
			checked.subscribe(v => v && fit.set(opt.value))
			return new BrRadioButton({
				name: 'demo-image-fit',
				value: opt.value,
				checked,
			}, [opt.label])
		})

		const ratioRadios = RATIO_OPTIONS.map(opt => {
			const checked = new State(opt.value === '16 / 9')
			checked.subscribe(v => v && aspectRatio.set(opt.value))
			return new BrRadioButton({
				name: 'demo-image-ratio',
				value: opt.value,
				checked,
			}, [opt.label])
		})

		return el('div', {
			attrs: { 'data-demo': 'stack' },
		}, [
			playground({
				preview: [image],
				status: [
					new BrElement('p', {}, [
						State.computed(() => (
							`fit=${fit.value}`
							+ ` • ratio=${aspectRatio.value}`
							+ ` • preview=${preview.value}`
							+ ` • previewOpen=${previewOpen.value}`
							+ ` • retryable=${retryable.value}`
						)),
					]),
				],
				controls: [
					controlField('Object Fit', fitRadios),
					controlField('Aspect Ratio', ratioRadios),
					controlField('Options', [
						new BrSwitch({
							name: 'demo-image-preview',
							checked: preview,
						}, ['Lightbox preview']),
						new BrSwitch({
							name: 'demo-image-download',
							checked: allowDownload,
						}, ['Allow download']),
						new BrSwitch({
							name: 'demo-image-retryable',
							checked: retryable,
						}, ['Retryable fallback']),
						new BrSwitch({
							name: 'demo-image-caption',
							checked: showCaption,
						}, ['Show caption']),
					]),
					controlField('Actions', [
						new BrButton({
							variant: [BrButton.Variant.Outlined],
							size: BrButton.Size.Small,
							events: {
								click: () => src.set('https://invalid.biru-ui.local/missing.png'),
							},
						}, ['Simulate Error']),
						new BrButton({
							variant: [BrButton.Variant.Outlined],
							size: BrButton.Size.Small,
							events: {
								click: () => src.set(demoImageUrl),
							},
						}, ['Restore Image']),
						new BrButton({
							variant: [BrButton.Variant.Outlined],
							size: BrButton.Size.Small,
							events: {
								click: () => image.reload(),
							},
						}, ['Reload']),
						new BrButton({
							variant: [BrButton.Variant.Outlined],
							size: BrButton.Size.Small,
							events: {
								click: () => image.openPreview(),
							},
						}, ['Open Preview']),
					]),
				],
			}),
		])
	},
}