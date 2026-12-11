import { describe, expect, it } from 'vitest'
import { safeFileName } from './documentsStore'

describe('safeFileName', () => {
  it('quita acentos, espacios y símbolos', () => {
    expect(safeFileName('Guitarra Suzuki – Volumen 1 (página 3).pdf')).toBe('Guitarra-Suzuki-Volumen-1-pagina-3-.pdf')
  })

  it('nunca devuelve un nombre vacío', () => {
    expect(safeFileName('###')).toBe('documento')
  })
})
