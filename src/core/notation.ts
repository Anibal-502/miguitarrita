/**
 * Posición de una nota en el pentagrama en clave de sol. La guitarra se escribe
 * una octava más aguda de lo que suena, así que la altura escrita es pitch + 12.
 */

import type { Meter, NoteEvent, PlacedNote } from './types'

const LETTER_OF_PITCH_CLASS = [0, 0, 1, 1, 2, 3, 3, 4, 4, 5, 5, 6] // Do Do♯ Re Re♯ Mi Fa Fa♯ Sol Sol♯ La La♯ Si
const SHARP_PITCH_CLASSES = new Set([1, 3, 6, 8, 10])

/** Paso diatónico de la línea inferior del pentagrama (Mi4). */
export const BOTTOM_LINE_STEP = 4 * 7 + 2
/** Paso diatónico de la línea superior (Fa5). */
export const TOP_LINE_STEP = BOTTOM_LINE_STEP + 8
/** Línea central (Si4): por debajo la plica va hacia arriba. */
export const MIDDLE_LINE_STEP = BOTTOM_LINE_STEP + 4

export interface StaffPosition {
  /** Pasos diatónicos desde Do0. */
  step: number
  sharp: boolean
}

export function staffPosition(soundingPitch: number): StaffPosition {
  const written = soundingPitch + 12
  const octave = Math.floor(written / 12) - 1
  const pitchClass = ((written % 12) + 12) % 12
  return { step: octave * 7 + LETTER_OF_PITCH_CLASS[pitchClass], sharp: SHARP_PITCH_CLASSES.has(pitchClass) }
}

/** Líneas adicionales que necesita una nota fuera del pentagrama (en pasos diatónicos). */
export function ledgerSteps(step: number): number[] {
  const steps: number[] = []
  for (let s = BOTTOM_LINE_STEP - 2; s >= step; s -= 2) steps.push(s)
  for (let s = TOP_LINE_STEP + 2; s <= step; s += 2) steps.push(s)
  return steps
}

export type NoteValue = 'sixteenth' | 'eighth' | 'quarter' | 'half' | 'whole'

export interface Figure {
  value: NoteValue
  dotted: boolean
  triplet: boolean
}

const PLAIN: [number, NoteValue][] = [
  [4, 'whole'],
  [2, 'half'],
  [1, 'quarter'],
  [0.5, 'eighth'],
  [0.25, 'sixteenth'],
]

/** Figura, puntillo y tresillo según la duración en tiempos. Lo que no cae exacto usa la figura más cercana por debajo. */
export function noteValue(beats: number): Figure {
  const near = (a: number, b: number) => Math.abs(a - b) < 0.01
  for (const [size, value] of PLAIN) {
    if (near(beats, size)) return { value, dotted: false, triplet: false }
    if (near(beats, size * 1.5)) return { value, dotted: true, triplet: false }
    if (near(beats, (size * 2) / 3)) return { value, dotted: false, triplet: true }
  }
  const [size, value] = PLAIN.find(([s]) => beats >= s) ?? PLAIN[PLAIN.length - 1]
  return { value, dotted: beats >= size * 1.5, triplet: false }
}

/** Tiempos (en negras) que caben en un compás: 6/8 son 3. */
export const measureBeats = (meter: Meter) => (meter.beats * 4) / meter.unit

/** Pasos diatónicos (Do = 0) en el orden en que aparecen los sostenidos y los bemoles. */
const SHARP_ORDER = [3, 0, 4, 1, 5, 2, 6]
const FLAT_ORDER = [6, 2, 5, 1, 4, 0, 3]
/** Altura en el pentagrama de cada alteración de la armadura, en clave de sol. */
const SHARP_STEPS = [38, 35, 39, 36, 33, 37, 34]
const FLAT_STEPS = [34, 37, 33, 36, 32, 35, 31]

export interface KeyMark {
  step: number
  sign: '♯' | '♭'
}

export function keySignature(fifths: number): KeyMark[] {
  const steps = fifths > 0 ? SHARP_STEPS : FLAT_STEPS
  return steps.slice(0, Math.abs(fifths)).map((step) => ({ step, sign: fifths > 0 ? '♯' : '♭' }))
}

const NATURAL_PITCH = [0, 2, 4, 5, 7, 9, 11]

/** Cómo se escribe una nota: paso diatónico y alteración (-1 bemol, 0 natural, 1 sostenido). */
export function spell(note: Pick<PlacedNote, 'pitch' | 'flat'>): { step: number; alter: number } {
  const { step, sharp } = staffPosition(note.pitch)
  if (!sharp) return { step, alter: 0 }
  return note.flat ? { step: step + 1, alter: -1 } : { step, alter: 1 }
}

export type Accidental = '♯' | '♭' | '♮' | undefined

export interface WrittenNote {
  note: PlacedNote
  step: number
  accidental: Accidental
}

/** Dónde empieza cada compás: donde lo marca la fuente o, si no lo dice, contando tiempos. */
export function barStarts(events: (NoteEvent & { startBeat: number })[], meter: Meter): boolean[] {
  if (events.some((event) => event.bar)) return events.map((event, i) => i === 0 || event.bar === true)
  const size = measureBeats(meter)
  let last = -1
  return events.map((event) => {
    const measure = Math.floor(event.startBeat / size + 1e-6)
    const starts = measure !== last
    last = measure
    return starts
  })
}

/**
 * Notas de cada evento con la alteración que hay que dibujar: solo la que cambia algo respecto
 * de la armadura o de lo ya alterado en el mismo compás.
 */
export function writeNotes(events: NoteEvent[], starts: boolean[], fifths: number): WrittenNote[][] {
  const order = fifths > 0 ? SHARP_ORDER : FLAT_ORDER
  const inKey = new Map(order.slice(0, Math.abs(fifths)).map((letter) => [letter, Math.sign(fifths)]))
  let inBar = new Map<number, number>()
  return events.map((event, i) => {
    if (starts[i]) inBar = new Map()
    if (event.rest) return []
    return [event, ...(event.chord ?? [])].map((note) => {
      const { step, alter } = spell(note)
      const expected = inBar.get(step) ?? inKey.get(step % 7) ?? 0
      inBar.set(step, alter)
      const accidental = alter === expected || event.tied ? undefined : alter > 0 ? '♯' : alter < 0 ? '♭' : '♮'
      return { note, step, accidental }
    })
  })
}

/** Altura MIDI escrita de "F#4", "Bb3" o "C5"; null si no es una nota. */
export function writtenPitch(name: string): { pitch: number; flat: boolean } | null {
  const match = /^([A-Ga-g])(##|bb|#|b|♯|♭|n)?(-?\d)$/.exec(name)
  if (!match) return null
  const letter = 'CDEFGAB'.indexOf(match[1].toUpperCase())
  const alter = { '#': 1, '♯': 1, '##': 2, b: -1, '♭': -1, bb: -2 }[match[2] ?? ''] ?? 0
  return { pitch: (Number(match[3]) + 1) * 12 + NATURAL_PITCH[letter] + alter, flat: alter < 0 }
}
