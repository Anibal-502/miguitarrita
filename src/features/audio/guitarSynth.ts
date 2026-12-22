import { midiToFrequency } from '../../core/music'

/**
 * Sonido de cuerda pulsada con el algoritmo Karplus-Strong. Se genera en el
 * navegador, sin archivos de audio, y cada altura se calcula una sola vez.
 */
export class GuitarSynth {
  private context: AudioContext | null = null
  private readonly buffers = new Map<number, AudioBuffer>()

  /** Crea o reanuda el contexto de audio. Debe llamarse desde un gesto de la persona. */
  unlock(): AudioContext {
    if (!this.context) this.context = new AudioContext()
    if (this.context.state === 'suspended') void this.context.resume()
    return this.context
  }

  /** Varias notas a la vez: un rasgueo muy breve, y cada una más suave para que juntas no saturen. */
  playTogether(pitches: number[], seconds: number): void {
    pitches.forEach((pitch, i) => this.play(pitch, seconds, 0.7 / Math.sqrt(pitches.length), i * 0.012))
  }

  play(pitch: number, seconds: number, volume = 0.7, delay = 0): void {
    const context = this.unlock()
    const source = context.createBufferSource()
    source.buffer = this.bufferFor(context, pitch)
    const gain = context.createGain()
    const now = context.currentTime + delay
    const release = now + Math.max(0.15, seconds * 0.95)
    gain.gain.setValueAtTime(volume, now)
    gain.gain.setTargetAtTime(0, release, 0.04)
    source.connect(gain).connect(context.destination)
    source.start(now)
    source.stop(release + 0.3)
  }

  private bufferFor(context: AudioContext, pitch: number): AudioBuffer {
    const cached = this.buffers.get(pitch)
    if (cached) return cached

    const rate = context.sampleRate
    const period = Math.max(2, Math.round(rate / midiToFrequency(pitch)))
    const length = Math.floor(rate * 2.5)
    const buffer = context.createBuffer(1, length, rate)
    const out = buffer.getChannelData(0)

    // Ruido inicial suavizado: da un ataque más cálido, de cuerda de nailon.
    const ring = new Float32Array(period)
    let previous = 0
    for (let i = 0; i < period; i++) {
      const noise = Math.random() * 2 - 1
      previous = 0.6 * noise + 0.4 * previous
      ring[i] = previous
    }

    let position = 0
    for (let i = 0; i < length; i++) {
      const nextPosition = (position + 1) % period
      const value = ring[position]
      ring[position] = 0.996 * 0.5 * (value + ring[nextPosition])
      out[i] = value
      position = nextPosition
    }

    this.buffers.set(pitch, buffer)
    return buffer
  }
}

export const guitarSynth = new GuitarSynth()
