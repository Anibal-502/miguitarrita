import { describe, expect, it } from 'vitest'
import { barStarts, BOTTOM_LINE_STEP, ledgerSteps, noteValue, writeNotes, writtenPitch, staffPosition, TOP_LINE_STEP } from './notation'

describe('pentagrama de guitarra', () => {
  it('escribe la guitarra una octava arriba: Mi4 sonando cae en el último espacio', () => {
    expect(staffPosition(64).step).toBe(TOP_LINE_STEP - 1)
  })

  it('Mi3 sonando (cuarta cuerda, traste 2) cae en la línea inferior', () => {
    expect(staffPosition(52).step).toBe(BOTTOM_LINE_STEP)
  })

  it('Do3 sonando necesita la línea adicional del Do central', () => {
    const { step } = staffPosition(48)
    expect(ledgerSteps(step)).toEqual([BOTTOM_LINE_STEP - 2])
  })

  it('marca los sostenidos', () => {
    expect(staffPosition(61).sharp).toBe(true)
    expect(staffPosition(60).sharp).toBe(false)
  })

  it('elige la figura según los tiempos', () => {
    expect(noteValue(1)).toEqual({ value: 'quarter', dotted: false, triplet: false })
    expect(noteValue(2)).toEqual({ value: 'half', dotted: false, triplet: false })
    expect(noteValue(3)).toEqual({ value: 'half', dotted: true, triplet: false })
    expect(noteValue(4)).toEqual({ value: 'whole', dotted: false, triplet: false })
  })
})

describe('escritura', () => {
  const note = (pitch: number, extra = {}) => ({ pitch, string: 1 as const, fret: 0, finger: 0 as const, beats: 1, ...extra })
  const signs = (events: ReturnType<typeof note>[], fifths: number, starts = events.map((_, i) => i === 0)) =>
    writeNotes(events, starts, fifths).map((written) => written[0]?.accidental)

  it('distingue figuras cortas y tresillos', () => {
    expect(noteValue(0.25).value).toBe('sixteenth')
    expect(noteValue(0.75)).toEqual({ value: 'eighth', dotted: true, triplet: false })
    expect(noteValue(1 / 3)).toEqual({ value: 'eighth', dotted: false, triplet: true })
  })

  it('no repite lo que ya dice la armadura y marca el becuadro', () => {
    // Sol mayor: Fa♯ no lleva signo, Fa natural sí.
    expect(signs([note(66), note(65)], 1)).toEqual([undefined, '♮'])
  })

  it('la alteración dura hasta la barra de compás', () => {
    expect(signs([note(66), note(66), note(66)], 0, [true, false, true])).toEqual(['♯', undefined, '♯'])
  })

  it('respeta el bemol de la fuente', () => {
    expect(signs([note(58, { flat: true }), note(58, { flat: true })], 0)).toEqual(['♭', undefined])
    expect(signs([note(58, { flat: true })], -1)).toEqual([undefined])
  })

  it('lee nombres escritos', () => {
    expect(writtenPitch('E5')).toEqual({ pitch: 76, flat: false })
    expect(writtenPitch('Bb4')).toEqual({ pitch: 70, flat: true })
    expect(writtenPitch('H4')).toBeNull()
  })

  it('sin marcas de la fuente, cuenta compases de 3/4', () => {
    const events = [0, 1, 2, 3].map((startBeat) => ({ ...note(60), startBeat }))
    expect(barStarts(events, { beats: 3, unit: 4 })).toEqual([true, false, false, true])
  })
})
