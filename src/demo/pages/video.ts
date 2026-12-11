import type { DemoPage } from '../types'
import type { BrVideoControlsMode, BrVideoFit } from '../../components/video/video'
import { Movie } from '../../enums/icons.enum'
import { State } from '../../utils/state'
import { BrButton } from '../../components/button/button'
import { BrElement } from '../../components/element/element'
import { BrRadioButton } from '../../components/radio-button/radio-button'
import { BrSwitch } from '../../components/switch/switch'
import { BrVideo } from '../../components/video/video'
import { controlField, el, playground } from '../helpers'

const SAMPLE_VIDEO_URL = 'https://www.redmerah.com/_astro/271161_small.COr5lnGv.mp4'

const CONTROLS_OPTIONS: { label: string, value: boolean | BrVideoControlsMode }[] = [
	{ label: 'Custom', value: BrVideo.Controls.Custom },
	{ label: 'Native', value: BrVideo.Controls.Native },
	{ label: 'Hidden', value: false },
]

const FIT_OPTIONS: { label: string, value: BrVideoFit }[] = [
	{ label: 'Contain', value: BrVideo.Fit.Contain },
	{ label: 'Cover', value: BrVideo.Fit.Cover },
	{ label: 'Fill', value: BrVideo.Fit.Fill },
]

const RATE_OPTIONS: { label: string, value: number }[] = [
	{ label: '0.5x', value: 0.5 },
	{ label: '1x', value: 1 },
	{ label: '1.5x', value: 1.5 },
	{ label: '2x', value: 2 },
]

