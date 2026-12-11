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

/** Cada visitante recibe una sesión anónima de Supabase Auth; RLS le deja ver solo su progreso. */
export async function ensureSession(): Promise<void> {
  if (!supabase) throw new Error('Supabase no está configurado')
  const { data } = await supabase.auth.getSession()
  if (data.session) return
  const { error } = await supabase.auth.signInAnonymously()
  if (error) throw error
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
