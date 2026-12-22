import { describe, expect, it } from 'vitest'
import { soundingNotes } from './music'
import { assembleBook, countDoubts, isPlayable, parseMeasure, parsePageReading, SONG_UNIT, unevenBars } from './reading'

const lesson = (change: Record<string, unknown> = {}) => ({
  title: 'Estudio',
  unit: '',
  goal: '',
  continues_previous: false,
  meter_beats: 4,
  meter_unit: 4,
  key_fifths: 0,
  tempo: null,
  pickup: false,
  measures: ['C4:1 D4:1 E4:1 F4:1'],
  warnings: [],
  ...change,
})
const book = (...pages: [number, ...ReturnType<typeof lesson>[]][]) =>
  assembleBook(pages.map(([page, ...lessons]) => ({ page, reading: parsePageReading({ lessons }) })))

describe('parseMeasure', () => {
  it('transpone lo escrito y propone la primera posición', () => {
    const { events, problems } = parseMeasure('E5:1 C5:1/2 E3:2')
    expect(problems).toEqual([])
    expect(events[0]).toMatchObject({ pitch: 64, string: 1, fret: 0, beats: 1 })
    expect(events[1]).toMatchObject({ pitch: 60, string: 2, fret: 1, finger: 1, beats: 0.5 })
    expect(events[2]).toMatchObject({ pitch: 40, string: 6, fret: 0 })
  })

  it('estira el meñique en vez de mover la mano', () => {
    const fingers = parseMeasure('F5:1 G5:1 A5:1 G5:1').events.map((e) => e.finger)
    expect(fingers.slice(0, 3)).toEqual([1, 3, 4])
  })

  it('respeta la posición y el dedo impresos', () => {
    expect(parseMeasure('E5@2.5f4:1').events[0]).toMatchObject({ pitch: 64, string: 2, fret: 5, finger: 4 })
    // Solo el número de cuerda: el traste sale de la altura.
    expect(parseMeasure('E5@2:1').events[0]).toMatchObject({ string: 2, fret: 5 })
  })

  it('lee tablatura sin pentagrama', () => {
    expect(parseMeasure('@5.3:1').events[0]).toMatchObject({ pitch: 48, string: 5, fret: 3, finger: 3 })
  })

  it('pone cada nota de un acorde en su cuerda, con la más aguda como principal', () => {
    const [event] = parseMeasure('C4+E4+G4+C5+E5:4').events
    expect(soundingNotes(event).map((n) => [n.string, n.fret])).toEqual([[5, 3], [4, 2], [3, 0], [2, 1], [1, 0]])
    expect(event.pitch).toBe(64)
    expect(event.doubt).toBeUndefined()
  })

  it('marca la duda del modelo y la contradicción entre pentagrama y tablatura', () => {
    expect(parseMeasure('C5?:1').events[0].doubt).toBeDefined()
    expect(parseMeasure('C5@2.3:1').events[0]).toMatchObject({ pitch: 62, doubt: expect.stringContaining('tablatura') })
  })

  it('distingue silencios, ligaduras y tresillos', () => {
    const { events } = parseMeasure('r:1 ~C5:2 D5:1/3')
    expect(events[0].rest).toBe(true)
    expect(events[1].tied).toBe(true)
    expect(events[2].beats).toBeCloseTo(1 / 3)
  })

  it('no inventa: dice lo que no entendió', () => {
    const { events, problems } = parseMeasure('C5:1 X9:1 C5:0 C2:1 @2.25:1')
    expect(events).toHaveLength(1)
    expect(problems).toHaveLength(4)
  })
})

