import type { NoteEvent, TimedEvent } from './types'

/** Numera los eventos y calcula en qué tiempo empieza cada uno. */
export function scheduleEvents(events: NoteEvent[]): TimedEvent[] {
  let beat = 0
  return events.map((event, index) => {
    const timed = { ...event, index, startBeat: beat }
    beat += event.beats
    return timed
  })
}

/** Segundos que dura un tiempo, según el tempo base y la velocidad elegida (1 = normal). */
export function secondsPerBeat(tempo: number, speed: number): number {
  if (tempo <= 0 || speed <= 0) throw new RangeError('El tempo y la velocidad deben ser positivos')
  return 60 / (tempo * speed)
}

export function eventSeconds(event: Pick<NoteEvent, 'beats'>, tempo: number, speed: number): number {
  return event.beats * secondsPerBeat(tempo, speed)
}

export function totalBeats(events: Pick<NoteEvent, 'beats'>[]): number {
  return events.reduce((sum, event) => sum + event.beats, 0)
}
