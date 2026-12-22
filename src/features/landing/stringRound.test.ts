import { describe, expect, it } from 'vitest'
import { GAME_ORDER, pluck, START } from './stringRound'

describe('juego de las seis cuerdas', () => {
  it('avanza al tocar la cuerda pedida y anuncia la siguiente', () => {
    const next = pluck(START, 1)
    expect(next).toMatchObject({ found: 1, tone: 'ok' })
    expect(next.message).toBe('Correcto: cuerda 1, Mi agudo. Ahora busca la cuerda 3, Sol.')
  })

  it('espera y corrige por grosor cuando la cuerda es otra', () => {
    const afterFirst = pluck(START, 1)
    expect(pluck(afterFirst, 5)).toEqual({ found: 1, tone: 'fix', message: 'Esa fue la 5, La. Muévete 2 cuerdas hacia las más delgadas.' })
    expect(pluck(afterFirst, 2).message).toBe('Esa fue la 2, Si. Muévete una cuerda hacia las más gruesas.')
  })

  it('termina con las seis y deja seguir tocando', () => {
    const done = GAME_ORDER.reduce(pluck, START)
    expect(done).toMatchObject({ found: 6, tone: 'done' })
    expect(pluck(done, 4)).toMatchObject({ found: 6, tone: 'done', message: 'Cuerda 4, Re. Toca las que quieras.' })
  })
})
