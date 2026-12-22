import type { PageReading } from '../../core/reading'

/** Fallo al leer una página, con el código que da el servidor. */
export class PageError extends Error {
  readonly code: string

  constructor(code: string, message: string) {
    super(message)
    this.code = code
  }
}

/** Con estos fallos no tiene sentido probar la página siguiente. */
const STOPS = new Set(['not_configured', 'daily_limit', 'session', 'document'])
/** Fallos pasajeros: se vuelve a intentar, esperando cada vez más. Los demás no, porque cada intento cuesta. */
const RETRIES = new Set(['busy', 'network'])
const MAX_RETRIES = 3
/** Si se pierde la conexión, la lectura pudo haberse cobrado: un solo intento más. */
const MAX_NETWORK_RETRIES = 1
/** Tantas páginas seguidas sin poder leerse no son mala suerte: mejor parar que gastar el libro entero. */
const MAX_FAILURES_IN_A_ROW = 5

export interface ReadPagesOptions {
  pages: number[]
  readPage: (page: number, signal: AbortSignal) => Promise<PageReading>
  /** Empieza una página. */
  onStart?: (page: number) => void
  onFail?: (page: number) => void
  onPage: (page: number, reading: PageReading) => void
  /** Al pausar no se empiezan más páginas; las que ya están en camino terminan y se guardan. */
  paused: AbortSignal
  /** Al salir se abandona todo. */
  signal: AbortSignal
  concurrency?: number
  retryDelay?: number
}

export interface ReadPagesResult {
  failed: { page: number; message: string }[]
  /** Motivo por el que se detuvo antes de terminar. */
  stopped?: string
}

const toPageError = (error: unknown) =>
  error instanceof PageError ? error : new PageError('server', error instanceof Error ? error.message : 'No se pudo leer esta página.')

/** Lee varias páginas, unas pocas a la vez y en orden. Una página que falla no detiene a las demás. */
export async function readPages(options: ReadPagesOptions): Promise<ReadPagesResult> {
  const { readPage, onPage, paused, signal, concurrency = 3, retryDelay = 4000 } = options
  const queue = [...options.pages]
  const result: ReadPagesResult = { failed: [] }

  let failuresInARow = 0

  async function attempt(page: number, retry = 0): Promise<PageReading> {
    try {
      return await readPage(page, signal)
    } catch (error) {
      const { code } = toPageError(error)
      const most = code === 'network' ? MAX_NETWORK_RETRIES : MAX_RETRIES
      if (signal.aborted || paused.aborted || retry >= most || !RETRIES.has(code)) throw error
      await new Promise((resolve) => setTimeout(resolve, retryDelay * 2 ** retry))
      return attempt(page, retry + 1)
    }
  }

  async function worker() {
    while (queue.length > 0 && !paused.aborted && !signal.aborted && !result.stopped) {
      const page = queue.shift()!
      try {
        options.onStart?.(page)
        const reading = await attempt(page)
        failuresInARow = 0
        if (!signal.aborted) onPage(page, reading)
      } catch (reason) {
        if (signal.aborted) return
        options.onFail?.(page)
        const error = toPageError(reason)
        if (STOPS.has(error.code)) result.stopped = error.message
        else {
          result.failed.push({ page, message: error.message })
          if (++failuresInARow >= MAX_FAILURES_IN_A_ROW) result.stopped = 'Fallaron varias páginas seguidas, así que la lectura se detuvo.'
        }
      }
    }
  }

  await Promise.all(Array.from({ length: concurrency }, worker))
  result.failed.sort((a, b) => a.page - b.page)
  return result
}
