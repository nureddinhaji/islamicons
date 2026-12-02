import assert from 'node:assert/strict'
import {readdirSync, readFileSync} from 'node:fs'
import {test} from 'node:test'

import {createSSRApp, h} from 'vue'
import {renderToString} from 'vue/server-renderer'

import {DEFAULT_STROKE_WIDTH, frame_scale} from '../../../src/lib/frame.js'
import {read_icon} from '../../../src/lib/icon-file.js'
import * as components from '../dist/index.js'

const svg_dir = new URL('../../svg/icons/', import.meta.url)
const {Mosque} = components

const render = app => {
    app.config.warnHandler = message => assert.fail(`Vue warned: ${message}`)
    return renderToString(app)
}
const markup = (component, props = {}, slot) => render(createSSRApp({render: () => h(component, props, slot)}))
// Node's `vue` is the full build, so a template string compiles at runtime, as an SFC's template would.
const template = (source, data = {}) => render(createSSRApp({components: {Mosque}, template: source, data: () => data}))
// `<path …></path>` back to the file's `<path …/>`, so the house reader can parse it.
const as_file = html => html.replace(/<(\w+)([^<>]*)><\/\1>/g, '<$1$2/>')
const plain = attrs => ({...attrs})
const shapes_of = elements => elements.map(({tag, attrs}) => [tag, plain(attrs)])

