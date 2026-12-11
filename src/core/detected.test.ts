import { describe, expect, it } from 'vitest'
import { confidenceLevel, isInconsistent, needsReview, parseAnalysis, toPracticeEvents } from './detected'

describe('parseAnalysis', () => {
  it('acepta una respuesta válida', () => {
    const result = parseAnalysis({
      title: 'Ejercicio 1',
      notes: [{ pitch: 64, string: 1, fret: 0, finger: 0, beats: 1, confidence: 0.95 }],
      warnings: [],
    })
    expect(result.title).toBe('Ejercicio 1')
    expect(result.notes).toHaveLength(1)
  })

  it('descarta notas imposibles y lo avisa', () => {
    const result = parseAnalysis({ notes: [{ pitch: 64, string: 9, fret: 0 }, { string: 2, fret: 1, beats: 2 }] })
    expect(result.notes).toHaveLength(1)
    expect(result.notes[0]).toMatchObject({ pitch: 60, string: 2, fret: 1, beats: 2, confidence: 0 })
    expect(result.warnings[0]).toMatch(/nota 1/)
  })

  it('rechaza algo que no es un objeto', () => {
    expect(() => parseAnalysis('hola')).toThrow()
  })

  it('pone un título por defecto', () => {
    expect(parseAnalysis({ notes: [] }).title).toBe('Práctica de mi material')
  })
})

describe('revisión', () => {
  it('clasifica la confianza', () => {
    expect(confidenceLevel(0.9)).toBe('alta')
    expect(confidenceLevel(0.6)).toBe('media')
    expect(confidenceLevel(0.2)).toBe('baja')
  })

  it('marca notas que no coinciden con su cuerda y traste', () => {
    expect(isInconsistent({ pitch: 61, string: 2, fret: 1 })).toBe(true)
    expect(needsReview({ pitch: 60, string: 2, fret: 1, finger: 1, beats: 1, confidence: 0.95 })).toBe(false)
    expect(needsReview({ pitch: 60, string: 2, fret: 1, finger: 1, beats: 1, confidence: 0.4 })).toBe(true)
  })

  it('recalcula la altura desde cuerda y traste al guardar', () => {
    const [event] = toPracticeEvents([{ pitch: 99, string: 5, fret: 3, finger: 3, beats: 1, confidence: 1 }])
    expect(event.pitch).toBe(48)
  })
})
