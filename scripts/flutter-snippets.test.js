import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {test} from 'node:test'

import {to_camel_case, to_pascal_case} from '../src/lib/icon-file.js'
import {FLUTTER_MAX_STROKE, flutter_weight, USAGE} from '../src/lib/snippets.svelte.js'
import {weight_of} from './flutter/font.js'

const names = Object.keys(JSON.parse(readFileSync(new URL('./flutter/codepoints.json', import.meta.url), 'utf8')))

test("every icon's Flutter code names the constant the package generator writes", () => {
    for (const name of names) {
        const code = USAGE.flutter(to_pascal_case(name))
        assert.equal(/Islamicons\.(\w+)/.exec(code)[1], to_camel_case(name))
    }
})

test('the weight is the one the font draws, and stops at its heaviest', () => {
    for (let tenth = 10; tenth <= FLUTTER_MAX_STROKE * 10; tenth++)
        assert.equal(flutter_weight(tenth / 10), Math.round(weight_of(tenth / 10)))
    assert.equal(flutter_weight(3), weight_of(FLUTTER_MAX_STROKE))
})

test('the Flutter code follows the size, colour and stroke picked on the site', () => {
    const code = USAGE.flutter('PrayerBeads', {size: 32, stroke_width: 1.1, color: '#1f6b55'})
    assert.ok(
        code.endsWith(`const icon = Icon(
  Islamicons.prayerBeads,
  size: 32,
  color: Color(0xFF1F6B55),
  weight: 240,
);`),
    )
    assert.ok(USAGE.flutter('PrayerBeads').endsWith('const icon = Icon(Islamicons.prayerBeads);'))
})
