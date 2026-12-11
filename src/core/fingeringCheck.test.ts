import { describe, expect, it } from 'vitest'
import { checkFingering, fingeringMessage, isPositive } from './fingeringCheck'
import type { NoteEvent } from './types'

const doNote: NoteEvent = { pitch: 48, string: 5, fret: 3, finger: 3, beats: 1 }
const solOpen: NoteEvent = { pitch: 55, string: 3, fret: 0, finger: 0, beats: 1 }

describe('checkFingering', () => {
  it('sin yemas no hay mano', () => {
    expect(checkFingering(doNote, [])).toEqual({ kind: 'no-hand' })
  })

  it('reconoce el dedo correcto en la casilla correcta', () => {
    const check = checkFingering(doNote, [{ finger: 3, position: { string: 5, fret: 3 } }])
    expect(check).toEqual({ kind: 'match' })
    expect(isPositive(check)).toBe(true)
  })

  it('detecta un dedo equivocado en la casilla correcta', () => {
    expect(checkFingering(doNote, [{ finger: 2, position: { string: 5, fret: 3 } }])).toEqual({
      kind: 'wrong-finger',
      finger: 2,
    })
  })

  it('dice dónde ve el dedo cuando no coincide', () => {
    const check = checkFingering(doNote, [{ finger: 3, position: { string: 4, fret: 3 } }])
    expect(check).toEqual({ kind: 'elsewhere', seen: { string: 4, fret: 3 } })
    expect(fingeringMessage(check, doNote)).toMatch(/cuarta cuerda/)
  })

  it('una cuerda al aire no debe estar pisada', () => {
    expect(checkFingering(solOpen, [{ finger: 1, position: { string: 2, fret: 1 } }])).toEqual({ kind: 'open-ok' })
    expect(checkFingering(solOpen, [{ finger: 2, position: { string: 3, fret: 2 } }])).toEqual({
      kind: 'open-blocked',
      fret: 2,
    })
  })
})
