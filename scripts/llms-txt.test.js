import assert from 'node:assert/strict'
import {existsSync, readdirSync, readFileSync} from 'node:fs'
import path from 'node:path'
import {test} from 'node:test'
import {fileURLToPath} from 'node:url'

import {PACKAGES} from '../src/lib/constants.svelte.js'
import {to_camel_case, to_pascal_case} from '../src/lib/icon-file.js'
import {agents_md_example} from '../src/lib/snippets.svelte.js'
import {read_catalog} from './icon-catalog.js'
import {icon_index, llms_txt} from './llms-txt.js'

const root = fileURLToPath(new URL('..', import.meta.url))
const icons_dir = path.join(root, 'icons')
const read_json = file => JSON.parse(readFileSync(file, 'utf8'))
const manifest_of = id => read_json(path.join(root, 'packages', id, 'package.json'))

const names = readdirSync(icons_dir)
    .filter(file => file.endsWith('.svg'))
    .map(file => file.slice(0, -'.svg'.length))
    .sort()
const catalog = read_catalog()
const index = icon_index(catalog)
const llms = llms_txt(catalog)

const listed = text =>
    [...text.matchAll(/^- ([a-z0-9-]+): (.+) \| (.+)$/gm)].map(([, name, title, title_en]) => ({name, title, title_en}))

for (const [label, text] of [
    ['the package index', index],
    ['llms.txt', llms],
]) {
    test(`${label} lists every file in icons/ once, with its own titles`, () => {
        const entries = listed(text).sort((a, b) => (a.name < b.name ? -1 : 1))
        assert.deepEqual(
            entries,
            names.map(name => {
                const {title, title_en} = read_json(path.join(icons_dir, `${name}.json`))
                return {name, title, title_en}
            }),
        )
    })
}

test('every npm package path in llms.txt is exported by a package that exists', () => {
    const ids = readdirSync(path.join(root, 'packages')).filter(id =>
        existsSync(path.join(root, 'packages', id, 'package.json')),
    )
    const mentions = [...llms.matchAll(/(?<!node_modules\/)@islamicons\/([a-z]+)(?:\/([\w./<>-]+))?/g)]
    assert.deepEqual([...new Set(mentions.map(([, id]) => id))].sort(), ids.sort())
    for (const [mention, id, subpath] of mentions) {
        if (!subpath) continue
        const {exports} = manifest_of(id)
        const icon = /^icons\/([^.]+)/.exec(subpath)?.[1]
        if (!icon) assert.ok(`./${subpath}` in exports, mention)
        else {
            assert.ok('./icons/*' in exports, mention)
            assert.ok(icon === '<name>' || names.includes(icon), mention)
        }
    }
})

test('every component and prop in the llms.txt examples exists', () => {
    const components = new Set(names.map(to_pascal_case))
    const imported = [...llms.matchAll(/import (?:\{([^}]+)\}|(\w+)) from '@islamicons/g)].flatMap(match =>
        (match[1] ?? match[2]).split(',').map(name => name.trim()),
    )
    assert.ok(imported.length >= PACKAGES.length * 2)
    for (const component of imported) assert.ok(components.has(component), component)

    const props_section = llms.split('## Props')[1].split('\n## ')[0]
    const props = [...props_section.matchAll(/^- `(\w+)` \(default/gm)].map(match => match[1])
    assert.deepEqual(props, ['size', 'color', 'strokeWidth', 'absoluteStrokeWidth'])
    for (const {id} of PACKAGES) {
        const types = readFileSync(path.join(root, 'packages', id, 'src', 'types.d.ts'), 'utf8')
        for (const prop of props) assert.match(types, new RegExp(`^    ${prop}\\?:`, 'm'), `${id} ${prop}`)
    }
})

test('llms.txt installs the Flutter package from pub.dev and names only constants that exist', () => {
    const section = llms.split('### Flutter')[1].split('\n### ')[0]
    assert.ok(section.includes('flutter pub add islamicons'))
    assert.ok(section.includes('https://pub.dev/packages/islamicons'))
    assert.doesNotMatch(section, /pnpm|npm (install|add)|npmjs/)
    const constants = new Set(names.map(to_camel_case))
    const mentioned = [...`${llms}${agents_md_example}`.matchAll(/Islamicons\.([a-z]\w*)/g)].map(match => match[1])
    assert.ok(mentioned.length >= 5)
    for (const constant of mentioned) assert.ok(constants.has(constant), constant)
})

test('the AGENTS.md snippet points at the packaged index and at llms.txt', () => {
    assert.ok(agents_md_example.includes('node_modules/@islamicons/*/icons.md'))
    assert.ok(agents_md_example.includes('https://islamicons.org/llms.txt'))
})
