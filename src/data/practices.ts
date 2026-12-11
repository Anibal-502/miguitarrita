import { pitchAt } from '../core/music'
import type { Finger, NoteEvent, Practice, StringNumber } from '../core/types'

/**
 * Nota en primera posición: el dedo coincide con el traste y la altura se
 * calcula con la afinación estándar, así cuerda, traste y nota nunca se contradicen.
 */
function at(string: StringNumber, fret: number, beats = 1): NoteEvent {
  return { pitch: pitchAt(string, fret), string, fret, finger: fret as Finger, beats }
}

const BOOK = 'Libro 1'
const UNIT = 'Unidad 1 · Primeras melodías'
const SOURCE = 'Práctica de muestra creada para el prototipo (no proviene del libro).'

export const PRACTICES: Practice[] = [
  {
    id: 'l1-u1-p1',
    book: BOOK,
    unit: UNIT,
    title: 'Cuerdas al aire: Mi, Si y Sol',
    goal: 'Reconocer las tres cuerdas agudas sin pisar ningún traste.',
    tempo: 72,
    source: SOURCE,
    events: [
      at(1, 0), at(1, 0), at(1, 0), at(1, 0),
      at(2, 0), at(2, 0), at(2, 0), at(2, 0),
      at(3, 0), at(3, 0), at(3, 0), at(3, 0),
      at(1, 0), at(2, 0), at(3, 0, 2),
    ],
  },
  {
    id: 'l1-u1-p2',
    book: BOOK,
    unit: UNIT,
    title: 'Escala de Do mayor',
    goal: 'Subir nota por nota en primera posición, un dedo por traste.',
    tempo: 66,
    source: SOURCE,
    events: [
      at(5, 3), at(4, 0), at(4, 2), at(4, 3),
      at(3, 0), at(3, 2), at(2, 0), at(2, 1, 2),
    ],
  },
  {
    id: 'l1-u1-p3',
    book: BOOK,
    unit: UNIT,
    title: 'Estrellita',
    goal: 'Tocar una melodía completa combinando cuerdas al aire y notas pisadas.',
    tempo: 80,
    source: 'Melodía tradicional (dominio público), arreglo propio en primera posición.',
    events: [
      at(5, 3), at(5, 3), at(3, 0), at(3, 0), at(3, 2), at(3, 2), at(3, 0, 2),
      at(4, 3), at(4, 3), at(4, 2), at(4, 2), at(4, 0), at(4, 0), at(5, 3, 2),
    ],
  },
  {
    id: 'l1-u1-p4',
    book: BOOK,
    unit: UNIT,
    title: 'Lightly Row',
    goal: 'Saltar entre la tercera y la cuarta cuerda manteniendo el pulso.',
    tempo: 84,
    source: 'Canción tradicional alemana (dominio público), arreglo propio en primera posición.',
    events: [
      at(3, 0), at(4, 2), at(4, 2, 2), at(4, 3), at(4, 0), at(4, 0, 2),
      at(5, 3), at(4, 0), at(4, 2), at(4, 3), at(3, 0), at(3, 0), at(3, 0, 2),
      at(3, 0), at(4, 2), at(4, 2, 2), at(4, 3), at(4, 0), at(4, 0, 2),
      at(5, 3), at(4, 2), at(3, 0), at(3, 0), at(5, 3, 4),
    ],
  },
  {
    id: 'l1-u1-p5',
    book: BOOK,
    unit: UNIT,
    title: 'Canción del viento',
    goal: 'Llegar al Do agudo de la segunda cuerda y volver con notas repetidas.',
    tempo: 88,
    source: 'Canción tradicional alemana (dominio público), arreglo propio en primera posición.',
    events: [
      at(5, 3), at(4, 0), at(4, 2), at(4, 3), at(3, 0), at(3, 0), at(3, 0, 2),
      at(3, 2), at(4, 3), at(2, 1), at(3, 2), at(3, 0, 2),
      at(3, 2), at(4, 3), at(2, 1), at(3, 2), at(3, 0, 2),
      at(4, 3), at(4, 3), at(4, 3), at(4, 3), at(4, 2), at(4, 2), at(4, 2), at(4, 2),
      at(4, 0), at(4, 0), at(4, 0), at(4, 0), at(5, 3, 4),
    ],
  },
]
