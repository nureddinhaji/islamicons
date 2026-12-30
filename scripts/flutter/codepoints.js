// Each icon's number in the font. An app may have stored one, so a number is never moved or given to another icon.
const FIRST = 0xe000
const LAST = 0xf8ff

export function assign_codepoints(assigned, names) {
    const codepoints = {...assigned}
    const taken = Object.values(assigned).map(hex => Number.parseInt(hex, 16))
    if (new Set(taken).size !== taken.length) throw new Error('codepoints.json gives one number to two icons')
    let next = Math.max(FIRST - 1, ...taken) + 1
    for (const name of names) if (!Object.hasOwn(codepoints, name)) codepoints[name] = (next++).toString(16)
    if (next - 1 > LAST) throw new Error('no private-use codepoints are left')
    return codepoints
}
