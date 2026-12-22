import { describe, expect, it } from 'vitest'
import type { StringNumber } from '../../core/types'
import { followNotes, makeCamera, noteX, numberY, stringY, visibleFrets } from './camera'

const note = (string: StringNumber, fret: number) => ({ string, fret })
const LENSES = [
  { width: 640, height: 230 },
  { width: 335, height: 230 },
  { width: 1100, height: 260 },
]

describe('visibleFrets', () => {
  it('nunca muestra menos de cinco trastes', () => {
    expect(visibleFrets([note(1, 0), note(2, 1)])).toBe(5)
  })
  it('se abre cuando la partitura lo pide', () => {
    expect(visibleFrets([note(1, 2), note(1, 9), note(1, 3)])).toBe(8)
  })
})

describe('cámara', () => {
  const phrases = [
    [note(1, 0), note(6, 3), note(3, 2)],
    [note(5, 3), note(4, 0), note(4, 2)],
    [note(1, 12), note(2, 10), note(6, 8)],
    [note(6, 7), note(1, 5), note(3, 9)],
  ]
  for (const lens of LENSES) {
    for (const phrase of phrases) {
      it(`encuadra ${phrase.map((n) => `${n.string}/${n.fret}`).join(' ')} en ${lens.width}×${lens.height}`, () => {
        const frets = visibleFrets(phrase)
        const target = followNotes(phrase[0], phrase.slice(1), frets)
        const camera = makeCamera({ x: target.x, leanX: noteX(phrase[0].fret), leanString: phrase[0].string }, { ...lens, frets })
        for (const { string, fret } of phrase) {
          const p = camera.project({ x: noteX(fret), y: stringY(string, camera.gap), z: 0 })
          expect(p.x).toBeGreaterThan(8)
          expect(p.x).toBeLessThan(lens.width - 8)
          expect(p.y).toBeGreaterThan(8)
          expect(p.y).toBeLessThan(lens.height - 8)
        }
        // Al menos cinco trastes completos en el cuadro, a la altura del centro del mástil.
        let seen = 0
        for (let fret = 1; fret <= 24; fret++) {
          const y = 2.5 * camera.gap
          const a = camera.project({ x: fret - 1, y, z: 0 }).x
          const b = camera.project({ x: fret, y, z: 0 }).x
          const number = camera.project({ x: fret - 0.5, y: numberY(camera.gap), z: 0 }).y
          if (a >= 0 && b <= lens.width && number + 9 <= lens.height) seen++
        }
        expect(seen).toBeGreaterThanOrEqual(5)
      })
    }
  }

  it('avanza por el mástil con la melodía', () => {
    expect(followNotes(note(1, 9), [note(1, 10)], 5).x).toBeGreaterThan(followNotes(note(1, 3), [note(1, 5)], 5).x)
  })
})
