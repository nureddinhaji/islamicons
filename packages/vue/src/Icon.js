import {Comment, h} from 'vue'

// Mirrors src/lib/frame.js: shapes arrive framed for 1.5, and another stroke rescales them about the centre.
const DEFAULT_STROKE_WIDTH = 1.5
const frame_scale = stroke_width => 1.1 - stroke_width / 20
// (1.6 * 24) / 24 is 1.6000000000000003 in floating point; 4 decimals, as frame.js writes coordinates.
const round = value => Math.round(value * 10000) / 10000
const names_itself = key => key === 'role' || key === 'title' || key.startsWith('aria-')

export default function create_icon(name, component_name, nodes) {
    const icon = (
        {size, color, strokeWidth: stroke_width, absoluteStrokeWidth: absolute_stroke_width},
        {attrs, slots},
    ) => {
        const {class: class_name, style, ...rest} = attrs
        // An attribute bound to undefined or null renders nothing, so here it neither names the icon nor overrides role/aria-hidden.
        const given = Object.fromEntries(Object.entries(rest).filter(([, value]) => value != null))
        const children = slots.default?.() ?? []
        // A `v-if` that renders nothing still leaves a comment in the slot, which names nothing.
        const named_by_slot = children.some(node => node.type !== Comment)
        const drawn_width = round(
            absolute_stroke_width && Number(size) > 0
                ? (Number(stroke_width) * 24) / Number(size)
                : Number(stroke_width),
        )
        const ratio = frame_scale(drawn_width) / frame_scale(DEFAULT_STROKE_WIDTH)
        const offset = 12 - 12 * ratio
        const decorative = !named_by_slot && !Object.keys(given).some(names_itself)
        const labelled_by_text =
            !('role' in given) && Boolean(given['aria-label'] || given['aria-labelledby'] || given.title)
        // Kebab-case keys throughout: Vue writes an SVG attribute under its literal key, so `strokeWidth` would be dead.
        const shapes = nodes.map(([tag, shape_attrs]) => h(tag, shape_attrs))
        const body =
            ratio === 1
                ? shapes
                : [
                      h(
                          'g',
                          {
                              transform: `matrix(${ratio} 0 0 ${ratio} ${offset} ${offset})`,
                              'stroke-width': drawn_width / ratio,
                          },
                          shapes,
                      ),
                  ]
        // Colour goes through CSS `color`, so the solid parts (fill="currentColor") follow it with the strokes.
        const styled = color === 'currentColor' ? style : [style, {color}]
        return h(
            'svg',
            {
                xmlns: 'http://www.w3.org/2000/svg',
                width: size,
                height: size,
                viewBox: '0 0 24 24',
                fill: 'none',
                stroke: 'currentColor',
                'stroke-width': drawn_width,
                'stroke-linecap': 'round',
                'stroke-linejoin': 'round',
                overflow: 'visible',
                class: ['islamicon', `islamicon-${name}`, class_name],
                // Left out when empty: Vue's server renderer writes style="" for an undefined style.
                ...(styled == null ? {} : {style: styled}),
                role: labelled_by_text ? 'img' : undefined,
                'aria-hidden': decorative ? 'true' : undefined,
                ...given,
            },
            [...body, ...children],
        )
    }
    // Declared, so templates may write them in kebab case and a bare `absolute-stroke-width` reads as true.
    icon.props = {
        size: {type: [Number, String], default: 24},
        color: {type: String, default: 'currentColor'},
        strokeWidth: {type: [Number, String], default: DEFAULT_STROKE_WIDTH},
        absoluteStrokeWidth: Boolean,
    }
    // The root is built here: Vue's own merge would let the user's style colour beat the `color` prop.
    icon.inheritAttrs = false
    icon.displayName = component_name
    return icon
}
