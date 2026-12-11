/**
 * Posición de una nota en el pentagrama en clave de sol. La guitarra se escribe
 * una octava más aguda de lo que suena, así que la altura escrita es pitch + 12.
 */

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

export type NoteValue = 'eighth' | 'quarter' | 'half' | 'whole'

/** Figura y puntillo según la duración en tiempos. */
export function noteValue(beats: number): { value: NoteValue; dotted: boolean } {
  if (beats >= 4) return { value: 'whole', dotted: false }
  if (beats >= 3) return { value: 'half', dotted: true }
  if (beats >= 2) return { value: 'half', dotted: false }
  if (beats >= 1.5) return { value: 'quarter', dotted: true }
  if (beats >= 1) return { value: 'quarter', dotted: false }
  return { value: 'eighth', dotted: false }
}
