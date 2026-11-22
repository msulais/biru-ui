import type { DemoPage } from '../types'
import { OpenInFull } from '../../enums/icons.enum'
import { State } from '../../utils/state'
import { BrCheckBox } from '../../components/checkbox'
import { BrIcon } from '../../components/icon'
import { BrLinkButton } from '../../components/link-button'
import { BrParagraph } from '../../components/paragraph'
import { BrRadioButton } from '../../components/radio-button'
import { BrSwitch } from '../../components/switch'
import { BrText } from '../../components/text'
import { controlField, el, playground } from '../helpers'

type _Variant = (typeof BrLinkButton.Variant)[keyof typeof BrLinkButton.Variant]
type _Size = (typeof BrLinkButton.Size)[keyof typeof BrLinkButton.Size]
type _Target = (typeof BrLinkButton.Target)[keyof typeof BrLinkButton.Target] | (string & {})

const VARIANTS: { label: string, value: _Variant }[] = [
	{ label: 'Filled', value: BrLinkButton.Variant.Filled },
	{ label: 'Tonal', value: BrLinkButton.Variant.Tonal },
	{ label: 'Colored', value: BrLinkButton.Variant.Colored },
	{ label: 'Transparent', value: BrLinkButton.Variant.Transparent },
	{ label: 'Outlined', value: BrLinkButton.Variant.Outlined },
	{ label: 'Icon', value: BrLinkButton.Variant.Icon },
]

const SIZES: { label: string, value: _Size }[] = [
	{ label: 'Small', value: BrLinkButton.Size.Small },
	{ label: 'Medium', value: BrLinkButton.Size.Medium },
	{ label: 'Large', value: BrLinkButton.Size.Large },
]

/** Demo page definition for `BrLinkButton`. */
export const linkButtonPage: DemoPage = {
	id: 'link-button',
	category: 'Actions',
	title: 'Link Button',
	subtitle: 'BrLinkButton',
	icon: OpenInFull,
	description: 'Anchor element styled identically to BrButton. When disabled is true, '
		+ 'aria-disabled="true" is applied and href is automatically removed.',
	example: [
		"import { OpenInFull } from './enums/icons.enum'",
		"import { State } from './utils/state'",
		"import { BrRouter } from './router'",
		"import { BrIcon } from './components/icon'",
		"import { BrLinkButton } from './components/link-button'",
		"import { BrText } from './components/text'",
		'',
		'const router = new BrRouter()',
		'const disabled = new State(false)',
		'',
		'const navBtn = new BrLinkButton([',
		'\tnew BrIcon(OpenInFull),',
		"\tnew BrText('Open Dialog Docs'),",
		'], {',
		'\trouter,',
		"\thref: '/dialog',",
		'\tvariant: [BrLinkButton.Variant.Tonal, BrLinkButton.Variant.Colored],',
		'\tsize: BrLinkButton.Size.Medium,',
		'\tdisabled,',
		'})',
		'',
		'document.body.append(navBtn.element())',
	].join('\n'),
	options: [
		{
			name: 'variant',
			type: 'OptionalStateData<Variant[]>',
			defaultValue: '[Colored]',
			description: 'Visual preset list applied to br:variant.',
		},
		{
			name: 'size',
			type: 'OptionalStateData<Size>',
			defaultValue: 'medium',
			description: 'Size preset: small, medium, or large.',
		},
		{
			name: 'disabled',
			type: 'OptionalStateData<boolean>',
			defaultValue: 'false',
			description: 'Sets aria-disabled="true" and removes href while true.',
		},
		{
			name: 'href / target / rel',
			type: 'OptionalStateData<string>',
			description: 'Standard anchor navigation attributes inherited from BrLinkOptions.',
		},
	],
	render: (router) => {
		const disabled = new State(false)
		const blank = new State(false)
		const activeSize = new State<_Size>(BrLinkButton.Size.Medium)
		const variantStates = new Map<_Variant, State<boolean>>([
			[BrLinkButton.Variant.Filled, new State(false)],
			[BrLinkButton.Variant.Tonal, new State(true)],
			[BrLinkButton.Variant.Colored, new State(true)],
			[BrLinkButton.Variant.Transparent, new State(false)],
			[BrLinkButton.Variant.Outlined, new State(false)],
			[BrLinkButton.Variant.Icon, new State(false)],
		])

		const activeVariants = State.merge(() => (
			VARIANTS
				.filter(v => variantStates.get(v.value)?.value)
				.map(v => v.value)
		))

		const preview = new BrLinkButton([
			new BrIcon(OpenInFull),
			new BrText('Jump to Overview'),
		], {
			router,
			href: '/',
			target: State.merge<_Target>(() => (
				blank.value ? BrLinkButton.Target.Blank : BrLinkButton.Target.Self
			)),
			rel: State.merge<string | undefined>(() => (
				blank.value ? 'noopener noreferrer' : undefined
			)),
			variant: activeVariants,
			size: activeSize,
			disabled,
		})

		const variantChecks = VARIANTS.map(v => (
			new BrCheckBox([new BrText(v.label)], {
				name: `demo-lbtn-var-${v.value}`,
				checked: variantStates.get(v.value),
			})
		))

		const sizeRadios = SIZES.map(s => {
			const checked = new State(s.value === BrLinkButton.Size.Medium)
			checked.subscribe(v => v && activeSize.set(s.value))
			return new BrRadioButton([new BrText(s.label)], {
				name: 'demo-link-button-size',
				value: s.value,
				checked,
			})
		})

		return el('div', [
			playground({
				preview: [preview],
				status: [
					new BrParagraph([
						new BrText(State.merge(() => (
							`Variants: [${activeVariants.value.join(', ') || 'none'}] • `
							+ `Disabled: ${disabled.value}`
						))),
					]),
				],
				controls: [
					controlField('Variants', variantChecks),
					controlField('Size', sizeRadios),
					controlField('Navigation', [
						new BrSwitch([new BrText('Open in _blank')], {
							name: 'demo-lbtn-blank',
							checked: blank,
						}),
						new BrSwitch([new BrText('Disabled (removes href)')], {
							name: 'demo-lbtn-disabled',
							checked: disabled,
						}),
					]),
				],
			}),
		], {
			attrs: { 'data-demo': 'stack' },
		})
	},
}
