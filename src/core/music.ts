import type { Finger, NoteEvent, StringNumber } from './types'

/** Afinación estándar, altura MIDI de cada cuerda al aire. */
export const STANDARD_TUNING: Record<StringNumber, number> = {
  1: 64,
  2: 59,
  3: 55,
  4: 50,
  5: 45,
  6: 40,
}

export const STRINGS: StringNumber[] = [1, 2, 3, 4, 5, 6]

const SPOKEN_NAMES = [
  'Do',
  'Do sostenido',
  'Re',
  'Re sostenido',
  'Mi',
  'Fa',
  'Fa sostenido',
  'Sol',
  'Sol sostenido',
  'La',
  'La sostenido',
  'Si',
]

const SHORT_NAMES = ['Do', 'Do♯', 'Re', 'Re♯', 'Mi', 'Fa', 'Fa♯', 'Sol', 'Sol♯', 'La', 'La♯', 'Si']

const ORDINALS: Record<StringNumber, string> = {
  1: 'primera',
  2: 'segunda',
  3: 'tercera',
  4: 'cuarta',
  5: 'quinta',
  6: 'sexta',
}

const OPEN_STRING_NAMES: Record<StringNumber, string> = {
  1: 'Mi aguda',
  2: 'Si',
  3: 'Sol',
  4: 'Re',
  5: 'La',
  6: 'Mi grave',
}

const FINGER_NAMES: Record<Exclude<Finger, 0>, string> = {
  1: 'índice',
  2: 'medio',
  3: 'anular',
  4: 'meñique',
}

const pitchClass = (pitch: number) => ((pitch % 12) + 12) % 12

/** Nombre de la nota para leerlo en voz alta: "Do sostenido". */
export function noteName(pitch: number): string {
  return SPOKEN_NAMES[pitchClass(pitch)]
}

/** Nombre corto para mostrar: "Do♯". */
export function shortNoteName(pitch: number): string {
  return SHORT_NAMES[pitchClass(pitch)]
}

export function midiToFrequency(pitch: number): number {
  return 440 * 2 ** ((pitch - 69) / 12)
}

/** Altura que suena en una cuerda y traste con afinación estándar. */
export function pitchAt(string: StringNumber, fret: number): number {
  return STANDARD_TUNING[string] + fret
}

/** "quinta cuerda (La)". */
export function stringName(string: StringNumber): string {
  return `${ORDINALS[string]} cuerda (${OPEN_STRING_NAMES[string]})`
}

export function openStringName(string: StringNumber): string {
  return OPEN_STRING_NAMES[string]
}

/** "dedo 3 (anular)" o "al aire". */
export function fingerName(finger: Finger): string {
  return finger === 0 ? 'al aire' : `dedo ${finger} (${FINGER_NAMES[finger]})`
}

/** Dónde se toca la nota: "quinta cuerda (La), traste 3, dedo 3 (anular)". */
export function positionText(event: Pick<NoteEvent, 'string' | 'fret' | 'finger'>): string {
  if (event.fret === 0) return `${stringName(event.string)}, al aire`
  return `${stringName(event.string)}, traste ${event.fret}, ${fingerName(event.finger)}`
}

/** Frase completa para anunciar una nota: "Do. Quinta cuerda (La), traste 3, dedo 3 (anular)." */
export function describeEvent(event: NoteEvent): string {
  const position = positionText(event)
  return `${noteName(event.pitch)}. ${position[0].toUpperCase()}${position.slice(1)}.`
}

/** Frase corta para anunciar mientras se practica: "Do. Cuerda 5, traste 3, dedo 3." */
export function shortDescribeEvent(event: NoteEvent): string {
  if (event.fret === 0) return `${noteName(event.pitch)}. Cuerda ${event.string} al aire.`
  return `${noteName(event.pitch)}. Cuerda ${event.string}, traste ${event.fret}, dedo ${event.finger}.`
}

/** Segundos aproximados que tarda un lector de pantalla en leer un texto (unas 3,2 palabras por segundo). */
export function estimatedSpeechSeconds(text: string): number {
  const words = text.trim().split(/\s+/).filter(Boolean).length
  return 0.4 + words / 3.2
}
