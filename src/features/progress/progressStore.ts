import { supabase } from '../../lib/supabase'

export type ProgressBackend = 'supabase' | 'local'

const LOCAL_KEY = 'migui.completed'

function readLocal(): string[] {
  try {
    const raw = localStorage.getItem(LOCAL_KEY)
    return raw ? (JSON.parse(raw) as string[]) : []
  } catch {
    return []
  }
}

function writeLocal(ids: string[]): void {
  try {
    localStorage.setItem(LOCAL_KEY, JSON.stringify([...new Set(ids)]))
  } catch {
    // Sin almacenamiento disponible: el progreso vive solo en esta sesión.
  }
}

let pendingSession: Promise<void> | null = null

/**
 * Cada visitante recibe una sesión anónima de Supabase Auth; RLS le deja ver solo
 * sus datos. Las llamadas simultáneas comparten la misma promesa para no crear
 * varias cuentas anónimas al cargar la página.
 */
export function ensureSession(): Promise<void> {
  const client = supabase
  if (!client) return Promise.reject(new Error('Supabase no está configurado'))
  pendingSession ??= (async () => {
    const { data } = await client.auth.getSession()
    if (data.session) return
    const { error } = await client.auth.signInAnonymously()
    if (error?.code === 'anonymous_provider_disabled')
      throw new Error('MiGui todavía no puede guardar nada: falta activar las sesiones anónimas en Supabase.')
    if (error) throw error
  })().catch((error: unknown) => {
    pendingSession = null
    throw error
  })
  return pendingSession
}

/** Prácticas completadas por esta persona. */
export async function loadCompleted(): Promise<{ ids: string[]; backend: ProgressBackend }> {
  if (!supabase) return { ids: readLocal(), backend: 'local' }
  await ensureSession()
  const { data, error } = await supabase.from('practice_progress').select('practice_id')
  if (error) throw error
  const ids = [...new Set(data.map((row: { practice_id: string }) => row.practice_id))]
  return { ids, backend: 'supabase' }
}

/** Registra que la práctica se tocó completa, y a qué velocidad. */
export async function saveCompletion(practiceId: string, speed: number): Promise<ProgressBackend> {
  writeLocal([...readLocal(), practiceId])
  if (!supabase) return 'local'
  await ensureSession()
  const { error } = await supabase.from('practice_progress').insert({ practice_id: practiceId, speed })
  if (error) throw error
  return 'supabase'
}
