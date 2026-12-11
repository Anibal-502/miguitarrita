import { useCallback, useEffect, useState } from 'react'

/**
 * Política de anuncios para el lector de pantalla y la voz:
 * - every: cada nota mientras suena.
 * - paused: solo en pausa y en modo paso a paso (para que TalkBack no hable sin parar).
 * - off: solo cambios de estado (reproducir, pausa, práctica completada).
 */
export type AnnouncePolicy = 'every' | 'paused' | 'off'

export const POLICY_LABELS: Record<AnnouncePolicy, string> = {
  every: 'Cada nota',
  paused: 'Solo en pausa y paso a paso',
  off: 'Solo cambios de estado',
}

export type AnnouncementKind = 'note' | 'status'

export function useAnnouncer(voiceEnabled: boolean) {
  const [message, setMessage] = useState('')

  const announce = useCallback(
    (text: string) => {
      // El espacio duro alterno obliga al lector a repetir un mensaje idéntico.
      setMessage((previous) => (previous === text ? `${text} ` : text))
      if (voiceEnabled && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel()
        const utterance = new SpeechSynthesisUtterance(text)
        utterance.lang = 'es-ES'
        utterance.rate = 1.05
        window.speechSynthesis.speak(utterance)
      }
    },
    [voiceEnabled],
  )

  useEffect(() => {
    if (!voiceEnabled && 'speechSynthesis' in window) window.speechSynthesis.cancel()
  }, [voiceEnabled])

  return { message, announce }
}

/** Decide si un anuncio de nota debe salir según la política y si está sonando. */
export function shouldAnnounceNote(policy: AnnouncePolicy, playing: boolean): boolean {
  if (policy === 'every') return true
  if (policy === 'paused') return !playing
  return false
}
