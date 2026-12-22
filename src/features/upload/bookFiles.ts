import { downloadDocument } from '../analysis/analysisApi'
import { openPages, type PageSource } from '../analysis/pageImages'
import type { StudyDocument } from './documentsStore'

const THUMB_WIDTH = 440

interface OpenBook {
  source: Promise<PageSource>
  thumbs: Map<number, Promise<string>>
  users: number
}

const open = new Map<number, OpenBook>()

export interface BookHandle {
  source: Promise<PageSource>
  /** La página en pequeño. */
  thumb: (page: number) => Promise<string>
  release: () => void
}

function close(id: number, book: OpenBook) {
  open.delete(id)
  book.source.then((source) => source.close()).catch(() => {})
}

/**
 * Abre un libro o reutiliza el que ya está abierto: leerlo, ver sus miniaturas y revisar una lección
 * comparten una sola descarga. En memoria queda como mucho un libro que nadie está usando.
 */
export function openBook(doc: Pick<StudyDocument, 'id' | 'file_name' | 'storage_path'>): BookHandle {
  let book = open.get(doc.id)
  if (!book) {
    book = {
      source: downloadDocument(doc.storage_path).then((blob) => openPages(blob, doc.file_name)),
      thumbs: new Map(),
      users: 0,
    }
    open.set(doc.id, book)
  }
  const mine = book
  mine.users++
  // Si la descarga falla, la próxima vez se intenta de nuevo.
  mine.source.catch(() => open.get(doc.id) === mine && open.delete(doc.id))
  for (const [id, other] of open) if (other.users === 0) close(id, other)

  let released = false
  return {
    source: mine.source,
    thumb: (page) => {
      let thumb = mine.thumbs.get(page)
      if (!thumb) {
        thumb = mine.source.then((source) => source.image(page, THUMB_WIDTH))
        mine.thumbs.set(page, thumb)
        thumb.catch(() => mine.thumbs.delete(page))
      }
      return thumb
    },
    release: () => {
      if (!released) mine.users--
      released = true
    },
  }
}