function root_of(html) {
    const tag = /^<svg([^>]*)>/.exec(html)[1]
    return Object.fromEntries([...tag.matchAll(/([\w:-]+)="([^"]*)"/g)].map(([, name, value]) => [name, value]))
}

test('every icon renders its package file, plus the class and aria-hidden', async () => {
    const files = readdirSync(svg_dir).filter(file => file.endsWith('.svg'))
    const rendered = []
    for (const component of Object.values(components)) rendered.push(read_icon(as_file(await markup(component))))
    const names = rendered.map(({root}) => /^islamicon islamicon-([a-z0-9-]+)$/.exec(root.class)[1])
    assert.deepEqual(names.toSorted(), files.map(file => file.slice(0, -'.svg'.length)).toSorted())
    for (const [index, {root, elements, problems}] of rendered.entries()) {
        const name = names[index]
        const file = read_icon(readFileSync(new URL(`${name}.svg`, svg_dir), 'utf8'))
        assert.deepEqual(problems, [], name)
        assert.deepEqual(plain(root), {...plain(file.root), 'aria-hidden': 'true'}, name)
        assert.deepEqual(shapes_of(elements), shapes_of(file.elements), name)
    }
})

test('rendering logs nothing, at the default stroke or another', async t => {
    const logged = []
    t.mock.method(console, 'error', (...args) => logged.push(args.join(' ')))
    t.mock.method(console, 'warn', (...args) => logged.push(args.join(' ')))
    for (const component of Object.values(components)) {
        await renderToString(createSSRApp({render: () => h(component)}))
        await renderToString(
            createSSRApp({render: () => h(component, {strokeWidth: 2}, {default: () => h('title', 'x')})}),
        )
    }
    assert.deepEqual(logged, [])
})

test('size, colour, class and other props reach the root', async () => {
    const root = root_of(await markup(Mosque, {size: 32, color: '#1f6b55', class: 'text-x', id: 'm', 'data-x': '1'}))
    assert.equal(root.width, '32')
    assert.equal(root.height, '32')
    // Vue's server renderer ends every declaration with `;`.
    assert.equal(root.style, 'color:#1f6b55;')
    assert.equal(root.stroke, 'currentColor')
    assert.equal(root.class, 'islamicon islamicon-mosque text-x')
    assert.equal(root.id, 'm')
    assert.equal(root['data-x'], '1')
})

test("the user's own props win over the component's", async () => {
    const root = root_of(await markup(Mosque, {width: 10, 'aria-hidden': 'false', style: {opacity: 0.5}}))
    assert.equal(root.width, '10')
    assert.equal(root['aria-hidden'], 'false')
    assert.equal(root.style, 'opacity:0.5;')
})

test('a style of their own keeps its colour, and the color prop wins over it', async () => {
    assert.equal(root_of(await markup(Mosque, {style: {color: 'blue'}})).style, 'color:blue;')
    assert.equal(
        root_of(await markup(Mosque, {color: 'red', style: {color: 'blue', opacity: 0.5}})).style,
        'color:red;opacity:0.5;',
    )
    assert.equal(root_of(await template('<Mosque color="red" style="color: blue" />')).style, 'color:red;')
})

test('an icon is decorative unless something names it', async () => {
    const labelled = root_of(await markup(Mosque, {'aria-label': 'مسجد'}))
    assert.equal(labelled.role, 'img')
    assert.equal(labelled['aria-hidden'], undefined)

    const titled = root_of(await markup(Mosque, {title: 'مسجد'}))
    assert.equal(titled.role, 'img')
    assert.equal(titled['aria-hidden'], undefined)

    const presentation = root_of(await markup(Mosque, {role: 'presentation'}))
    assert.equal(presentation.role, 'presentation')
    assert.equal(presentation['aria-hidden'], undefined)

    const with_children = await template('<Mosque><title>مسجد</title></Mosque>')
    assert.equal(root_of(with_children)['aria-hidden'], undefined)
    assert.match(with_children, /<title>مسجد<\/title><\/svg>$/)
})

test('an attribute bound to undefined counts as not passed', async () => {
    const unnamed = root_of(await markup(Mosque, {'aria-label': undefined, role: undefined, 'aria-hidden': undefined}))
    assert.equal(unnamed['aria-hidden'], 'true')
    assert.equal(unnamed.role, undefined)
    assert.equal(root_of(await markup(Mosque, {'aria-label': 'مسجد', role: undefined})).role, 'img')
})

test('null attributes and a slot that renders nothing name nothing either', async () => {
    const unnamed = root_of(await markup(Mosque, {'aria-label': null, role: null, 'aria-hidden': null}))
    assert.equal(unnamed['aria-hidden'], 'true')
    assert.equal(unnamed.role, undefined)
    assert.equal(root_of(await markup(Mosque, {'aria-label': 'مسجد', role: null})).role, 'img')
    const empty_title = await template('<Mosque><title v-if="label">{{ label }}</title></Mosque>', {label: ''})
    assert.equal(root_of(empty_title)['aria-hidden'], 'true')
})

test('a listener reaches the svg element', () => {
    const on_click = () => {}
    const props = {size: 24, color: 'currentColor', strokeWidth: DEFAULT_STROKE_WIDTH, absoluteStrokeWidth: false}
    const vnode = Mosque(props, {attrs: {onClick: on_click}, slots: {}})
    assert.equal(vnode.type, 'svg')
    assert.equal(vnode.props.onClick, on_click)
})

test('the default stroke draws the file as it is', async () => {
    for (const props of [{strokeWidth: DEFAULT_STROKE_WIDTH}, {absoluteStrokeWidth: true, size: 24}]) {
        const html = await markup(Mosque, props)
        assert.doesNotMatch(html, /<g/)
        assert.equal(root_of(html)['stroke-width'], '1.5')
    }
})

test('another stroke rescales the shapes about the centre, as the site does', async () => {
    const html = await markup(Mosque, {strokeWidth: 2})
    const [, ratio, offset, inner] = /<g transform="matrix\(([\d.]+) 0 0 \1 ([\d.-]+) \2\)" stroke-width="([\d.]+)">/
        .exec(html)
        .map(Number)
    assert.equal(ratio, frame_scale(2) / frame_scale(DEFAULT_STROKE_WIDTH))
    assert.ok(Math.abs(offset - (12 - 12 * ratio)) < 1e-9)
    assert.ok(Math.abs(inner * ratio - 2) < 1e-9)
    assert.equal(root_of(html)['stroke-width'], '2')
})

test('an absolute stroke keeps its pixels at any size', async () => {
    assert.equal(root_of(await markup(Mosque, {absoluteStrokeWidth: true, size: 48}))['stroke-width'], '0.75')
    assert.equal(root_of(await markup(Mosque, {absoluteStrokeWidth: true, size: '2rem'}))['stroke-width'], '1.5')
})

test('templates may write the props in kebab case, and a bare boolean reads as true', async () => {
    assert.equal(await template('<Mosque stroke-width="2" />'), await markup(Mosque, {strokeWidth: 2}))
    assert.equal(root_of(await template('<Mosque absolute-stroke-width :size="48" />'))['stroke-width'], '0.75')
})
