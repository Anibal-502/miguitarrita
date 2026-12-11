import { describe, expect, it } from 'vitest'
import { shouldAnnounceNote } from './useAnnouncer'

describe('política de anuncios', () => {
  it('cada nota anuncia siempre', () => {
    expect(shouldAnnounceNote('every', true)).toBe(true)
    expect(shouldAnnounceNote('every', false)).toBe(true)
  })

  it('solo en pausa calla mientras suena', () => {
    expect(shouldAnnounceNote('paused', true)).toBe(false)
    expect(shouldAnnounceNote('paused', false)).toBe(true)
  })

  it('el modo guiado no anuncia por su cuenta mientras suena (lo hace antes de cada nota)', () => {
    expect(shouldAnnounceNote('guided', true)).toBe(false)
    expect(shouldAnnounceNote('guided', false)).toBe(true)
  })

  it('solo estado nunca anuncia notas', () => {
    expect(shouldAnnounceNote('off', false)).toBe(false)
  })
})
