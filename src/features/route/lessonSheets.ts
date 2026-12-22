import type { Practice } from '../../core/types'

export interface LessonSheet {
  unit: string
  lessons: Practice[]
  /** Lugar de la primera dentro de su unidad, desde 1, y cuántas tiene la unidad. */
  from: number
  unitSize: number
}

export const SHEET_SIZE = 4

/** Reparte las lecciones en grupos cortos, sin mezclar unidades ni alterar el orden del libro. */
export function lessonSheets(lessons: Practice[], size = SHEET_SIZE): LessonSheet[] {
  const units: Practice[][] = []
  for (const lesson of lessons) {
    const last = units.at(-1)
    if (last && last[0].unit === lesson.unit) last.push(lesson)
    else units.push([lesson])
  }
  return units.flatMap((unit) =>
    Array.from({ length: Math.ceil(unit.length / size) }, (_, i) => ({
      unit: unit[0].unit,
      lessons: unit.slice(i * size, (i + 1) * size),
      from: i * size + 1,
      unitSize: unit.length,
    })),
  )
}
