import type { NoteEvent, StringNumber } from './types'

/** Dedo de la mano derecha, con la notación clásica: p pulgar, i índice, m medio, a anular. */
export type PluckFinger = 'p' | 'i' | 'm' | 'a'

export const PLUCK_NAMES: Record<PluckFinger, string> = {
  p: 'pulgar',
  i: 'índice',
  m: 'medio',
  a: 'anular',
}

/**
 * Sugerencia de mano derecha para principiantes, ya que el material no la indica:
 * el pulgar toca las cuerdas graves (4.ª a 6.ª) y en las agudas se alternan índice y medio.
 */
export function suggestPluck(event: { string: StringNumber; index: number }): PluckFinger {
  if (event.string >= 4) return 'p'
  return event.index % 2 === 0 ? 'i' : 'm'
}

export type Plucks = Partial<Record<StringNumber, PluckFinger>>

/**
 * Qué dedo toca cada cuerda de un evento. En un acorde, el pulgar toma el bajo y los demás una
 * cuerda cada uno hacia las agudas; con más de cuatro notas se rasguea con el pulgar.
 */
export function suggestPlucks(event: Pick<NoteEvent, 'string' | 'chord' | 'rest'> & { index: number }): Plucks {
  if (event.rest) return {}
  if (!event.chord?.length) return { [event.string]: suggestPluck(event) }
  const strings = [event, ...event.chord].map((note) => note.string).sort((a, b) => b - a)
  const order: PluckFinger[] = strings[0] >= 4 ? ['p', 'i', 'm', 'a'] : ['i', 'm', 'a']
  return Object.fromEntries(strings.map((string, i) => [string, strings.length > order.length ? 'p' : order[i]]))
}

/** "índice (i)". */
export function pluckName(finger: PluckFinger): string {
  return `${PLUCK_NAMES[finger]} (${finger})`
}
