import type { NoteEvent, Practice } from '../../core/types'
import { supabase } from '../../lib/supabase'
import { ensureSession } from '../progress/progressStore'

interface UserPracticeRow {
  id: number
  title: string
  events: NoteEvent[]
}

function toPractice(row: UserPracticeRow): Practice {
  return {
    id: `user-${row.id}`,
    book: 'Mi material',
    unit: 'Prácticas creadas desde tus documentos',
    title: row.title,
    goal: 'Práctica leída de tu documento y revisada por ti.',
    tempo: 72,
    source: 'Leída por IA de tu documento privado y revisada por ti antes de guardarla.',
    events: row.events,
  }
}

/** Prácticas que la persona creó desde su propio material (tabla user_practices, con RLS). */
export async function loadUserPractices(): Promise<Practice[]> {
  if (!supabase) return []
  await ensureSession()
  const { data, error } = await supabase
    .from('user_practices')
    .select('id, title, events')
    .order('created_at', { ascending: true })
  if (error) throw error
  return (data as UserPracticeRow[]).filter((row) => row.events.length > 0).map(toPractice)
}

export async function saveUserPractice(title: string, events: NoteEvent[], documentId: number): Promise<Practice> {
  if (!supabase) throw new Error('Supabase no está configurado')
  await ensureSession()
  const { data, error } = await supabase
    .from('user_practices')
    .insert({ title, events, document_id: documentId })
    .select('id, title, events')
    .single()
  if (error) throw error
  return toPractice(data as UserPracticeRow)
}
