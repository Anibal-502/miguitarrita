import { describe, expect, it } from 'vitest'
import { pitchAt } from '../core/music'
import { PRACTICES } from './practices'

describe('prácticas de muestra', () => {
  it('tienen ids únicos', () => {
    const ids = PRACTICES.map((p) => p.id)
    expect(new Set(ids).size).toBe(ids.length)
  })

  it.each(PRACTICES)('$title: cada nota coincide con su cuerda y traste', (practice) => {
    for (const event of practice.events) {
      expect(event.pitch).toBe(pitchAt(event.string, event.fret))
    }
  })

  it.each(PRACTICES)('$title: digitación válida en primera posición', (practice) => {
    for (const event of practice.events) {
      expect(event.fret).toBeLessThanOrEqual(4)
      expect(event.finger).toBe(event.fret)
      expect(event.beats).toBeGreaterThan(0)
    }
  })

  it('Estrellita empieza con Do, Do, Sol, Sol, La, La, Sol', () => {
    const estrellita = PRACTICES.find((p) => p.title === 'Estrellita')
    expect(estrellita?.events.slice(0, 7).map((e) => e.pitch)).toEqual([48, 48, 55, 55, 57, 57, 55])
  })
})
