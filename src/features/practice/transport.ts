import { eventSeconds } from '../../core/schedule'
import type { TimedEvent } from '../../core/types'

export type TransportStatus = 'idle' | 'playing' | 'paused' | 'finished'

export interface TransportOptions {
  events: TimedEvent[]
  tempo: number
  speed?: number
  /** Hace sonar una nota durante `seconds`. */
  sound: (event: TimedEvent, seconds: number) => void
  /** Se llama cada vez que cambia la nota actual, el estado o la velocidad. */
  onChange: () => void
  /** Se llama al terminar la práctica completa, con la velocidad usada. */
  onComplete: (speed: number) => void
  /**
   * Modo guiado: se espera esta promesa (por ejemplo, la voz diciendo la nota)
   * antes de que la nota suene, para que voz y guitarra no se encimen.
   */
  leadIn?: (event: TimedEvent) => Promise<void> | undefined
}

/**
 * Lleva el avance de una práctica nota por nota. No depende de React ni del
 * audio real, así se puede probar con temporizadores falsos.
 */
export class PracticeTransport {
  index = 0
  status: TransportStatus = 'idle'
  speed: number

  private readonly options: TransportOptions
  private timer: ReturnType<typeof setTimeout> | undefined
  private generation = 0

  constructor(options: TransportOptions) {
    this.options = options
    this.speed = options.speed ?? 1
  }

  get events(): TimedEvent[] {
    return this.options.events
  }

  get current(): TimedEvent {
    return this.events[this.index]
  }

  get next(): TimedEvent | undefined {
    return this.events[this.index + 1]
  }

  play(): void {
    if (this.status === 'playing') return
    const start = this.status === 'finished' ? 0 : this.index
    this.status = 'playing'
    this.advanceTo(start)
  }

  pause(): void {
    this.clearTimer()
    if (this.status === 'playing') this.status = 'paused'
    this.options.onChange()
  }

  toggle(): void {
    if (this.status === 'playing') this.pause()
    else this.play()
  }

  /** Vuelve al inicio y empieza a sonar. */
  restart(): void {
    this.clearTimer()
    this.status = 'playing'
    this.advanceTo(0)
  }

  /** Modo paso a paso: pausa y se mueve `delta` notas, haciéndola sonar. */
  step(delta: number): void {
    this.goTo(this.index + delta)
  }

  /** Pausa y salta a una nota concreta, haciéndola sonar. */
  goTo(index: number): void {
    this.clearTimer()
    this.index = Math.min(Math.max(index, 0), this.events.length - 1)
    this.status = 'paused'
    this.soundCurrent()
    this.options.onChange()
  }

  repeatNote(): void {
    this.soundCurrent()
    this.options.onChange()
  }

  setSpeed(speed: number): void {
    this.speed = speed
    this.options.onChange()
  }

  dispose(): void {
    this.clearTimer()
  }

  private advanceTo(index: number): void {
    this.index = index
    this.options.onChange()
    const generation = ++this.generation
    const lead = this.options.leadIn?.(this.current)
    if (lead) {
      const go = () => {
        if (generation === this.generation && this.status === 'playing') this.soundAndSchedule()
      }
      lead.then(go, go)
    } else {
      this.soundAndSchedule()
    }
  }

  private soundAndSchedule(): void {
    this.soundCurrent()
    const seconds = eventSeconds(this.current, this.options.tempo, this.speed)
    this.timer = setTimeout(() => {
      this.timer = undefined
      if (this.index + 1 < this.events.length) {
        this.advanceTo(this.index + 1)
      } else {
        this.status = 'finished'
        this.options.onChange()
        this.options.onComplete(this.speed)
      }
    }, seconds * 1000)
  }

  private soundCurrent(): void {
    this.options.sound(this.current, eventSeconds(this.current, this.options.tempo, this.speed))
  }

  private clearTimer(): void {
    this.generation++
    if (this.timer !== undefined) {
      clearTimeout(this.timer)
      this.timer = undefined
    }
  }
}
