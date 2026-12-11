import { describe, expect, it } from 'vitest'
import { eventSeconds, scheduleEvents, secondsPerBeat, totalBeats } from './schedule'
import type { NoteEvent } from './types'

const events: NoteEvent[] = [
  { pitch: 48, string: 5, fret: 3, finger: 3, beats: 1 },
  { pitch: 55, string: 3, fret: 0, finger: 0, beats: 2 },
  { pitch: 57, string: 3, fret: 2, finger: 2, beats: 1 },
]

describe('scheduleEvents', () => {
  it('acumula el inicio de cada nota', () => {
    const timed = scheduleEvents(events)
    expect(timed.map((e) => e.startBeat)).toEqual([0, 1, 3])
    expect(timed.map((e) => e.index)).toEqual([0, 1, 2])
  })
})

describe('tiempos', () => {
  it('a 60 bpm un tiempo dura un segundo', () => {
    expect(secondsPerBeat(60, 1)).toBe(1)
  })

  it('bajar la velocidad alarga las notas sin tocar el tempo base', () => {
    expect(eventSeconds({ beats: 2 }, 60, 0.5)).toBe(4)
  })

  it('rechaza velocidades no positivas', () => {
    expect(() => secondsPerBeat(60, 0)).toThrow(RangeError)
  })

  it('suma la duración total', () => {
    expect(totalBeats(events)).toBe(4)
  })
})
