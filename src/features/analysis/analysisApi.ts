import { FunctionsHttpError } from '@supabase/supabase-js'
import { type PageReading, parsePageReading } from '../../core/reading'
import { allRows } from '../../lib/rows'
import { supabase } from '../../lib/supabase'
import { ensureSession } from '../progress/progressStore'
import type { DocumentStatus } from '../upload/documentsStore'
import { PageError } from './bookReader'

function requireClient() {
  if (!supabase) throw new Error('Supabase no está configurado')
  return supabase
}

/** Descarga un documento propio desde el bucket privado. */
export async function downloadDocument(storagePath: string): Promise<Blob> {
  const client = requireClient()
  await ensureSession()
  const { data, error } = await client.storage.from('documentos').download(storagePath)
  if (error) throw error
  return data
}

/** Avance de una página: compases escritos y los que el lector cuenta en ella. */
export type OnMeasures = (done: number, total: number) => void

/** Sigue los eventos de `analyze-page` hasta la lectura, que llega en el último. */
export async function followReading(response: Response, onMeasures: OnMeasures): Promise<PageReading> {
  // Cortarse a mitad no se reintenta solo: cada intento cuesta.
  const cut = () => new PageError('cut', 'La lectura se cortó antes de terminar la página.')
  const reader = response.body!.pipeThrough(new TextDecoderStream()).getReader()
  let buffer = ''
  for (;;) {
    const { done, value } = await reader.read().catch(() => {
      throw cut()
    })
    if (done) throw cut()
    buffer += value
    const events = buffer.split('\n\n')
    buffer = events.pop()!
    for (const text of events) {
      const event = JSON.parse(text.replace(/^data: /, ''))
      if (event.type === 'progress') onMeasures(event.done, event.total)
      if (event.type === 'error') throw new PageError(event.code, event.message)
      if (event.type === 'reading') return parsePageReading(event.reading)
    }
  }
}

/** Manda una página a la Edge Function `analyze-page`, que la lee y guarda la lectura. */
export async function readPage(documentId: number, page: number, image: string, signal: AbortSignal, onMeasures: OnMeasures): Promise<PageReading> {
  const { data, error } = await requireClient().functions.invoke('analyze-page', {
    body: { document_id: documentId, page, image },
    signal,
  })
  // Una página que ya estaba leída llega directa, sin eventos.
  if (!error) return data instanceof Response ? followReading(data, onMeasures) : parsePageReading(data)
  if (!(error instanceof FunctionsHttpError)) throw new PageError('network', 'Se perdió la conexión con el lector.')
  const response = error.context as Response
  const body = (await response.json().catch(() => null)) as { code?: string; message?: string } | null
  if (response.status === 404 && body?.code !== 'document') {
    throw new PageError('not_configured', 'La lectura de libros todavía no está activada en este proyecto.')
  }
  throw new PageError(body?.code ?? 'server', body?.message ?? 'No se pudo leer esta página.')
}

/** Páginas del documento que ya se leyeron. */
export async function loadReadings(documentId: number): Promise<Map<number, PageReading>> {
  const client = requireClient()
  await ensureSession()
  const rows = await allRows<{ page: number; reading: unknown }>((from, to) =>
    client.from('book_pages').select('page, reading').eq('document_id', documentId).order('page').range(from, to),
  )
  return new Map(rows.map((row) => [row.page, parsePageReading(row.reading)]))
}

export async function updateDocument(id: number, change: { status?: DocumentStatus; page_count?: number }) {
  const { error } = await requireClient().from('documents').update(change).eq('id', id)
  if (error) throw error
}
