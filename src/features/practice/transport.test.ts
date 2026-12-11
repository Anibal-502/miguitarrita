import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { scheduleEvents } from '../../core/schedule'
import { PracticeTransport } from './transport'

const events = scheduleEvents([
  { pitch: 64, string: 1, fret: 0, finger: 0, beats: 1 },
  { pitch: 59, string: 2, fret: 0, finger: 0, beats: 1 },
  { pitch: 55, string: 3, fret: 0, finger: 0, beats: 2 },
])

function setup(speed = 1) {
  const sound = vi.fn()
  const onComplete = vi.fn()
  const transport = new PracticeTransport({ events, tempo: 60, speed, sound, onChange: () => {}, onComplete })
  return { transport, sound, onComplete }
}

beforeEach(() => vi.useFakeTimers())
afterEach(() => vi.useRealTimers())

describe('PracticeTransport', () => {
  it('avanza nota por nota al ritmo del tempo y avisa al terminar', () => {
    const { transport, sound, onComplete } = setup()
    transport.play()
    expect(transport.index).toBe(0)
    vi.advanceTimersByTime(1000)
    expect(transport.index).toBe(1)
    vi.advanceTimersByTime(1000)
    expect(transport.index).toBe(2)
    vi.advanceTimersByTime(1999)
    expect(onComplete).not.toHaveBeenCalled()
    vi.advanceTimersByTime(1)
    expect(transport.status).toBe('finished')
    expect(onComplete).toHaveBeenCalledWith(1)
    expect(sound).toHaveBeenCalledTimes(3)
  })

  it('a media velocidad cada nota dura el doble', () => {
    const { transport, sound } = setup(0.5)
    transport.play()
    expect(sound).toHaveBeenLastCalledWith(events[0], 2)
    vi.advanceTimersByTime(1999)
    expect(transport.index).toBe(0)
    vi.advanceTimersByTime(1)
    expect(transport.index).toBe(1)
  })

  it('pausar detiene el avance y reproducir continúa donde iba', () => {
    const { transport } = setup()
    transport.play()
    vi.advanceTimersByTime(1000)
    transport.pause()
    vi.advanceTimersByTime(5000)
    expect(transport.index).toBe(1)
    expect(transport.status).toBe('paused')
    transport.play()
    expect(transport.index).toBe(1)
    expect(transport.status).toBe('playing')
  })

  it('el modo paso a paso no se sale de la práctica', () => {
    const { transport, sound } = setup()
    transport.step(-1)
    expect(transport.index).toBe(0)
    transport.step(5)
    expect(transport.index).toBe(2)
    expect(transport.status).toBe('paused')
    expect(sound).toHaveBeenCalledTimes(2)
  })

  it('al terminar, reproducir empieza otra vez desde el inicio', () => {
    const { transport } = setup()
    transport.play()
    vi.advanceTimersByTime(4000)
    expect(transport.status).toBe('finished')
    transport.play()
    expect(transport.index).toBe(0)
  })
})
