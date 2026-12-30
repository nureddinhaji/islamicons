import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {test} from 'node:test'

import {assign_codepoints} from './flutter/codepoints.js'

const committed = JSON.parse(readFileSync(new URL('./flutter/codepoints.json', import.meta.url), 'utf8'))

test('a new icon takes the next number and moves no other, wherever its name sorts', () => {
    const names = Object.keys(committed)
    const extended = assign_codepoints(committed, ['aaa-new', ...names, 'zzz-new'])
    for (const name of names) assert.equal(extended[name], committed[name])
    const last = Math.max(...Object.values(committed).map(hex => Number.parseInt(hex, 16)))
    assert.equal(Number.parseInt(extended['aaa-new'], 16), last + 1)
    assert.equal(Number.parseInt(extended['zzz-new'], 16), last + 2)
})

test("a removed icon's number is not given out again", () => {
    const assigned = assign_codepoints({kept: 'e000', removed: 'e001'}, ['kept', 'added'])
    assert.deepEqual(assigned, {kept: 'e000', removed: 'e001', added: 'e002'})
})

test('one number for two icons is refused', () => {
    assert.throws(() => assign_codepoints({one: 'e000', two: 'e000'}, []), /one number to two icons/)
    assert.throws(() => assign_codepoints(committed, Array.from({length: 6400}, (_, i) => `n${i}`)), /no private-use/)
})

test('the committed numbers are private-use and each is used once', () => {
    const numbers = Object.values(committed)
    assert.equal(new Set(numbers).size, numbers.length)
    for (const hex of numbers) assert.match(hex, /^(e|f[0-8])[0-9a-f]+$/)
})
