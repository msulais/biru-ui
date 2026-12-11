import type { DemoPage } from '../types'
import type { BrExpanderSize, BrExpanderVariant } from '../../components/expander/expander'
import { ExpandAll, Info, Settings } from '../../enums/icons.enum'
import { State } from '../../utils/state'
import { BrElement } from '../../components/element/element'
import { BrExpander } from '../../components/expander/expander'
import { BrIcon } from '../../components/icon/icon'
import { BrRadioButton } from '../../components/radio-button/radio-button'
import { BrSwitch } from '../../components/switch/switch'
import { controlField, el, playground, sectionBlock } from '../helpers'

const VARIANTS: { label: string, value: BrExpanderVariant }[] = [
	{ label: 'Elevated', value: BrExpander.Variant.Elevated },
	{ label: 'Outlined', value: BrExpander.Variant.Outlined },
	{ label: 'Tonal', value: BrExpander.Variant.Tonal },
	{ label: 'Transparent', value: BrExpander.Variant.Transparent },
]

const SIZES: { label: string, value: BrExpanderSize }[] = [
	{ label: 'Small', value: BrExpander.Size.Small },
	{ label: 'Medium', value: BrExpander.Size.Medium },
]

/** Demo page definition for `BrExpander`. */
export const expanderPage: DemoPage = {
	id: 'expander',
	category: 'Layout',
	title: 'Expander',
	subtitle: 'BrExpander',
	icon: ExpandAll,
	keywords: [
		'expander',
		'accordion',
		'details',
		'summary',
		'disclosure',
		'collapse',
		'collapsible',
		'layout',
	],
	description: 'Collapsible disclosure container built on native <details> and <summary> '
		+ 'with title, subtitle, leading, trailing, optional rotating chevron, and native [name] '
		+ 'accordion grouping.',
	api: {
		importFrom: './components/expander/expander',
		exports: [
			'BrExpander',
			'type BrExpanderVariant',
			'type BrExpanderSize',
			'type BrExpanderSlot',
			'type BrExpanderParts',
			'type BrExpanderOptions',
			'type BrExpanderDefaultOptions',
		],
		signatures: [
			'new BrExpander(options?: BrExpanderOptions, children?: OptionalComponentChildren)',
			'new BrExpander.Default(defaults: BrExpanderDefaultOptions, options: BrDefaultProviderOptions, children?: BrDefaultChildren)',
		],
		extends: "BrElement<'details'>",
		extendsPageId: 'element',
		domElement: '<details class="br:expander">',
		rootClass: 'br:expander',
		stylesheet: 'src/components/expander/expander.scss',
	},
	example: [
		{
			title: 'Basic Expander & Native Accordion Group',
			code: [
				"import { BrExpander } from './components/expander/expander'",
				"import { BrElement } from './components/element/element'",
				"import { BrIcon } from './components/icon/icon'",
				"import { Settings } from './enums/icons.enum'",
				'',
				'const expander = new BrExpander({',
				'\tname: \'settings-group\',',
				'\tleading: new BrIcon(Settings),',
				'\ttitle: \'General settings\',',
				'\tsubtitle: \'Language, timezone, and startup behavior\',',
				'\ttrailing: \'3 options\',',
				'}, [',
				'\tnew BrElement(\'p\', {}, [\'Configure general application preferences here.\']),',
				'])',
				'',
				'document.body.append(expander.element())',
			].join('\n'),
		},
	],
	options: [
		{ name: 'title', type: 'BrExpanderSlot', description: 'Primary header title slot inside <summary>.' },
		{ name: 'subtitle', type: 'BrExpanderSlot', description: 'Optional secondary subtitle below title.' },
		{ name: 'leading', type: 'BrExpanderSlot', description: 'Optional leading slot before header text.' },
		{ name: 'trailing', type: 'BrExpanderSlot', description: 'Optional trailing slot before the chevron indicator.' },
		{ name: 'open', type: 'OptionalStateData<boolean>', description: 'Controlled or initial open state of <details> (default false).' },
		{ name: 'name', type: 'OptionalStateData<string>', description: 'Native <details name> attribute for exclusive accordion grouping.' },
		{ name: 'hideIcon', type: 'OptionalStateData<boolean>', description: 'Hides the default rotating chevron indicator (default false).' },
		{ name: 'disabled', type: 'OptionalStateData<boolean>', description: 'Disables toggling and applies aria-disabled="true" (default false).' },
		{ name: 'variant', type: 'OptionalStateData<BrExpanderVariant>', description: 'Visual surface preset: elevated (default), outlined, tonal, or transparent.' },
		{ name: 'size', type: 'OptionalStateData<BrExpanderSize>', description: 'Padding preset: small or medium (default).' },
		{ name: 'onToggle', type: '(open: boolean, ev: Event) => unknown', description: 'Callback invoked whenever <details> toggles.' },
		{ name: 'parts', type: 'BrExpanderParts', description: 'Optional BrElementOptions overrides for internal slots.' },
	],
	related: ['card', 'list', 'tabs'],
	render() {
		const variant = new State<BrExpanderVariant>(BrExpander.Variant.Elevated)
		const size = new State<BrExpanderSize>(BrExpander.Size.Medium)
		const open = new State(true)
		const hideIcon = new State(false)
		const disabled = new State(false)

		const variantRadios = VARIANTS.map(v => {
			const checked = new State(v.value === BrExpander.Variant.Elevated)
			checked.subscribe(on => on && variant.set(v.value))
			return new BrRadioButton({
				name: 'demo-expander-variant',
				value: v.value,
				checked,
			}, [v.label])
		})

		const sizeRadios = SIZES.map(s => {
			const checked = new State(s.value === BrExpander.Size.Medium)
			checked.subscribe(on => on && size.set(s.value))
			return new BrRadioButton({
				name: 'demo-expander-size',
				value: s.value,
				checked,
			}, [s.label])
		})

		const preview = el('div', {
			style: { display: 'flex', 'flex-direction': 'column', gap: '0.75rem', width: '100%' },
		}, [
			new BrExpander({
				variant,
				size,
				open,
				hideIcon,
				disabled,
				leading: new BrIcon(Settings),
				title: 'Interactive Expander',
				subtitle: 'Built on native <details> and <summary>',
				trailing: State.computed(() => (open.value ? 'Open' : 'Closed')),
			}, [
				new BrElement('p', {}, [
					'This body expands downward and rotates the chevron icon smoothly via CSS rotate.',
				]),
			]),
		])

		const accordionDemo = el('div', {
			style: { display: 'flex', 'flex-direction': 'column', gap: '0.5rem', width: '100%' },
		}, [
			new BrExpander({
				name: 'demo-faq',
				variant: BrExpander.Variant.Outlined,
				leading: new BrIcon(Info),
				title: 'First accordion item',
				subtitle: 'Uses native [name="demo-faq"]',
				open: true,
			}, [
				new BrElement('p', {}, ['Opening another item with the same name closes this one automatically.']),
			]),
			new BrExpander({
				name: 'demo-faq',
				variant: BrExpander.Variant.Outlined,
				leading: new BrIcon(Info),
				title: 'Second accordion item',
				subtitle: 'Exclusive grouping handled by the browser',
			}, [
				new BrElement('p', {}, ['No extra wrapper component required.']),
			]),
		])

		return el('div', { attrs: { 'data-demo': 'stack' } }, [
			playground({
				preview: [preview],
				controls: [
					controlField('Variant', variantRadios),
					controlField('Size', sizeRadios),
					controlField('Options', [
						new BrSwitch({ checked: open }, ['Open']),
						new BrSwitch({ checked: hideIcon }, ['Hide icon']),
						new BrSwitch({ checked: disabled }, ['Disabled']),
					]),
				],
			}),
			sectionBlock(
				'Native Accordion Grouping',
				[accordionDemo],
				'Pass the same name attribute to sibling BrExpander instances so the browser keeps only one open at a time.'
			),
		])
	},
}
