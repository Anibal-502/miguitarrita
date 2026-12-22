import { describe, expect, it } from 'vitest'
import type { Practice } from '../../core/types'
import { lessonSheets } from './lessonSheets'

const lesson = (id: number, unit: string) => ({ id: `${id}`, unit }) as Practice

describe('lessonSheets', () => {
  it('no mezcla unidades ni pierde lecciones', () => {
    const lessons = [1, 2, 3, 4, 5].map((n) => lesson(n, 'A')).concat(lesson(6, 'B'))
    const sheets = lessonSheets(lessons, 4)
    expect(sheets.map((s) => [s.unit, s.from, s.lessons.length, s.unitSize])).toEqual([
      ['A', 1, 4, 5],
      ['A', 5, 1, 5],
      ['B', 1, 1, 1],
    ])
    expect(sheets.flatMap((s) => s.lessons)).toEqual(lessons)
  })

  it('sin lecciones no hay grupos', () => {
    expect(lessonSheets([])).toEqual([])
  })
})
