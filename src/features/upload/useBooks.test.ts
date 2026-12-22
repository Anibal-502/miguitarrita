import { describe, expect, it } from 'vitest'
import type { Practice } from '../../core/types'
import { mergeLessons } from '../practice/userPractices'
import { pageRanges } from './useBooks'

describe('pageRanges', () => {
  it('junta las páginas seguidas', () => {
    expect(pageRanges([3])).toBe('3')
    expect(pageRanges([3, 5, 6, 7, 8, 12])).toBe('3, 5 a 8 y 12')
  })
})

describe('mergeLessons', () => {
  const lesson = (id: number, page: number, title = 'x', documentId = 1): Practice => ({
    id: `user-${id}`,
    book: 'b',
    unit: 'u',
    title,
    goal: '',
    tempo: 72,
    source: '',
    events: [],
    material: { documentId, page, order: 0, reviewed: false, warnings: [] },
  })

  it('ordena por página aunque terminen de leerse en desorden', () => {
    const merged = mergeLessons([lesson(1, 1), lesson(9, 1, 'x', 2)], { saved: [lesson(3, 10), lesson(2, 4)], removed: [] })
    expect(merged.map((p) => p.id)).toEqual(['user-1', 'user-2', 'user-3', 'user-9'])
  })

  it('conserva el objeto de lo que no cambió y quita lo que ya no existe', () => {
    const [a, b, c] = [lesson(1, 1), lesson(2, 2), lesson(3, 3)]
    const merged = mergeLessons([a, b, c], { saved: [lesson(1, 1), lesson(2, 2, 'nuevo')], removed: ['user-3'] })
    expect(merged).toHaveLength(2)
    expect(merged[0]).toBe(a)
    expect(merged[1].title).toBe('nuevo')
  })
})
