import { pitchAt, STRINGS } from './music'
import type { Finger, PlacedNote, StringNumber } from './types'

/** Traste más alto que se propone o se acepta. */
export const MAX_FRET = 20
/** Hasta aquí llega la primera posición, la más cómoda para empezar. */
const FIRST_POSITION = 4

/** Lo que dice la fuente de una nota: siempre la altura y, si las trae, cuerda, traste y dedo. */
export interface WantedNote {
  pitch: number
  flat?: boolean
  string?: StringNumber
  fret?: number
  finger?: Finger
}

type Spot = { string: StringNumber; fret: number }

function spots(note: WantedNote): Spot[] {
  const all = STRINGS.map((string) => ({ string, fret: note.pitch - pitchAt(string, 0) })).filter(
    ({ fret }) => fret >= 0 && fret <= MAX_FRET,
  )
  return note.string === undefined ? all : all.filter((spot) => spot.string === note.string)
}

/** Cuánto cuesta una postura: mejor cerca de la cejuela, con la mano junta y sin saltar desde la anterior. */
function cost(chosen: Spot[], hand: number): number {
  const pressed = chosen.map((spot) => spot.fret).filter((fret) => fret > 0)
  if (pressed.length === 0) return 0
  const [low, high] = [Math.min(...pressed), Math.max(...pressed)]
  const beyond = Math.max(0, high - FIRST_POSITION)
  return beyond * 2 + Math.max(0, high - low - 3) * 12 + Math.abs(low - hand) * 0.4 + pressed.length * 0.2
}

/**
 * Cuerda, traste y dedo para notas que suenan a la vez, respetando lo que la fuente indique y
 * proponiendo el resto. `hand` es el traste donde está el índice. Null si no se pueden tocar juntas en una guitarra con afinación estándar.
 */
export function placeNotes(notes: WantedNote[], hand = 1): PlacedNote[] | null {
  let best: Spot[] | null = null
  let bestCost = Infinity
  const search = (chosen: Spot[]) => {
    if (chosen.length === notes.length) {
      const value = cost(chosen, hand)
      if (value < bestCost) [best, bestCost] = [chosen, value]
      return
    }
    for (const spot of spots(notes[chosen.length])) {
      if (!chosen.some((other) => other.string === spot.string)) search([...chosen, spot])
    }
  }
  search([])
  if (!best) return null

  const places: Spot[] = best
  const pressed = places.map((spot) => spot.fret).filter((fret) => fret > 0)
  const low = pressed.length > 0 ? Math.min(...pressed) : 1
  const high = pressed.length > 0 ? Math.max(...pressed) : 1
  // Un dedo por traste, contando desde donde está la mano.
  const reachable = low >= hand && high - hand <= 4
  const base = high <= FIRST_POSITION ? 1 : reachable ? hand : low
  const fingers = new Array<Finger>(places.length).fill(0)
  let previous = 0
  places
    .map((spot, i) => ({ ...spot, i }))
    .filter(({ fret }) => fret > 0)
    .sort((a, b) => a.fret - b.fret || b.string - a.string)
    .forEach(({ fret, i }) => {
      previous = Math.min(4, Math.max(previous + 1, fret - base + 1))
      fingers[i] = previous as Finger
    })

  return places.map((spot, i) => ({
    pitch: notes[i].pitch,
    ...spot,
    finger: spot.fret === 0 ? 0 : notes[i].finger || fingers[i],
    ...(notes[i].flat && { flat: true }),
  }))
}

/** Traste donde queda el índice después de tocar estas notas; las notas al aire no mueven la mano. */
export function handAfter(notes: PlacedNote[], hand: number): number {
  const pressed = notes.filter((note) => note.fret > 0)
  if (pressed.length === 0) return hand
  return Math.max(1, Math.min(...pressed.map((note) => note.fret - note.finger + 1)))
}
