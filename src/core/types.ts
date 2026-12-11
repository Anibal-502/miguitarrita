/** Cuerda de la guitarra, como en la tablatura: 1 = Mi aguda, 6 = Mi grave. */
export type StringNumber = 1 | 2 | 3 | 4 | 5 | 6

/** Dedo de la mano izquierda: 0 = cuerda al aire, 1 índice, 2 medio, 3 anular, 4 meñique. */
export type Finger = 0 | 1 | 2 | 3 | 4

/** Un evento musical de una práctica: qué nota suena, dónde se toca y cuánto dura. */
export interface NoteEvent {
  /** Altura MIDI (60 = Do central). */
  pitch: number
  string: StringNumber
  /** 0 = cuerda al aire. */
  fret: number
  finger: Finger
  /** Duración en tiempos (1 = negra). */
  beats: number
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
}

/** Evento con su posición en la práctica. */
export interface TimedEvent extends NoteEvent {
  index: number
  /** Inicio, en tiempos, desde el comienzo de la práctica. */
  startBeat: number
}
