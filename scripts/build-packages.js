// Writes the packages' generated files from icons/; run through `pnpm build:packages`. Usage: node scripts/build-packages.js [dir]
import {copyFileSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync} from 'node:fs'
import path from 'node:path'
import {fileURLToPath} from 'node:url'

import {ICON_INDEX_FILE} from '../src/lib/constants.svelte.js'
import {frame_inner, svg_document} from '../src/lib/frame.js'
import {icon_inner, read_icon, to_pascal_case} from '../src/lib/icon-file.js'
import {read_catalog} from './icon-catalog.js'
import {icon_index} from './llms-txt.js'

const root = fileURLToPath(new URL('..', import.meta.url))
const icons_dir = path.join(root, 'icons')
const out = path.resolve(process.argv[2] || path.join(root, 'packages'))
const react_sources = path.join(root, 'packages', 'react', 'src')
const vue_sources = path.join(root, 'packages', 'vue', 'src')

const read_json = file => JSON.parse(readFileSync(path.join(icons_dir, file), 'utf8'))
const categories = read_json('_categories.json')
const category_of = new Map(categories.flatMap(category => category.icons.map(name => [name, category.id])))

function read_package_icon(name) {
    const art = icon_inner(readFileSync(path.join(icons_dir, `${name}.svg`), 'utf8'), name)
    const framed = frame_inner(art)
    const file = `${svg_document(framed, name)}\n`
    const {elements, problems} = read_icon(file)
    if (problems.length || !elements.length) throw new Error(`${name}: ${problems[0] ?? 'framed file has no shapes'}`)
    const category = category_of.get(name)
    if (!category) throw new Error(`${name}: not listed in _categories.json`)
    const {title, title_en, tags} = read_json(`${name}.json`)
    const nodes = elements.map(({tag, attrs}) => [tag, {...attrs}])
    return {name, component: to_pascal_case(name), framed, file, nodes, meta: {title, title_en, category, tags}}
}

// Emptied first, so a removed or renamed icon never lingers in a package.
function fresh_dir(dir) {
    rmSync(dir, {recursive: true, force: true})
    mkdirSync(dir, {recursive: true})
    return dir
}

function write_svg_package(icons, dir) {
    const files_dir = fresh_dir(path.join(dir, 'icons'))
    for (const icon of icons) writeFileSync(path.join(files_dir, `${icon.name}.svg`), icon.file)
    const data = {icons: Object.fromEntries(icons.map(icon => [icon.name, icon.meta])), categories}
    writeFileSync(path.join(dir, 'icons.json'), `${JSON.stringify(data, null, 2)}\n`)
    copyFileSync(path.join(root, 'LICENSE'), path.join(dir, 'LICENSE'))
}

// The editor hover shows this file on white, so the black currentColor ink stays visible in dark themes.
const preview = icon =>
    Buffer.from(icon.file.replace('<svg ', '<svg style="background:#fff;border-radius:2px" ')).toString('base64')

// The editor hover for each component, in the component packages: titles, the icon's page on the site, and a preview.
const hover_lines = icon => [
    `${icon.meta.title} (${icon.meta.title_en}): https://islamicons.org/?icon=${icon.name}`,
    '',
    `![${icon.meta.title_en}](data:image/svg+xml;base64,${preview(icon)})`,
]

const svelte_component = icon => `<svelte:options namespace="svg" />

<!--
@component
${hover_lines(icon).join('\n')}
-->
{#snippet shapes()}${icon.framed}{/snippet}

<Icon {...props} name="${icon.name}" {shapes} />

<script>
/** @import {IconProps} from '../types.js' */
import Icon from '../Icon.svelte'

/** @type {IconProps} */
let props = $props()
</script>
`

// Only the icons and the barrel are generated; Icon.svelte and types.d.ts beside them are written by hand.
function write_svelte_sources(icons, dir) {
    const icons_out = fresh_dir(path.join(dir, 'src', 'icons'))
    for (const icon of icons) writeFileSync(path.join(icons_out, `${icon.name}.svelte`), svelte_component(icon))
    const exports = icons.map(icon => `export {default as ${icon.component}} from './icons/${icon.name}.svelte'`)
    const barrel = ["/** @typedef {import('./types.js').IconProps} IconProps */", ...exports].join('\n')
    writeFileSync(path.join(dir, 'src', 'index.js'), `${barrel}\n`)
    copyFileSync(path.join(root, 'LICENSE'), path.join(dir, 'LICENSE'))
}

