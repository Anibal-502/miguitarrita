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

async function readPage(client: Anthropic, data: string, page: number) {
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
    { signal: AbortSignal.timeout(TIMEOUT_MS), maxRetries: 1 },
  )
  const message = await stream.finalMessage()
  if (message.stop_reason !== 'end_turn') return { stopped: message.stop_reason as string }
  const answer = message.content.findLast((block) => block.type === 'text')
  return { reading: JSON.parse(answer?.text ?? '') as { lessons: unknown[] } }
}

Deno.serve(async (request) => {
  if (request.method === 'OPTIONS') return new Response(null, { headers: CORS })
  if (request.method !== 'POST') return fail(405, 'method', 'Usa POST.')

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

  const body = await request.json().catch(() => null)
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

  try {
    const result = await readPage(new Anthropic({ apiKey }), data, page)
    if (!result.reading) {
      console.error('stop_reason', result.stopped)
      if (result.stopped === 'refusal') return fail(422, 'refused', 'El modelo no quiso leer esta página.')
      return fail(502, 'incomplete', 'La lectura de esta página quedó incompleta.')
    }
    const { error } = await mine
      .from('book_pages')
      .upsert({ document_id: documentId, page, reading: result.reading }, { onConflict: 'document_id,page' })
    if (error) throw error
    return reply(200, result.reading)
  } catch (error) {
    // Al registro va el tipo de fallo, nunca el contenido de la página.
    console.error('analyze-page', error instanceof Error ? `${error.name}: ${error.message}` : error)
    if (error instanceof Anthropic.AuthenticationError || error instanceof Anthropic.PermissionDeniedError) {
      return fail(503, 'not_configured', 'La clave de lectura de este proyecto no es válida.')
    }
    if (error instanceof Anthropic.RateLimitError) return fail(503, 'busy', 'El lector está ocupado.')
    if (error instanceof Anthropic.APIConnectionTimeoutError || error instanceof Anthropic.APIUserAbortError) {
      return fail(504, 'timeout', 'Esta página tardó demasiado en leerse.')
    }
    return fail(502, 'server', 'No se pudo leer esta página.')
  }
})
