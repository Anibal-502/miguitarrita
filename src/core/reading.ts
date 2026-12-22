import { pitchAt, STANDARD_TUNING } from './music'
import { measureBeats, writtenPitch } from './notation'
import { handAfter, MAX_FRET, placeNotes, type WantedNote } from './positions'
import type { Finger, Meter, NoteEvent, StringNumber } from './types'

/*
 * De lo que lee el modelo en una página a lecciones que se pueden tocar. La respuesta no se da por
 * buena: cada compás se vuelve a contar aquí, y lo que no cuadra o no se entiende queda marcado
 * como dudoso en vez de corregirse en silencio.
 */

/** Una lección (o un trozo) tal como aparece en una página. */
export interface PageLesson {
  title: string
  unit: string
  goal: string
  /** Sigue la lección con la que terminó la página anterior. */
  continues: boolean
  meter: Meter
  fifths: number
  tempo: number | null
  /** Empieza con un compás incompleto. */
  pickup: boolean
  /** Un texto por compás; ver `parseMeasure`. */
  measures: string[]
  warnings: string[]
}

export interface PageReading {
  /** La página es de una canción para tocar de corrido, no de un libro de lecciones. */
  song: boolean
  lessons: PageLesson[]
}

/** Lección completa, ya unida aunque ocupe varias páginas. */
export interface BookLesson {
  /** Una canción u obra entera, para tocar de corrido. */
  song: boolean
  title: string
  unit: string
  goal: string
  meter: Meter
  fifths: number
  tempo: number
  /** Página donde empieza y orden dentro de ella: la identifican dentro del documento. */
  page: number
  order: number
  events: NoteEvent[]
  warnings: string[]
}

export const DEFAULT_TEMPO = 72
/** Lugar en la ruta de una canción que no viene en ninguna unidad. */
export const SONG_UNIT = 'Canción completa'
const FOUR_FOUR: Meter = { beats: 4, unit: 4 }

const isObject = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null
const text = (value: unknown, max = 160) => (typeof value === 'string' ? value.trim().slice(0, max) : '')
const texts = (value: unknown) => (Array.isArray(value) ? value.map((v) => text(v, 4000)).filter(Boolean) : [])
const integerIn = (value: unknown, min: number, max: number) =>
  Number.isInteger(value) && (value as number) >= min && (value as number) <= max ? (value as number) : null

function parseMeter(beats: unknown, unit: unknown): Meter | null {
  const b = integerIn(beats, 1, 16)
  return b !== null && [1, 2, 4, 8, 16].includes(unit as number) ? { beats: b, unit: unit as number } : null
}

/** Valida la forma de la respuesta de `analyze-page`. */
export function parsePageReading(raw: unknown): PageReading {
  if (!isObject(raw) || !Array.isArray(raw.lessons)) throw new Error('La lectura de la página no tiene el formato esperado.')
  const lessons = raw.lessons.filter(isObject).map((item): PageLesson => {
    const warnings = texts(item.warnings)
    const meter = parseMeter(item.meter_beats, item.meter_unit)
    if (!meter) warnings.push('No se pudo leer el compás: se usa 4/4.')
    return {
      title: text(item.title),
      unit: text(item.unit),
      goal: text(item.goal, 300),
      continues: item.continues_previous === true,
      meter: meter ?? FOUR_FOUR,
      fifths: integerIn(item.key_fifths, -7, 7) ?? 0,
      tempo: integerIn(item.tempo, 20, 300),
      pickup: item.pickup === true,
      measures: texts(item.measures),
      warnings,
    }
  })
  return { song: raw.material === 'song', lessons: lessons.filter((lesson) => lesson.measures.length > 0) }
}

/** "1", "1/2" o "1.5" en tiempos de negra; null si no es una duración posible. */
function parseBeats(value: string): number | null {
  const match = /^(\d+(?:\.\d+)?)(?:\/(\d+))?$/.exec(value)
  if (!match) return null
  const beats = Number(match[1]) / Number(match[2] ?? 1)
  return beats > 0 && beats <= 16 ? beats : null
}

interface ParsedNote extends WantedNote {
  /** La altura escrita y la posición de la tablatura no son la misma nota. */
  conflict: boolean
}

