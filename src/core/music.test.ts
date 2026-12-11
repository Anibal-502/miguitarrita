import { describe, expect, it } from 'vitest'
import {
  describeEvent,
  fingerName,
  midiToFrequency,
  noteName,
  pitchAt,
  positionText,
  shortNoteName,
  stringName,
} from './music'

describe('nombres de notas', () => {
  it('usa solfeo en español', () => {
    expect(noteName(60)).toBe('Do')
    expect(noteName(61)).toBe('Do sostenido')
    expect(noteName(55)).toBe('Sol')
    expect(shortNoteName(66)).toBe('Fa♯')
  })

  it('calcula la frecuencia del La 440', () => {
    expect(midiToFrequency(69)).toBeCloseTo(440)
    expect(midiToFrequency(57)).toBeCloseTo(220)
  })
})

describe('posición en la guitarra', () => {
  it('conoce la afinación estándar', () => {
    expect(pitchAt(6, 0)).toBe(40)
    expect(pitchAt(5, 3)).toBe(48)
    expect(pitchAt(1, 0)).toBe(64)
  })

  it('nombra cuerdas y dedos', () => {
    expect(stringName(5)).toBe('quinta cuerda (La)')
    expect(fingerName(0)).toBe('al aire')
    expect(fingerName(3)).toBe('dedo 3 (anular)')
  })

  it('describe una nota pisada y una al aire', () => {
    expect(positionText({ string: 3, fret: 0, finger: 0 })).toBe('tercera cuerda (Sol), al aire')
    expect(describeEvent({ pitch: 48, string: 5, fret: 3, finger: 3, beats: 1 })).toBe(
      'Do. Quinta cuerda (La), traste 3, dedo 3 (anular).',
    )
  })
})