describe('assembleBook', () => {
  it('marca el compás que no suma lo que debe', () => {
    const [result] = book([1, lesson({ measures: ['C4:4', 'C4:1 D4:1'] })])
    expect(result.warnings[0]).toMatch(/Compás 2: suma 2 .* 4/)
    expect(countDoubts(result.events)).toBe(1)
  })

  it('admite la anacrusa y el compás final que la completa, pero no un exceso', () => {
    const measures = ['G4:1', 'C5:1 D5:1 E5:1', 'C5:2']
    const three = { meter_beats: 3, meter_unit: 4, pickup: true }
    expect(book([1, lesson({ ...three, measures })])[0].warnings).toEqual([])
    expect(book([1, lesson({ ...three, measures: ['G4:5', ...measures] })])[0].warnings).toHaveLength(2)
  })

  it('cuenta bien 6/8', () => {
    const [result] = book([1, lesson({ meter_beats: 6, meter_unit: 8, measures: ['C5:3/2 D5:1/2 E5:1/2 F5:1/2'] })])
    expect(result.warnings).toEqual([])
  })

  it('une una lección que sigue en la página siguiente', () => {
    const next = lesson({ title: '', continues_previous: true, measures: ['G4:4', 'G4:1'] })
    const [only, ...others] = book([2, next], [1, lesson()])
    expect(others).toEqual([])
    expect(only).toMatchObject({ title: 'Estudio', page: 1, order: 0 })
    expect(only.events).toHaveLength(6)
    expect(only.warnings[0]).toMatch(/Compás 3/)
  })

  it('no une páginas si falta una en medio, y lo avisa', () => {
    const lessons = book([1, lesson()], [3, lesson({ title: '', continues_previous: true })])
    expect(lessons).toHaveLength(2)
    expect(lessons[1].title).toBe('Lección de la página 3')
    expect(lessons[1].warnings[0]).toMatch(/no se ha leído/)
  })

  it('mantiene la unidad hasta que aparece otra', () => {
    expect(book([1, lesson({ unit: 'Unidad 1' }), lesson()], [2, lesson({ unit: 'Unidad 2' })]).map((l) => l.unit)).toEqual([
      'Unidad 1',
      'Unidad 1',
      'Unidad 2',
    ])
  })

  it('omite lo que no tiene notas y prepara la mano en los silencios', () => {
    const lessons = book([1, lesson({ measures: ['r:4'] }), lesson({ measures: ['r:2 C5:2'] })])
    expect(lessons).toHaveLength(1)
    expect(lessons[0].events[0]).toMatchObject({ rest: true, string: 2, fret: 1 })
  })

  it('soporta datos malos sin romperse', () => {
    expect(() => parsePageReading('hola')).toThrow()
    const [result] = book([1, lesson({ meter_beats: 99, key_fifths: 40, tempo: -3 })])
    expect(result).toMatchObject({ meter: { beats: 4, unit: 4 }, fifths: 0, tempo: 72 })
  })
})

describe('canción o libro de lecciones', () => {
  const song = (page: number, ...lessons: ReturnType<typeof lesson>[]) => ({ page, reading: parsePageReading({ material: 'song', lessons }) })

  it('una canción de varias páginas es una sola lección, aunque el lector no diga que continúa', () => {
    const result = assembleBook([
      song(1, lesson({ title: 'Gavota' })),
      song(2, lesson({ title: '' }), lesson({ title: 'GAVOTA' })),
      song(3, lesson({ title: '', continues_previous: true })),
    ])
    expect(result).toHaveLength(1)
    expect(result[0]).toMatchObject({ song: true, title: 'Gavota', unit: SONG_UNIT, page: 1 })
    expect(result[0].events).toHaveLength(16)
  })

  it('en un cancionero, cada título empieza otra canción', () => {
    const result = assembleBook([song(1, lesson({ title: 'Una' })), song(2, lesson({ title: '' }), lesson({ title: 'Otra' }))])
    expect(result.map((l) => [l.title, l.events.length])).toEqual([['Una', 8], ['Otra', 4]])
  })

  it('en un libro de estudio no se juntan los ejercicios', () => {
    const result = book([1, lesson({ title: '' }), lesson({ title: '' })], [2, lesson({ title: 'Estudio' })])
    expect(result).toHaveLength(3)
    expect(result.every((l) => !l.song)).toBe(true)
  })

  it('avisa si la canción cambia de compás', () => {
    const [result] = assembleBook([song(1, lesson(), lesson({ title: '', meter_beats: 3, measures: ['C4:3'] }))])
    expect(result.warnings).toEqual(['Cambia a 3/4 en el compás 2.'])
  })
})

describe('revisión', () => {
  it('encuentra compases desiguales después de editar', () => {
    const [{ events }] = book([1, lesson({ measures: ['C4:4', 'C4:4', 'C4:4'] })])
    expect(unevenBars(events, { beats: 4, unit: 4 })).toEqual([])
    events[1] = { ...events[1], beats: 3 }
    expect(unevenBars(events, { beats: 4, unit: 4 })).toEqual([2])
  })

  it('descarta eventos guardados imposibles', () => {
    expect(isPlayable({ pitch: 60, string: 2, fret: 1, finger: 1, beats: 1 })).toBe(true)
    expect(isPlayable({ pitch: 60, string: 9, fret: 1, beats: 1 })).toBe(false)
    expect(isPlayable(null)).toBe(false)
  })
})
