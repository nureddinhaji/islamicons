// Needs uv, so `pnpm test` leaves it out; run through `pnpm test:flutter`.
import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import {cpSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync} from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import {after, test} from 'node:test'
import {fileURLToPath} from 'node:url'

import {USAGE} from '../../src/lib/snippets.svelte.js'
import {read_catalog} from '../icon-catalog.js'
import {build_font, FONT_FAMILY} from './font.js'
import {check_glyphs} from './glyph-check.js'

const generator = fileURLToPath(new URL('build.js', import.meta.url))
const codepoints = JSON.parse(readFileSync(new URL('codepoints.json', import.meta.url), 'utf8'))
const temp = mkdtempSync(path.join(os.tmpdir(), 'islamicons-flutter-'))
after(() => rmSync(temp, {recursive: true, force: true}))

function generate(name) {
    const dir = path.join(temp, name)
    const result = spawnSync(process.execPath, [generator, dir], {encoding: 'utf8'})
    assert.equal(result.status, 0, result.stderr)
    return dir
}

const files_of = dir =>
    readdirSync(dir, {recursive: true})
        .filter(file => statSync(path.join(dir, file)).isFile())
        .sort()

const first = generate('first')

const sample = read_catalog().filter(icon => ['mosque', 'kaaba', 'ramadan', 'allah'].includes(icon.name))

// The sample's font drawn from `arts`, beside the real Dart file.
function problems_with(name, arts) {
    const dir = path.join(temp, name)
    mkdirSync(path.join(dir, 'fonts'), {recursive: true})
    cpSync(path.join(first, 'lib'), path.join(dir, 'lib'), {recursive: true})
    const icons = sample
        .filter(icon => arts[icon.name] !== null)
        .map(icon => ({
            name: icon.name,
            codepoint: Number.parseInt(codepoints[icon.name], 16),
            art: arts[icon.name] ?? icon.art,
        }))
    build_font(path.join(dir, 'fonts', `${FONT_FAMILY}.ttf`), icons)
    const wrong = check_glyphs(dir, sample, [1, 1.5]).filter(({problem}) => problem)
    return [...new Set(wrong.map(icon => icon.name))].sort()
}
const art_of = name => sample.find(icon => icon.name === name).art

test('two runs give the same bytes', () => {
    const second = generate('second')
    const files = files_of(first)
    assert.deepEqual(files, [
        'LICENSE',
        'example/lib/catalog.dart',
        `fonts/${FONT_FAMILY}.ttf`,
        'lib/islamicons.dart',
    ])
    assert.deepEqual(files_of(second), files)
    for (const file of files)
        assert.ok(readFileSync(path.join(first, file)).equals(readFileSync(path.join(second, file))), file)
})

test('every constant carries the committed number of its icon', () => {
    const source = readFileSync(path.join(first, 'example/lib/catalog.dart'), 'utf8')
    const dart = readFileSync(path.join(first, 'lib/islamicons.dart'), 'utf8')
    const entries = [...source.matchAll(/name: '([^']+)',[^}]*?icon: Islamicons\.(\w+),/g)]
    assert.equal(entries.length, read_catalog().length)
    for (const [, name, constant] of entries)
        assert.match(dart, new RegExp(`IconData ${constant} = IconData\\(\\s*0x${codepoints[name]},`), name)
})

test('the site shows the constant the package has, for every icon', () => {
    const source = readFileSync(path.join(first, 'example/lib/catalog.dart'), 'utf8')
    const constants = Object.fromEntries(
        [...source.matchAll(/name: '([^']+)',[^}]*?icon: Islamicons\.(\w+),/g)].map(match => match.slice(1)),
    )
    const shown = read_catalog().map(({name, component}) => [
        name,
        /Islamicons\.(\w+)/.exec(USAGE.flutter(component))[1],
    ])
    assert.deepEqual(Object.fromEntries(shown), constants)
})

test('the font file names its author, licence and site', () => {
    const font = readFileSync(path.join(first, 'fonts', `${FONT_FAMILY}.ttf`))
    for (const text of ['Copyright (c) 2026 Nureddin Haji', 'MIT License', 'https://islamicons.org'])
        assert.ok(font.includes(Buffer.from(text, 'utf16le').swap16()), text)
})

test('the glyph check passes the sample as it is', () => {
    assert.deepEqual(problems_with('sound', {}), [])
})

test('the glyph check catches a glyph that lost a shape', () => {
    const broken = art_of('mosque').replace(/<[^>]*>$/, '')
    assert.notEqual(broken, art_of('mosque'))
    assert.deepEqual(problems_with('broken', {mosque: broken}), ['mosque'])
})

test('the glyph check catches two glyphs in each other’s place', () => {
    const swapped = {mosque: art_of('kaaba'), kaaba: art_of('mosque')}
    assert.deepEqual(problems_with('swapped', swapped), ['kaaba', 'mosque'])
})

test('the glyph check catches a missing glyph', () => {
    assert.deepEqual(problems_with('missing', {allah: null}), ['allah'])
})

test('the glyph check catches a filled lantern ring in ramadan', () => {
    const filled = art_of('ramadan').replace('r=".5"/>', 'r=".5" fill="currentColor"/>')
    assert.notEqual(filled, art_of('ramadan'))
    assert.deepEqual(problems_with('filled', {ramadan: filled}), ['ramadan'])
})
