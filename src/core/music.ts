import type { Finger, NoteEvent, PlacedNote, StringNumber } from './types'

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

/** Los mismos sonidos cuando la fuente los escribe con bemol. */
const SPOKEN_FLATS: Record<number, string> = { 1: 'Re bemol', 3: 'Mi bemol', 6: 'Sol bemol', 8: 'La bemol', 10: 'Si bemol' }
const CIPHER_FLATS: Record<number, string> = { 1: 'D♭', 3: 'E♭', 6: 'G♭', 8: 'A♭', 10: 'B♭' }

const CIPHER_NAMES = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B']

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
export function noteName(pitch: number, flat = false): string {
  return (flat && SPOKEN_FLATS[pitchClass(pitch)]) || SPOKEN_NAMES[pitchClass(pitch)]
}

/** Cifrado americano, para mostrar: "C♯". En voz se sigue usando `noteName`. */
export function cipherName(pitch: number, flat = false): string {
  return (flat && CIPHER_FLATS[pitchClass(pitch)]) || CIPHER_NAMES[pitchClass(pitch)]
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

/** Todas las notas que suenan en un evento, de la más grave a la más aguda. Vacío en un silencio. */
export function soundingNotes(event: NoteEvent): PlacedNote[] {
  if (event.rest) return []
  return [...(event.chord ?? []), event].sort((a, b) => a.pitch - b.pitch)
}

const capitalize = (text: string) => text[0].toUpperCase() + text.slice(1)
const silenceText = (event: NoteEvent) => (event.tied ? 'Mantén la nota.' : event.rest ? 'Silencio.' : undefined)

/** Frase completa para anunciar una nota: "Do. Quinta cuerda (La), traste 3, dedo 3 (anular)." */
export function describeEvent(event: NoteEvent): string {
  const silence = silenceText(event)
  if (silence) return silence
  const notes = soundingNotes(event)
  if (notes.length === 1) return `${noteName(event.pitch, event.flat)}. ${capitalize(positionText(event))}.`
  return `Acorde de ${notes.length} notas. ${notes.map((n) => `${noteName(n.pitch, n.flat)}, ${positionText(n)}`).join('. ')}.`
}

function shortPosition(note: PlacedNote): string {
  if (note.fret === 0) return `cuerda ${note.string} al aire`
  return `cuerda ${note.string}, traste ${note.fret}, dedo ${note.finger}`
}

/** Frase corta para anunciar mientras se practica: "Do. Cuerda 5, traste 3, dedo 3." */
export function shortDescribeEvent(event: NoteEvent): string {
  const silence = silenceText(event)
  if (silence) return silence
  const notes = soundingNotes(event)
  if (notes.length === 1) return `${noteName(event.pitch, event.flat)}. ${capitalize(shortPosition(event))}.`
  return `Juntas: ${notes.map((n) => `${noteName(n.pitch, n.flat)}, ${shortPosition(n)}`).join('. ')}.`
}

/** Segundos aproximados que tarda un lector de pantalla en leer un texto (unas 3,2 palabras por segundo). */
export function estimatedSpeechSeconds(text: string): number {
  const words = text.trim().split(/\s+/).filter(Boolean).length
  return 0.4 + words / 3.2
}
