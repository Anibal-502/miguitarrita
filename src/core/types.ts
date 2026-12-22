/** Cuerda de la guitarra, como en la tablatura: 1 = Mi aguda, 6 = Mi grave. */
export type StringNumber = 1 | 2 | 3 | 4 | 5 | 6

/** Dedo de la mano izquierda: 0 = cuerda al aire, 1 índice, 2 medio, 3 anular, 4 meñique. */
export type Finger = 0 | 1 | 2 | 3 | 4

/** Una nota colocada en la guitarra. */
export interface PlacedNote {
  /** Altura MIDI (60 = Do central). */
  pitch: number
  string: StringNumber
  /** 0 = cuerda al aire. */
  fret: number
  finger: Finger
  /** La fuente la escribe con bemol (Si♭ y no La♯). */
  flat?: boolean
}

/**
 * Un evento musical de una práctica: qué suena, dónde se toca y cuánto dura hasta el siguiente.
 * La nota principal va en el propio evento; si es un acorde, el resto va en `chord`.
 */
export interface NoteEvent extends PlacedNote {
  /** Duración en tiempos (1 = negra). */
  beats: number
  /** Las demás notas que suenan a la vez. La principal es siempre la más aguda. */
  chord?: PlacedNote[]
  /** Silencio: no suena nada. La posición es la de la nota que viene, para preparar la mano. */
  rest?: boolean
  /** Prolonga la nota anterior: se mantiene, no se vuelve a pulsar. */
  tied?: boolean
  /** Primer evento de un compás. */
  bar?: boolean
  /** Por qué esta lectura es dudosa. Sin este campo, no hay dudas pendientes. */
  doubt?: string
}

export interface Meter {
  beats: number
  unit: number
}

/** Una práctica dentro de la ruta de estudio (libro → unidad → práctica). */
export interface Practice {
  id: string
  book: string
  unit: string
  title: string
  /** Qué se aprende en esta práctica, en una frase. */
  goal: string
  /** Tempo base en pulsos por minuto. */
  tempo: number
  /** De dónde sale el material. */
  source: string
  events: NoteEvent[]
  /** Compás; 4/4 si no se indica. */
  meter?: Meter
  /** Armadura: sostenidos (positivo) o bemoles (negativo). */
  fifths?: number
  /** Solo en las lecciones leídas de un documento propio. */
  material?: Material
}

/** De qué documento salió una lección y si alguien ya la revisó. */
export interface Material {
  documentId: number
  /** Página donde empieza y su lugar dentro de ella. */
  page: number
  order: number
  reviewed: boolean
  /** Avisos de la lectura: repeticiones, cejilla, compases que no cuadran… */
  warnings: string[]
}

/** Evento con su posición en la práctica. */
export interface TimedEvent extends NoteEvent {
  index: number
  /** Inicio, en tiempos, desde el comienzo de la práctica. */
  startBeat: number
}