/** "C4", "C4@2.1f1", "C4@2" o, si solo hay tablatura, "@2.1". */
function parseNote(value: string): ParsedNote | null {
  const match = /^([A-Ga-g](?:##|bb|[#b♯♭n])?-?\d)?(?:@([1-6])(?:\.(\d{1,2}))?)?(?:f([0-4]))?$/.exec(value)
  if (!match || (!match[1] && match[3] === undefined)) return null
  const written = match[1] ? writtenPitch(match[1]) : null
  const string = match[2] ? (Number(match[2]) as StringNumber) : undefined
  const fret = match[3] === undefined ? undefined : Number(match[3])
  if (fret !== undefined && fret > MAX_FRET) return null
  // La guitarra suena una octava por debajo de lo escrito.
  const fromStaff = written && written.pitch - 12
  const fromTab = string !== undefined && fret !== undefined ? pitchAt(string, fret) : null
  const pitch = fromTab ?? fromStaff
  if (pitch === null) return null
  const conflict = fromTab !== null && fromStaff !== null && fromTab !== fromStaff
  const finger = match[4] ? (Number(match[4]) as Finger) : undefined
  return { pitch, flat: written?.flat && !conflict, string, fret, finger, conflict }
}

interface MeasureResult {
  events: NoteEvent[]
  /** Traste donde queda el índice al terminar. */
  hand: number
  problems: string[]
}

/**
 * Lee un compás escrito como texto. Cada palabra es lo que empieza a sonar en un momento, con su
 * duración hasta lo siguiente: "C3@5.3f3+E4:1 r:1/2 F#4?:1/2 ~F#4:2".
 * `+` une notas simultáneas, `r` es silencio, `~` prolonga lo anterior y `?` marca una lectura dudosa.
 */
export function parseMeasure(source: string, hand = 1): MeasureResult {
  const events: NoteEvent[] = []
  const problems: string[] = []

  for (const word of source.split(/[\s|]+/).filter(Boolean)) {
    const match = /^(~)?(.+?)(\?)?:([\d./]+)(\?)?$/.exec(word)
    const beats = match && parseBeats(match[4])
    if (!match || !beats) {
      problems.push(`no se entendió «${word.slice(0, 24)}»`)
      continue
    }
    const unsure = match[3] || match[5] ? 'La lectura de esta nota no es segura.' : undefined

    if (/^r$/i.test(match[2])) {
      events.push({ pitch: 64, string: 1, fret: 0, finger: 0, beats, rest: true, ...(unsure && { doubt: unsure }) })
      continue
    }

    const parts = match[2].split('+').map(parseNote)
    const wanted = parts.filter((note) => note !== null)
    if (wanted.length < parts.length) problems.push(`no se entendió «${word.slice(0, 24)}»`)
    if (wanted.length === 0) continue

    let doubt = wanted.some((note) => note.conflict) ? 'El pentagrama y la tablatura no indican la misma nota.' : unsure
    let placed = placeNotes(wanted, hand)
    if (!placed) {
      // La posición indicada no sirve para esa altura o choca con otra: se propone una nueva.
      placed = placeNotes(wanted.map(({ pitch, flat }) => ({ pitch, flat })), hand)
      doubt = 'La cuerda indicada no sirve para tocar esto; MiGui propone otra.'
    }
    if (!placed) {
      problems.push(`hay notas que no se pueden tocar en la guitarra («${word.slice(0, 24)}»)`)
      continue
    }
    hand = handAfter(placed, hand)

    const [main, ...others] = placed.toSorted((a, b) => b.pitch - a.pitch)
    events.push({
      ...main,
      beats,
      ...(others.length > 0 && { chord: others }),
      ...(match[1] && { tied: true }),
      ...(doubt && { doubt }),
    })
  }
  return { events, hand, problems }
}

/** 0.5 → "½"; 1.5 → "1½"; 1.333 → "1,33". */
export function beatsText(beats: number): string {
  const whole = Math.floor(beats + 0.001)
  const rest = beats - whole
  const fraction = [[0, ''], [0.25, '¼'], [0.5, '½'], [0.75, '¾'], [1 / 3, '⅓'], [2 / 3, '⅔']] as const
  const known = fraction.find(([value]) => Math.abs(rest - value) < 0.01)
  if (!known) return beats.toFixed(2).replace('.', ',')
  return `${whole > 0 || !known[1] ? whole : ''}${known[1]}`
}

/** Convierte los compases de un trozo en eventos y comprueba que cada uno sume lo que debe. */
function lessonEvents(lesson: PageLesson, firstNumber: number): { events: NoteEvent[]; warnings: string[] } {
  const size = measureBeats(lesson.meter)
  const events: NoteEvent[] = []
  const warnings: string[] = []
  let hand = 1

  lesson.measures.forEach((source, i) => {
    const measure = parseMeasure(source, hand)
    hand = measure.hand
    const total = measure.events.reduce((sum, event) => sum + event.beats, 0)
    const isLast = i === lesson.measures.length - 1
    // La anacrusa y el compás final que la completa pueden quedar cortos.
    const mayBeShort = lesson.pickup && (i === 0 || isLast) && total < size
    const problems = [...measure.problems]
    if (Math.abs(total - size) > 0.02 && !mayBeShort) {
      problems.push(`suma ${beatsText(total)} tiempos de negra y debería sumar ${beatsText(size)}`)
    }
    if (problems.length > 0) warnings.push(`Compás ${firstNumber + i}: ${problems.join('; ')}.`)
    const [first] = measure.events
    if (!first) return
    first.bar = true
    if (problems.length > 0) first.doubt = `Revisa este compás: ${problems.join('; ')}.`
    events.push(...measure.events)
  })
  return { events, warnings }
}

/** Compases que no suman lo que deben. Al principio y al final pueden quedar cortos por la anacrusa. */
export function unevenBars(events: NoteEvent[], meter: Meter): number[] {
  const size = measureBeats(meter)
  const totals: number[] = []
  for (const [i, event] of events.entries()) {
    if (i === 0 || event.bar) totals.push(0)
    totals[totals.length - 1] += event.beats
  }
  return totals.flatMap((total, i) => {
    const edge = i === 0 || i === totals.length - 1
    return Math.abs(total - size) < 0.02 || (edge && total < size) ? [] : [i + 1]
  })
}

/** Un silencio toma la posición de la nota que viene (o la anterior), para que la mano se prepare. */
export function prepareRests(events: NoteEvent[]): NoteEvent[] {
  return events.map((event, i) => {
    if (!event.rest) return event
    const near = events.slice(i + 1).find((e) => !e.rest) ?? events.slice(0, i).findLast((e) => !e.rest)
    return near ? { ...event, pitch: near.pitch, string: near.string, fret: near.fret, finger: near.finger } : event
  })
}

const sameTitle = (a: string, b: string) => a.localeCompare(b, 'es', { sensitivity: 'base', ignorePunctuation: true }) === 0

/**
 * Une las páginas leídas en lecciones, en el orden del libro. En un libro de estudio, cada ejercicio
 * es una lección. Una canción es una sola, de la primera a la última página: solo otro título la termina.
 */
export function assembleBook(pages: { page: number; reading: PageReading }[]): BookLesson[] {
  const lessons: (BookLesson & { measures: number })[] = []
  let lastPage = Number.NaN
  let unit = ''

  for (const { page, reading } of pages.toSorted((a, b) => a.page - b.page)) {
    reading.lessons.forEach((part, order) => {
      const previous = lessons.at(-1)
      const joins =
        previous !== undefined &&
        (order > 0 || lastPage === page - 1) &&
        (reading.song
          ? previous.song && (!part.title || sameTitle(part.title, previous.title))
          : part.continues && order === 0)
      if (part.unit) unit = part.unit
      const { events, warnings } = lessonEvents(part, joins ? previous.measures + 1 : 1)
      const allWarnings = [...part.warnings, ...warnings]
      if (joins) {
        if (part.meter.beats !== previous.meter.beats || part.meter.unit !== previous.meter.unit) {
          previous.warnings.push(`Cambia a ${part.meter.beats}/${part.meter.unit} en el compás ${previous.measures + 1}.`)
        }
        previous.events.push(...events)
        previous.warnings.push(...allWarnings)
        previous.measures += part.measures.length
        return
      }
      if (part.continues) allWarnings.unshift('Parece que esta lección empieza en una página que no se ha leído.')
      lessons.push({
        song: reading.song,
        title: part.title || `${reading.song ? 'Canción' : 'Lección'} de la página ${page}`,
        unit: unit || (reading.song ? SONG_UNIT : ''),
        goal: part.goal,
        meter: part.meter,
        fifths: part.fifths,
        tempo: part.tempo ?? DEFAULT_TEMPO,
        page,
        order,
        events,
        warnings: allWarnings,
        measures: part.measures.length,
      })
    })
    // Una página sin música en medio no corta la lección; una sin leer, sí.
    lastPage = page
  }

  return lessons
    .filter((lesson) => lesson.events.some((event) => !event.rest))
    .map(({ measures: _, ...lesson }) => ({ ...lesson, events: prepareRests(lesson.events) }))
}

export const countDoubts = (events: NoteEvent[]) => events.filter((event) => event.doubt).length

/** Comprueba eventos guardados antes de usarlos; lo que no se puede tocar se descarta. */
export function isPlayable(event: unknown): event is NoteEvent {
  if (!isObject(event)) return false
  const placed = (note: unknown) =>
    isObject(note) &&
    (note.string as number) in STANDARD_TUNING &&
    integerIn(note.fret, 0, 24) !== null &&
    Number.isFinite(note.pitch)
  return placed(event) && Number(event.beats) > 0 && (event.chord === undefined || (Array.isArray(event.chord) && event.chord.every(placed)))
}
