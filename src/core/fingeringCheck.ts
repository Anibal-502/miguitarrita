import type { NeckPosition } from './fretboardMapping'
import { fingerName, stringName } from './music'
import type { Finger, NoteEvent, PlacedNote } from './types'

export interface FingertipReading {
  finger: Exclude<Finger, 0>
  /** Dónde cae la yema en el mástil calibrado, o null si está fuera. */
  position: NeckPosition | null
}

export type FingeringCheck =
  | { kind: 'no-hand' }
  | { kind: 'match' }
  | { kind: 'wrong-finger'; finger: Exclude<Finger, 0> }
  | { kind: 'elsewhere'; seen: NeckPosition | null }
  | { kind: 'open-ok' }
  | { kind: 'open-blocked'; fret: number }

const samePlace = (a: NeckPosition | null, event: Pick<NoteEvent, 'string' | 'fret'>) =>
  a !== null && a.string === event.string && a.fret === event.fret

/** Compara las yemas detectadas con la nota esperada. Es una estimación de posición, no del sonido. */
export function checkFingering(expected: PlacedNote, tips: FingertipReading[]): FingeringCheck {
  if (tips.length === 0) return { kind: 'no-hand' }

  if (expected.fret === 0) {
    const blocking = tips.find((tip) => tip.position?.string === expected.string)
    return blocking?.position ? { kind: 'open-blocked', fret: blocking.position.fret } : { kind: 'open-ok' }
  }

  const sameFinger = tips.filter((tip) => tip.finger === expected.finger)
  if (sameFinger.some((tip) => samePlace(tip.position, expected))) return { kind: 'match' }
  const other = tips.find((tip) => samePlace(tip.position, expected))
  if (other) return { kind: 'wrong-finger', finger: other.finger }
  return { kind: 'elsewhere', seen: sameFinger.find((tip) => tip.position)?.position ?? null }
}

export function isPositive(check: FingeringCheck): boolean {
  return check.kind === 'match' || check.kind === 'open-ok'
}

/** Frase amable y concreta para la persona, siempre como estimación. */
export function fingeringMessage(check: FingeringCheck, expected: PlacedNote): string {
  const target =
    expected.fret === 0
      ? `${stringName(expected.string)} al aire`
      : `${fingerName(expected.finger)} en la ${stringName(expected.string)}, traste ${expected.fret}`
  switch (check.kind) {
    case 'no-hand':
      return 'No veo tu mano sobre el mástil. Acerca la guitarra a la cámara o ajusta el encuadre.'
    case 'match':
      return `Parece correcto: ${target}.`
    case 'wrong-finger':
      return `La casilla es la correcta, pero estás usando el ${fingerName(check.finger)}. Esta nota pide el ${fingerName(expected.finger)}.`
    case 'elsewhere':
      return check.seen
        ? `Parece que el dedo está en la ${stringName(check.seen.string)}, traste ${check.seen.fret}. Esta nota pide: ${target}.`
        : `No ubico el ${fingerName(expected.finger)} sobre el mástil. Esta nota pide: ${target}.`
    case 'open-ok':
      return `Bien: la ${stringName(expected.string)} queda libre para sonar al aire.`
    case 'open-blocked':
      return `Parece que hay un dedo sobre la ${stringName(expected.string)} (traste ${check.fret}). Para esta nota, suéltala y tócala al aire.`
  }
}

/** Revisa todas las notas de un evento; devuelve la primera por corregir o, si van bien, la principal. */
export function checkEvent(event: NoteEvent, tips: FingertipReading[]): { check: FingeringCheck; note: PlacedNote } {
  const results = [event, ...(event.chord ?? [])].map((note) => ({ note, check: checkFingering(note, tips) }))
  return results.find(({ check }) => !isPositive(check)) ?? results[0]
}
