/** Lógica del juego de las seis cuerdas de la portada, sin interfaz. */

export interface OpenString {
  string: number
  name: string
  /** Altura MIDI de la cuerda al aire en afinación estándar. */
  pitch: number
}

export const OPEN_STRINGS: OpenString[] = [
  { string: 1, name: 'Mi agudo', pitch: 64 },
  { string: 2, name: 'Si', pitch: 59 },
  { string: 3, name: 'Sol', pitch: 55 },
  { string: 4, name: 'Re', pitch: 50 },
  { string: 5, name: 'La', pitch: 45 },
  { string: 6, name: 'Mi grave', pitch: 40 },
]

/** Orden en que MiGui pide las cuerdas. */
export const GAME_ORDER = [1, 3, 2, 5, 4, 6]

export interface GameState {
  /** Cuántas cuerdas ya se encontraron. */
  found: number
  message: string
  tone: 'ask' | 'ok' | 'fix' | 'done'
}

export const openString = (string: number) => OPEN_STRINGS[string - 1]

const describe = (string: number) => `la cuerda ${string}, ${openString(string).name}.`

export const START: GameState = { found: 0, message: `Busca ${describe(GAME_ORDER[0])} Es la más delgada.`, tone: 'ask' }

/** Respuesta a tocar una cuerda. Corrige con grosor, que se siente con los dedos, y no con «arriba» o «abajo». */
export function pluck(state: GameState, string: number): GameState {
  const target = GAME_ORDER[state.found]
  const played = openString(string)
  if (target === undefined) return { ...state, message: `Cuerda ${string}, ${played.name}. Toca las que quieras.` }

  if (string !== target) {
    const distance = Math.abs(target - string)
    const steps = distance === 1 ? 'una cuerda' : `${distance} cuerdas`
    return {
      ...state,
      tone: 'fix',
      message: `Esa fue la ${string}, ${played.name}. Muévete ${steps} hacia las más ${target < string ? 'delgadas' : 'gruesas'}.`,
    }
  }

  const found = state.found + 1
  if (found === GAME_ORDER.length) {
    return { found, tone: 'done', message: '¡Encontraste las seis cuerdas! Ya conoces tu guitarra al aire.' }
  }
  return { found, tone: 'ok', message: `Correcto: cuerda ${string}, ${played.name}. Ahora busca ${describe(GAME_ORDER[found])}` }
}
