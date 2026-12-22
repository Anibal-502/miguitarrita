import { describe, expect, it } from 'vitest'
import { pageFraction, readingPercent } from './readingPercent'

const page = (done = 0, measures = 0) => ({ startedAt: 0, done, measures })

describe('readingPercent', () => {
  it('avanza aunque el lector todavía no escriba, sin pasar del 30 % de la página', () => {
    const seen = [0, 5_000, 20_000, 60_000, 600_000].map((now) => pageFraction(page(), now))
    expect(seen).toEqual(seen.toSorted((a, b) => a - b))
    expect(seen[0]).toBe(0)
    expect(seen[4]).toBeLessThanOrEqual(0.3)
  })

  it('sigue los compases escritos y nunca retrocede al empezar a escribir', () => {
    expect(pageFraction(page(0, 40), 600_000)).toBeGreaterThanOrEqual(pageFraction(page(), 600_000))
    expect(readingPercent(1, 0, [page(20, 40)], 0)).toBe(63)
  })

  it('no llega a 100 antes de terminar, aunque haya más compases de los contados', () => {
    expect(readingPercent(1, 0, [page(50, 40)], 0)).toBe(97)
    expect(readingPercent(2, 2, [], 0)).toBe(99)
  })

  it('reparte entre todas las páginas', () => {
    expect(readingPercent(4, 1, [page(40, 40)], 0)).toBe(49)
    expect(readingPercent(0, 0, [], 0)).toBe(0)
  })
})