const react_component = icon => `import {createElement} from 'react'

import Icon from '../Icon.js'

const NODES = ${JSON.stringify(icon.nodes)}

export default function ${icon.component}(props) {
    return createElement(Icon, {...props, name: '${icon.name}', nodes: NODES})
}
`

const react_types = icon => `import type {ReactElement} from 'react'

import type {IconProps} from '../types.js'

/**
${hover_lines(icon)
    .map(line => ` *${line && ` ${line}`}`)
    .join('\n')}
 */
declare function ${icon.component}(props: IconProps): ReactElement
export default ${icon.component}
`

// React ships what is written here plus the hand-written Icon.js and types.d.ts, copied beside it: no build step.
function write_react_package(icons, dir) {
    const dist = fresh_dir(path.join(dir, 'dist'))
    mkdirSync(path.join(dist, 'icons'))
    for (const icon of icons) {
        writeFileSync(path.join(dist, 'icons', `${icon.name}.js`), react_component(icon))
        writeFileSync(path.join(dist, 'icons', `${icon.name}.d.ts`), react_types(icon))
    }
    const exports = icons.map(icon => `export {default as ${icon.component}} from './icons/${icon.name}.js'`)
    const type_exports = [...exports, "export type {IconProps} from './types.js'"]
    writeFileSync(path.join(dist, 'index.js'), `${exports.join('\n')}\n`)
    writeFileSync(path.join(dist, 'index.d.ts'), `${type_exports.join('\n')}\n`)
    // From the repo, not from `dir`: a run into another directory (the tests) has no sources there.
    for (const file of ['Icon.js', 'types.d.ts']) copyFileSync(path.join(react_sources, file), path.join(dist, file))
    copyFileSync(path.join(root, 'LICENSE'), path.join(dir, 'LICENSE'))
}

// The annotation lets a bundler drop an icon that is imported nowhere: the module's only statement is this call.
const vue_component = icon => `import create_icon from '../Icon.js'

export default /* @__PURE__ */ create_icon('${icon.name}', '${icon.component}', ${JSON.stringify(icon.nodes)})
`

const vue_types = icon => `import type {IconComponent} from '../types.js'

/**
${hover_lines(icon)
    .map(line => ` *${line && ` ${line}`}`)
    .join('\n')}
 */
declare const ${icon.component}: IconComponent
export default ${icon.component}
`

// Vue, like React, ships what is written here plus the hand-written Icon.js and types.d.ts: no build step.
function write_vue_package(icons, dir) {
    const dist = fresh_dir(path.join(dir, 'dist'))
    mkdirSync(path.join(dist, 'icons'))
    for (const icon of icons) {
        writeFileSync(path.join(dist, 'icons', `${icon.name}.js`), vue_component(icon))
        writeFileSync(path.join(dist, 'icons', `${icon.name}.d.ts`), vue_types(icon))
    }
    const exports = icons.map(icon => `export {default as ${icon.component}} from './icons/${icon.name}.js'`)
    const type_exports = [...exports, "export type {IconComponent, IconProps} from './types.js'"]
    writeFileSync(path.join(dist, 'index.js'), `${exports.join('\n')}\n`)
    writeFileSync(path.join(dist, 'index.d.ts'), `${type_exports.join('\n')}\n`)
    for (const file of ['Icon.js', 'types.d.ts']) copyFileSync(path.join(vue_sources, file), path.join(dist, file))
    copyFileSync(path.join(root, 'LICENSE'), path.join(dir, 'LICENSE'))
}

const names = readdirSync(icons_dir)
    .filter(file => file.endsWith('.svg'))
    .map(file => file.slice(0, -'.svg'.length))
    .sort()
const icons = names.map(read_package_icon)
write_svg_package(icons, path.join(out, 'svg'))
write_svelte_sources(icons, path.join(out, 'svelte'))
write_react_package(icons, path.join(out, 'react'))
write_vue_package(icons, path.join(out, 'vue'))
const index = icon_index(read_catalog())
for (const id of ['svg', 'svelte', 'react', 'vue']) writeFileSync(path.join(out, id, ICON_INDEX_FILE), index)
console.log(`${icons.length} icons written to ${path.relative(process.cwd(), out) || '.'}`)
