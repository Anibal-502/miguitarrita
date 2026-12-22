// Lee una página de un libro de guitarra y guarda la lectura en `book_pages`.
//
// La clave del modelo vive solo aquí, como secreto ANTHROPIC_API_KEY. Cada lectura cuesta dinero a
// quien mantiene MiGui: por eso se comprueba de quién es el documento, no se repite una página ya
// leída y hay un tope diario por persona y otro para todo el proyecto.

import Anthropic from 'npm:@anthropic-ai/sdk@1.23.0'
import { createClient } from 'npm:@supabase/supabase-js@2.120.0'
import { SCHEMA, SYSTEM } from './prompt.ts'

const MODEL = 'claude-opus-5-6'
/** Supabase corta la función a los 150 s: se termina antes para poder explicar qué pasó. */
const TIMEOUT_MS = 135_000
/** La API admite imágenes de hasta 5 MB. */
const MAX_IMAGE_CHARS = 6_500_000

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

/** `code` lo interpreta la página para saber si vale la pena reintentar. */
function reply(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), { status, headers: { ...CORS, 'Content-Type': 'application/json' } })
}
const fail = (status: number, code: string, message: string) => reply(status, { code, message })

const limit = (name: string, fallback: number) => {
  const value = Number(Deno.env.get(name) || fallback)
  return Number.isInteger(value) && value >= 0 ? value : fallback
}

type Send = (event: Record<string, unknown>) => void

/** Compases escritos hasta ahora en el JSON a medias: en cada lista `measures`, un texto por compás. */
function countMeasures(json: string): number {
  let count = 0
  for (const [, list] of json.matchAll(/"measures"\s*:\s*\[([^\]]*)/g)) count += (list.match(/"[^"]*"/g) ?? []).length
  return count
}

async function readPage(client: Anthropic, data: string, page: number, signal: AbortSignal, send: Send) {
  const started = Date.now()
  let firstText = 0
  const stream = client.beta.messages.stream(
    {
      model: MODEL,
      max_tokens: 32_000,
      // Si el modelo declina una página, otro la intenta dentro de la misma petición.
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
      output_config: { effort: 'medium', format: { type: 'json_schema', schema: SCHEMA } },
      system: [{ type: 'text', text: SYSTEM, cache_control: { type: 'ephemeral' } }],
      messages: [
        {
          role: 'user',
          content: [
            { type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data } },
            { type: 'text', text: `Transcribe la página ${page} del documento.` },
          ],
        },
      ],
    },
    { signal, maxRetries: 1 },
  )
  let sent = -1
  stream.on('text', (_delta, snapshot) => {
    firstText ||= Date.now() - started
    const total = Number(/"measure_count"\s*:\s*(\d+)\s*,/.exec(snapshot)?.[1] ?? 0)
    const done = countMeasures(snapshot)
    if (total === 0 || done === sent) return
    sent = done
    send({ type: 'progress', done, total })
  })
  const message = await stream.finalMessage()
  // Solo medidas, para saber cuánto tarda y cuánto cuesta leer.
  console.log('page read', JSON.stringify({ ms: Date.now() - started, firstText, tokens: message.usage.output_tokens, measures: sent, stop: message.stop_reason }))
  if (message.stop_reason !== 'end_turn') return { stopped: message.stop_reason as string }
  const answer = message.content.findLast((block) => block.type === 'text')
  return { reading: JSON.parse(answer?.text ?? '') as { lessons: unknown[] } }
}

