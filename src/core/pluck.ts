import type { StringNumber } from './types'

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

/** "índice (i)". */
export function pluckName(finger: PluckFinger): string {
  return `${PLUCK_NAMES[finger]} (${finger})`
}
