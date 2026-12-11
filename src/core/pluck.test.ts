import { describe, expect, it } from 'vitest'
import { pluckName, suggestPluck } from './pluck'

describe('mano derecha sugerida', () => {
  it('usa el pulgar en las cuerdas graves', () => {
    expect(suggestPluck({ string: 4, index: 0 })).toBe('p')
    expect(suggestPluck({ string: 6, index: 3 })).toBe('p')
  })

  it('alterna índice y medio en las cuerdas agudas', () => {
    expect(suggestPluck({ string: 1, index: 0 })).toBe('i')
    expect(suggestPluck({ string: 2, index: 1 })).toBe('m')
    expect(suggestPluck({ string: 3, index: 2 })).toBe('i')
  })

  it('nombra el dedo con su letra', () => {
    expect(pluckName('m')).toBe('medio (m)')
  })
})