/** Demo page definition for `BrVideo`. */
export const videoPage: DemoPage = {
	id: 'video',
	category: 'Media',
	title: 'Video',
	subtitle: 'BrVideo',
	icon: Movie,
	keywords: [
		'video',
		'media',
		'player',
		'controls',
		'scrubber',
		'fullscreen',
		'pip',
		'captions',
		'playbackRate',
	],
	description: 'Custom-controlled HTML5 video player with floating HUD, '
		+ 'two-way playback State bindings, touch double-tap seeking, '
		+ 'keyboard shortcuts, and scoped BrVideo.Default support.',
	api: {
		importFrom: './components/video/video',
		exports: [
			'BrVideo',
			'type BrVideoOptions',
			'type BrVideoDefaultOptions',
			'type BrVideoParts',
			'type BrVideoSource',
			'type BrVideoTrack',
			'type BrVideoState',
			'type BrVideoFit',
			'type BrVideoPreload',
			'type BrVideoControlsMode',
			'type BrVideoCrossOrigin',
		],
		signatures: ['new BrVideo(options?: BrVideoOptions)'],
		extends: "BrElement<'div'>",
		extendsPageId: 'element',
		domElement: '<div> + <video>',
		rootClass: 'br:video',
		stylesheet: 'src/components/video/video.scss',
	},
	example: [
		{
			title: 'Custom Video Player with Reactive State Bindings',
			code: [
				"import { State } from './utils/state'",
				"import { BrVideo } from './components/video/video'",
				'',
				'const playing = new State(false)',
				'const currentTime = new State(0)',
				'const muted = new State(false)',
				'',
				'const player = new BrVideo({',
				`\tsrc: '${SAMPLE_VIDEO_URL}',`,
				"\tariaLabel: 'Sample video',",
				"\taspectRatio: '16 / 9',",
				'\tplaying,',
				'\tcurrentTime,',
				'\tmuted,',
				'\tallowDownload: true,',
				'})',
				'',
				'document.body.append(player.element())',
			].join('\n'),
		},
		{
			title: 'Scoped Defaults with BrVideo.Default',
			code: [
				"import { BrVideo } from './components/video/video'",
				'',
				'const gallery = new BrVideo.Default({',
				'\tfit: BrVideo.Fit.Cover,',
				'\tallowPip: false,',
				'\tautoHideDelay: 1800,',
				'}, {}, [',
				`\tnew BrVideo({ src: '${SAMPLE_VIDEO_URL}' }),`,
				'])',
			].join('\n'),
		},
	],
	guides: [
		{
			title: 'Floating Card HUD & Touch Double-Tap Seeking',
			paragraphs: [
				'`BrVideo` renders its controls inside a floating card (`[br:layer="controls"]`) '
					+ 'with timeline scrubber layered over `BrLinearProgressIndicator` buffer/buffering '
					+ 'progress, hover timestamp, Play/Pause/Replay, floating volume `BrPopover` '
					+ '(Mute toggle + horizontal slider), clickable remaining-time toggle, '
					+ 'Captions, themed `BrMenu` settings with nested '
					+ '`BrSubMenu`s, Picture-in-Picture, and Fullscreen, plus `BrCircularProgressIndicator` '
					+ 'while buffering.',
				'On touchscreens, tapping the canvas toggles play/pause (pausing and revealing '
					+ 'controls when hidden), while double-tapping the left or right third seeks '
					+ 'backward or forward by `doubleTapSeek` seconds (default `10s`) and accumulates '
					+ 'rapid consecutive taps into the feedback pill.',
			],
		},
		{
			title: 'Two-Way State Synchronization & Chrome Isolation',
			paragraphs: [
				'Passing `State` instances to `playing`, `currentTime`, `volume`, `muted`, '
					+ '`playbackRate`, `loop`, or `fullscreen` keeps external UI and the underlying '
					+ '`<video>` element synchronized without feedback loops.',
				'Internal buttons, sliders, and the settings popover are mounted inside '
					+ '`withoutDefaults()` so outer `BrButton.Default` or `BrSlider.Default` scopes '
					+ 'never alter player controls, while `BrVideo.Default` configures `BrVideo` options.',
			],
		},
	],
	inheritsArgs: "BrElementOptions<'div'>",
	options: [
		{
			name: 'src',
			type: 'OptionalStateData<string>',
			description: 'Direct video URL applied to the underlying <video> element.',
		},
		{
			name: 'sources',
			type: 'OptionalStateData<readonly BrVideoSource[]>',
			description: 'Ordered <source> entries rendered inside <video> for multi-format fallback.',
		},
		{
			name: 'tracks',
			type: 'OptionalStateData<readonly BrVideoTrack[]>',
			description: 'Subtitle/caption <track> descriptors; enables the captions button and menu.',
		},
		{
			name: 'poster',
			type: 'OptionalStateData<string>',
			description: 'Poster image URL displayed before playback starts.',
		},
		{
			name: 'preload',
			type: 'OptionalStateData<BrVideoPreload>',
			defaultValue: "'metadata'",
			description: "Native preload hint ('none', 'metadata', or 'auto').",
		},
		{
			name: 'fit',
			type: 'OptionalStateData<BrVideoFit>',
			defaultValue: "'contain'",
			description: "Object-fit mode on <video> ('contain', 'cover', or 'fill').",
		},
		{
			name: 'aspectRatio',
			type: 'OptionalStateData<string>',
			description: "Optional CSS aspect-ratio value (e.g. '16 / 9') to prevent layout shift.",
		},
		{
			name: 'playing / currentTime',
			type: 'OptionalStateData<boolean> / OptionalStateData<number>',
			defaultValue: 'false / 0',
			description: 'Two-way reactive play state and playback position in seconds.',
		},
		{
			name: 'volume / muted',
			type: 'OptionalStateData<number> / OptionalStateData<boolean>',
			defaultValue: '1 / false',
			description: 'Two-way reactive audio level in [0, 1] and mute flag.',
		},
		{
			name: 'playbackRate / loop',
			type: 'OptionalStateData<number> / OptionalStateData<boolean>',
			defaultValue: '1 / false',
			description: 'Two-way reactive playback speed multiplier and loop toggle.',
		},
		{
			name: 'fullscreen',
			type: 'OptionalStateData<boolean>',
			defaultValue: 'false',
			description: 'Two-way reactive fullscreen state synced with fullscreenchange.',
		},
		{
			name: 'controls',
			type: 'OptionalStateData<boolean | BrVideoControlsMode>',
			defaultValue: "'custom'",
			description: "Use 'custom' (or true) for Biru HUD, 'native' for browser controls, or false.",
		},
		{
			name: 'autoHideDelay',
			type: 'OptionalStateData<number>',
			defaultValue: '2500',
			description: 'Inactivity delay in ms before hiding HUD while playing (0 disables auto-hide; controls stay visible when paused).',
		},
		{
			name: 'seekStep / doubleTapSeek',
			type: 'OptionalStateData<number>',
			defaultValue: '5 / 10',
			description: 'Seconds skipped by Left/Right keys and J/L or touch double-tap.',
		},
		{
			name: 'playbackRates',
			type: 'OptionalStateData<readonly number[]>',
			defaultValue: '[0.5, 0.75, 1, 1.25, 1.5, 2]',
			description: 'Speed presets offered inside the settings popover.',
		},
		{
			name: 'allowFullscreen / allowPip / allowSpeed / allowDownload',
			type: 'OptionalStateData<boolean>',
			defaultValue: 'true / true / true / false',
			description: 'Feature toggles for fullscreen, Picture-in-Picture, speed menu, and download.',
		},
		{
			name: 'overlay',
			type: 'OptionalComponentChildren',
			description: 'Optional custom overlay children mounted above the video canvas.',
		},
		{
			name: 'parts',
			type: 'BrVideoParts',
			description: 'Per-part BrElementOptions overrides for internal video, controls, and overlay.',
		},
	],
	optionGroups: [
		{
			title: 'BrVideoSource & BrVideoTrack',
			options: [
				{
					name: 'src',
					type: 'string',
					description: 'Media source or track file URL.',
				},
				{
					name: 'type / media',
					type: 'string',
					description: 'Optional MIME type and media query on BrVideoSource.',
				},
				{
					name: 'label / kind / srclang / default',
					type: 'string / TextTrackKind / string / boolean',
					description: 'Track display label, kind (defaults to subtitles), language, and default flag.',
				},
			],
		},
	],
	methods: [
		{ name: 'play', signature: 'video.play()', returns: 'Promise<void>', description: 'Starts or resumes playback.' },
		{ name: 'pause', signature: 'video.pause()', returns: 'void', description: 'Pauses playback.' },
		{ name: 'togglePlay', signature: 'video.togglePlay()', returns: 'void', description: 'Toggles play/pause and restarts from 0 when ended.' },
		{ name: 'seek', signature: 'video.seek(seconds)', returns: 'void', description: 'Clamps and jumps to the given time in seconds.' },
		{ name: 'seekBy', signature: 'video.seekBy(delta)', returns: 'void', description: 'Shifts playback position by `delta` seconds.' },
		{ name: 'toggleMute', signature: 'video.toggleMute()', returns: 'void', description: 'Toggles mute state and updates `muted`.' },
		{ name: 'toggleFullscreen', signature: 'video.toggleFullscreen()', returns: 'Promise<void>', description: 'Toggles fullscreen on the `.br:video` container.' },
		{ name: 'togglePip', signature: 'video.togglePip()', returns: 'Promise<void>', description: 'Toggles Picture-in-Picture on `<video>`.' },
		{ name: 'videoElement', signature: 'video.videoElement', returns: 'HTMLVideoElement | undefined', description: 'Raw `<video>` element escape hatch.' },
		{ name: 'isPlaying / isPaused / isEnded / isBuffering', signature: 'video.isPlaying', returns: 'boolean', description: 'Live playback status getters.' },
		{ name: 'duration / currentTime / volume / playbackRate', signature: 'video.currentTime', returns: 'number', description: 'Live numeric media state getters.' },
	],
	constants: [
		{
			name: 'BrVideo.Classes & Attributes',
			entries: [
				{ key: 'Classes.Video', value: "'br:video'" },
				{ key: 'Attributes.State', value: "'br:state'" },
				{ key: 'Attributes.Controls', value: "'br:controls'" },
				{ key: 'Attributes.Fit', value: "'br:fit'" },
			],
		},
		{
			name: 'BrVideo.State',
			entries: [
				{ key: 'Idle', value: "'idle'" },
				{ key: 'Playing', value: "'playing'" },
				{ key: 'Paused', value: "'paused'" },
				{ key: 'Ended', value: "'ended'" },
				{ key: 'Error', value: "'error'" },
			],
		},
		{
			name: 'BrVideo.Fit & Controls',
			entries: [
				{ key: 'Fit.Contain / Cover / Fill', value: "'contain' | 'cover' | 'fill'" },
				{ key: 'Controls.Custom / Native', value: "'custom' | 'native'" },
				{ key: 'Preload.None / Metadata / Auto', value: "'none' | 'metadata' | 'auto'" },
			],
		},
	],
	accessibility: {
		summary: 'Root renders with `role="region"` and `tabindex="0"` for focusable keyboard shortcuts; '
			+ 'settings open in a `role="menu"` `BrPopover` with `menuitemradio` and `menuitemcheckbox` controls.',
		aria: [
			{ attr: 'role="region"', description: 'Identifies the video player landmark when focused.' },
			{ attr: 'aria-busy="true"', description: 'Applied while the media element is buffering or stalled.' },
			{ attr: 'aria-pressed', description: 'Tracks mute, captions, PiP, and fullscreen toggle button states.' },
			{ attr: 'aria-valuetext', description: 'Exposes formatted scrubber time and volume percentage.' },
		],
		keyboard: [
			{ keys: ['Space', 'K'], description: 'Play or pause playback.' },
			{ keys: ['ArrowLeft', 'ArrowRight'], description: 'Seek backward or forward by `seekStep` (default 5s).' },
			{ keys: ['J', 'L'], description: 'Seek backward or forward by `doubleTapSeek` (default 10s).' },
			{ keys: ['ArrowUp', 'ArrowDown'], description: 'Adjust volume by ±5%.' },
			{ keys: ['M', 'F', 'C'], description: 'Toggle mute, fullscreen, or captions.' },
			{ keys: ['0–9', 'Home', 'End'], description: 'Jump to 0%–90%, start, or end of video.' },
		],
	},
	related: [
		'image',
		'menu',
		'circular-progress-indicator',
		'linear-progress-indicator',
		'slider',
		'button',
	],
	render: () => {
		const playing = new State(false)
		const currentTime = new State(0)
		const volume = new State(1)
		const muted = new State(false)
		const playbackRate = new State(1)
		const loop = new State(false)
		const allowDownload = new State(true)
		const controls = new State<boolean | BrVideoControlsMode>(BrVideo.Controls.Custom)
		const fit = new State<BrVideoFit>(BrVideo.Fit.Contain)

		const video = new BrVideo({
			src: SAMPLE_VIDEO_URL,
			ariaLabel: 'Sample showcase video',
			aspectRatio: '16 / 9',
			playing,
			currentTime,
			volume,
			muted,
			playbackRate,
			loop,
			allowDownload,
			controls,
			fit,
			style: {
				'max-width': '40rem',
			},
		})

		const controlsRadios = CONTROLS_OPTIONS.map(opt => {
			const checked = new State(opt.value === BrVideo.Controls.Custom)
			checked.subscribe(v => v && controls.set(opt.value))
			return new BrRadioButton({
				name: 'demo-video-controls',
				value: String(opt.value),
				checked,
			}, [opt.label])
		})

		const fitRadios = FIT_OPTIONS.map(opt => {
			const checked = new State(opt.value === BrVideo.Fit.Contain)
			checked.subscribe(v => v && fit.set(opt.value))
			return new BrRadioButton({
				name: 'demo-video-fit',
				value: opt.value,
				checked,
			}, [opt.label])
		})

		const rateButtons = RATE_OPTIONS.map(opt => (
			new BrButton({
				variant: State.computed<((typeof BrButton.Variant)[keyof typeof BrButton.Variant])[]>(
					() => (
						Math.abs(playbackRate.value - opt.value) < 0.001
							? [BrButton.Variant.Filled]
							: [BrButton.Variant.Outlined]
					)
				),
				size: BrButton.Size.Small,
				events: { click: () => playbackRate.set(opt.value) },
			}, [opt.label])
		))

		return el('div', {
			attrs: { 'data-demo': 'stack' },
		}, [
			playground({
				preview: [video],
				status: [
					new BrElement('p', {}, [
						State.computed(() => (
							`playing=${playing.value}`
							+ ` • time=${currentTime.value.toFixed(1)}s`
							+ ` • volume=${Math.round(volume.value * 100)}%`
							+ ` • muted=${muted.value}`
							+ ` • rate=${playbackRate.value}x`
						)),
					]),
				],
				controls: [
					controlField('Controls Mode', controlsRadios),
					controlField('Object Fit', fitRadios),
					controlField('Playback Rate', rateButtons),
					controlField('Imperative Controls', [
						new BrButton({
							variant: [BrButton.Variant.Outlined],
							size: BrButton.Size.Small,
							events: { click: () => video.togglePlay() },
						}, ['Toggle Play']),
						new BrButton({
							variant: [BrButton.Variant.Outlined],
							size: BrButton.Size.Small,
							events: { click: () => video.seekBy(-5) },
						}, ['-5s']),
						new BrButton({
							variant: [BrButton.Variant.Outlined],
							size: BrButton.Size.Small,
							events: { click: () => video.seekBy(5) },
						}, ['+5s']),
						new BrButton({
							variant: [BrButton.Variant.Outlined],
							size: BrButton.Size.Small,
							events: { click: () => video.toggleMute() },
						}, ['Toggle Mute']),
					]),
					controlField('Flags', [
						new BrSwitch({
							name: 'demo-video-loop',
							checked: loop,
						}, ['Loop']),
						new BrSwitch({
							name: 'demo-video-muted',
							checked: muted,
						}, ['Muted']),
						new BrSwitch({
							name: 'demo-video-download',
							checked: allowDownload,
						}, ['Allow download']),
					]),
				],
			}),
		])
	},
}
