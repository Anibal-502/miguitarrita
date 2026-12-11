import { useEffect, useMemo, useReducer, useRef } from 'react'
import { scheduleEvents } from '../../core/schedule'
import type { Practice } from '../../core/types'
import { guitarSynth } from '../audio/guitarSynth'
import { PracticeTransport } from './transport'

/** Conecta una práctica con el transporte y el sintetizador, y re-renderiza en cada cambio. */
export function usePracticePlayer(practice: Practice, onComplete: (speed: number) => void) {
  const [version, refresh] = useReducer((n: number) => n + 1, 0)
  const speedRef = useRef(1)
  const onCompleteRef = useRef(onComplete)

  useEffect(() => {
    onCompleteRef.current = onComplete
  }, [onComplete])

  const transport = useMemo(() => {
    const created: PracticeTransport = new PracticeTransport({
      events: scheduleEvents(practice.events),
      tempo: practice.tempo,
      // La velocidad elegida se conserva al cambiar de práctica.
      speed: speedRef.current,
      sound: (event, seconds) => guitarSynth.play(event.pitch, seconds),
      onChange: () => {
        speedRef.current = created.speed
        refresh()
      },
      onComplete: (speed) => onCompleteRef.current(speed),
    })
    return created
  }, [practice])

  useEffect(() => () => transport.dispose(), [transport])

  return { transport, version }
}