Deno.serve(async (request) => {
  const signal = AbortSignal.timeout(TIMEOUT_MS)
  if (request.method === 'OPTIONS') return new Response(null, { headers: CORS })
  if (request.method !== 'POST') return fail(405, 'method', 'Usa POST.')

  // Se recibe la imagen entera antes de contestar nada: si no, la respuesta podría no llegar.
  const body = await request.json().catch(() => null)

  const apiKey = Deno.env.get('ANTHROPIC_API_KEY')
  if (!apiKey) return fail(503, 'not_configured', 'La lectura de libros todavía no está activada en este proyecto.')

  const url = Deno.env.get('SUPABASE_URL')!
  const authorization = request.headers.get('Authorization') ?? ''
  // Con la sesión de la persona: RLS decide qué documentos y páginas son suyos.
  const mine = createClient(url, Deno.env.get('SUPABASE_ANON_KEY')!, {
    global: { headers: { Authorization: authorization } },
    auth: { persistSession: false },
  })
  const { data: auth } = await mine.auth.getUser(authorization.replace(/^Bearer /i, ''))
  if (!auth.user) return fail(401, 'session', 'Tu sesión no es válida. Recarga la página.')

  const { document_id: documentId, page, image } = body ?? {}
  const data = typeof image === 'string' ? /^data:image\/jpeg;base64,([A-Za-z0-9+/=]+)$/.exec(image)?.[1] : undefined
  if (!Number.isInteger(documentId) || !Number.isInteger(page) || page < 1 || page > 2000 || !data) {
    return fail(400, 'request', 'Faltan datos de la página.')
  }
  if (data.length > MAX_IMAGE_CHARS) return fail(413, 'request', 'La imagen de la página es demasiado grande.')

  const { data: document } = await mine.from('documents').select('id').eq('id', documentId).maybeSingle()
  if (!document) return fail(404, 'document', 'No encuentro ese documento en tu cuenta.')

  const { data: saved } = await mine
    .from('book_pages')
    .select('reading')
    .eq('document_id', documentId)
    .eq('page', page)
    .maybeSingle()
  if (saved) return reply(200, saved.reading)

  const service = createClient(url, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } })
  const { data: allowed, error: quotaError } = await service.rpc('claim_page_reading', {
    p_user: auth.user.id,
    p_user_limit: limit('PAGES_PER_PERSON_PER_DAY', 200),
    p_total_limit: limit('PAGES_PER_DAY', 300),
  })
  if (quotaError) {
    console.error('claim_page_reading', quotaError.message)
    return fail(500, 'server', 'No se pudo preparar la lectura.')
  }
  if (!allowed) return fail(429, 'daily_limit', 'Se alcanzó el máximo de páginas por hoy. Mañana puedes seguir donde quedaste.')

  /** Lee y guarda. Lo que devuelve es el último mensaje: la lectura o por qué no se pudo. */
  async function finish(send: Send): Promise<Record<string, unknown>> {
    const failed = (code: string, message: string) => ({ type: 'error', code, message })
    const timeout = failed('timeout', 'Esta página tiene mucha música y no terminó de leerse a tiempo.')
    try {
      const result = await Promise.race([
        readPage(new Anthropic({ apiKey }), data!, page, signal, send),
        new Promise<never>((_, reject) => signal.addEventListener('abort', () => reject(signal.reason))),
      ])
      if (!result.reading) {
        console.error('stop_reason', result.stopped)
        if (result.stopped === 'refusal') return failed('refused', 'El modelo no quiso leer esta página.')
        return failed('incomplete', 'La lectura de esta página quedó incompleta.')
      }
      const { error } = await mine
        .from('book_pages')
        .upsert({ document_id: documentId, page, reading: result.reading }, { onConflict: 'document_id,page' })
      if (error) throw error
      return { type: 'reading', reading: result.reading }
    } catch (error) {
      // Al registro va el tipo de fallo, nunca el contenido de la página.
      console.error('analyze-page', error instanceof Error ? `${error.name}: ${error.message}` : error)
      if (signal.aborted || error instanceof Anthropic.APIConnectionTimeoutError) return timeout
      if (error instanceof Anthropic.AuthenticationError || error instanceof Anthropic.PermissionDeniedError) {
        return failed('not_configured', 'La clave de lectura de este proyecto no es válida.')
      }
      if (error instanceof Anthropic.RateLimitError) return failed('busy', 'El lector está ocupado.')
      return failed('server', 'No se pudo leer esta página.')
    }
  }

  // Se responde enseguida y se va contando el avance: un mensaje JSON por evento.
  const encoder = new TextEncoder()
  let open = true
  const events = new ReadableStream<Uint8Array>({
    start(controller) {
      const send: Send = (event) => {
        if (open) controller.enqueue(encoder.encode(`data: ${JSON.stringify(event)}\n\n`))
      }
      send({ type: 'start' })
      const work = finish(send).then((last) => {
        send(last)
        if (open) controller.close()
        open = false
      })
      // Si la persona cierra la página, la lectura termina y queda guardada: ya está pagada.
      ;(globalThis as { EdgeRuntime?: { waitUntil(work: Promise<unknown>): void } }).EdgeRuntime?.waitUntil(work)
    },
    cancel() {
      open = false
    },
  })
  return new Response(events, { headers: { ...CORS, 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache' } })
})
