import { useCallback, useEffect, useState } from 'react'
import { estimatedSpeechSeconds } from '../../core/music'

/**
 * Política de anuncios para el lector de pantalla y la voz:
 * - guided: primero se dice la nota y luego suena (lo mejor con TalkBack).
 * - every: cada nota mientras suena.
 * - paused: solo en pausa y en modo paso a paso (para que TalkBack no hable sin parar).
 * - off: solo cambios de estado (reproducir, pausa, práctica completada).
 */
export type AnnouncePolicy = 'guided' | 'every' | 'paused' | 'off'

export const POLICY_LABELS: Record<AnnouncePolicy, string> = {
  guided: 'Antes de cada nota',
  every: 'Mientras suena cada nota',
  paused: 'Solo en pausa y paso a paso',
  off: 'Solo al tocar o pausar',
}

export type AnnouncementKind = 'note' | 'status'

function createUtterance(text: string) {
  const utterance = new SpeechSynthesisUtterance(text)
  utterance.lang = 'es-ES'
  utterance.rate = 1.05
  return utterance
}

export function useAnnouncer(voiceEnabled: boolean) {
  const [message, setMessage] = useState('')

  const announce = useCallback(
    (text: string) => {
      // El espacio duro alterno obliga al lector a repetir un mensaje idéntico.
      setMessage((previous) => (previous === text ? `${text} ` : text))
      if (voiceEnabled && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel()
        window.speechSynthesis.speak(createUtterance(text))
      }
    },
    [voiceEnabled],
  )

  /**
   * Anuncia y resuelve cuando termina de hablar: con la voz guía, al acabar la
   * locución; con TalkBack u otro lector, tras el tiempo estimado de lectura.
   */
  const announceAndWait = useCallback(
    (text: string): Promise<void> => {
      setMessage((previous) => (previous === text ? `${text}\u00a0` : text))
      const estimate = estimatedSpeechSeconds(text) * 1000
      if (!(voiceEnabled && 'speechSynthesis' in window)) {
        return new Promise((resolve) => setTimeout(resolve, estimate))
      }
      return new Promise((resolve) => {
        window.speechSynthesis.cancel()
        const utterance = createUtterance(text)
        const fallback = setTimeout(resolve, estimate + 2000)
        utterance.onend = () => {
          clearTimeout(fallback)
          setTimeout(resolve, 150)
        }
        window.speechSynthesis.speak(utterance)
      })
    },
    [voiceEnabled],
  )

  useEffect(() => {
    if (!('speechSynthesis' in window)) return
    window.speechSynthesis.cancel()
    if (voiceEnabled) window.speechSynthesis.speak(createUtterance('Asistente de voz activado.'))
  }, [voiceEnabled])

  return { message, announce, announceAndWait }
}

/** Decide si un anuncio de nota debe salir según la política y si está sonando. */
export function shouldAnnounceNote(policy: AnnouncePolicy, playing: boolean): boolean {
  if (policy === 'every') return true
  // En modo guiado, mientras suena, la voz la maneja el transporte antes de cada nota.
  if (policy === 'paused' || policy === 'guided') return !playing
  return false
}
