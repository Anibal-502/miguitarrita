import { describe, expect, it } from 'vitest'
import { safeFileName, type StudyDocument, withoutCopies } from './documentsStore'

describe('safeFileName', () => {
  it('quita acentos, espacios y símbolos', () => {
    expect(safeFileName('Guitarra Suzuki – Volumen 1 (página 3).pdf')).toBe('Guitarra-Suzuki-Volumen-1-pagina-3-.pdf')
  })

  it('nunca devuelve un nombre vacío', () => {
    expect(safeFileName('###')).toBe('documento')
  })
})

describe('withoutCopies', () => {
  const doc = (id: number, file_name: string, readPages: number[] = []) =>
    ({ id, file_name, storage_path: `u/${id}`, readPages }) as unknown as StudyDocument
  const sizes = new Map([['u/1', 500], ['u/2', 500], ['u/3', 900]])

  it('deja una sola copia del mismo archivo, la que ya se leyó', () => {
    expect(withoutCopies([doc(2, 'bach.pdf'), doc(1, 'bach.pdf', [1])], sizes).map((d) => d.id)).toEqual([1])
  })

  it('no confunde fotos distintas que se llaman igual, ni oculta lo que no puede comparar', () => {
    expect(withoutCopies([doc(3, 'image.jpg'), doc(1, 'image.jpg')], sizes)).toHaveLength(2)
    expect(withoutCopies([doc(8, 'image.jpg'), doc(9, 'image.jpg')], sizes)).toHaveLength(2)
  })
})
