import { useEffect, useMemo, useReducer, useRef } from 'react'
import { soundingNotes } from '../../core/music'
import { heldBeats, scheduleEvents } from '../../core/schedule'
import type { Practice, TimedEvent } from '../../core/types'
import { guitarSynth } from '../audio/guitarSynth'
import { PracticeTransport } from './transport'

/** Conecta una práctica con el transporte y el sintetizador, y re-renderiza en cada cambio. */
export function usePracticePlayer(
  practice: Practice,
  onComplete: (speed: number) => void,
  leadIn?: (event: TimedEvent) => Promise<void> | undefined,
) {
  const [version, refresh] = useReducer((n: number) => n + 1, 0)
  const speedRef = useRef(1)
  const onCompleteRef = useRef(onComplete)
  const leadInRef = useRef(leadIn)

  useEffect(() => {
    onCompleteRef.current = onComplete
    leadInRef.current = leadIn
  }, [onComplete, leadIn])

  const transport = useMemo(() => {
    const events = scheduleEvents(practice.events)
    const created: PracticeTransport = new PracticeTransport({
      events,
      tempo: practice.tempo,
      // La velocidad elegida se conserva al cambiar de práctica.
      speed: speedRef.current,
      sound: (event, seconds) => {
        // Lo ligado ya está sonando desde la nota anterior.
        if (event.rest || event.tied) return
        const held = (seconds * heldBeats(events, event.index)) / event.beats
        guitarSynth.playTogether(soundingNotes(event).map((note) => note.pitch), held)
      },
      onChange: () => {
        speedRef.current = created.speed
        refresh()
      },
      onComplete: (speed) => onCompleteRef.current(speed),
      leadIn: (event) => leadInRef.current?.(event),
    })
    return created
  }, [practice])

  useEffect(() => () => transport.dispose(), [transport])

  return { transport, version }
}
