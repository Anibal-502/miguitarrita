import { type BookLesson, isPlayable } from '../../core/reading'
import type { Meter, NoteEvent, Practice } from '../../core/types'
import { allRows } from '../../lib/rows'
import { supabase } from '../../lib/supabase'
import { ensureSession } from '../progress/progressStore'
import { bookName } from '../upload/documentsStore'

interface LessonRow {
  id: number
  document_id: number
  title: string
  unit: string
  goal: string
  page: number
  page_order: number
  tempo: number
  meter_beats: number
  meter_unit: number
  key_fifths: number
  events: unknown[]
  warnings: string[]
  reviewed: boolean
  documents: { file_name: string } | null
}

const COLUMNS =
  'id, document_id, title, unit, goal, page, page_order, tempo, meter_beats, meter_unit, key_fifths, events, warnings, reviewed, documents(file_name)'

function toPractice(row: LessonRow): Practice {
  return {
    id: `user-${row.id}`,
    book: row.documents ? bookName(row.documents.file_name) : 'Mi material',
    unit: row.unit || 'Lecciones',
    title: row.title,
    goal: row.goal,
    tempo: row.tempo,
    source: `Página ${row.page} de tu documento privado, leída con IA${row.reviewed ? ' y revisada por ti' : ''}. Donde el libro no indica cuerda, traste o dedo, los sugiere MiGui.`,
    events: row.events.filter(isPlayable),
    meter: { beats: row.meter_beats, unit: row.meter_unit },
    fifths: row.key_fifths,
    material: { documentId: row.document_id, page: row.page, order: row.page_order, reviewed: row.reviewed, warnings: row.warnings },
  }
}

function requireClient() {
  if (!supabase) throw new Error('Supabase no está configurado')
  return supabase
}

/** Lecciones que salieron del material de la persona, en el orden de cada libro. */
export async function loadUserPractices(): Promise<Practice[]> {
  if (!supabase) return []
  await ensureSession()
  const client = supabase
  const rows = await allRows<LessonRow>((from, to) =>
    client.from('user_practices').select(COLUMNS).order('document_id').order('page').order('page_order').range(from, to),
  )
  return rows.map(toPractice).filter((practice) => practice.events.length > 0)
}

/** Lo que cambió al guardar, para no volver a descargar todas las lecciones. */
export interface LessonChange {
  saved: Practice[]
  removed: string[]
}

/** Aplica un cambio y mantiene el orden. Lo que quedó igual conserva su objeto: así no se reinicia si está sonando. */
export function mergeLessons(previous: Practice[], { saved, removed }: LessonChange): Practice[] {
  const lessons = new Map(previous.map((practice) => [practice.id, practice]))
  for (const id of removed) lessons.delete(id)
  for (const practice of saved) {
    const old = lessons.get(practice.id)
    if (!old || JSON.stringify(old) !== JSON.stringify(practice)) lessons.set(practice.id, practice)
  }
  const order = ({ material: m }: Practice) => (m ? [m.documentId, m.page, m.order] : [0, 0, 0])
  return [...lessons.values()].sort((a, b) => {
    const [x, y] = [order(a), order(b)]
    return x[0] - y[0] || x[1] - y[1] || x[2] - y[2]
  })
}

const place = (lesson: { page: number; page_order: number }) => `${lesson.page}-${lesson.page_order}`

const toRow = (documentId: number, lesson: BookLesson) => ({
  document_id: documentId,
  title: lesson.title,
  unit: lesson.unit,
  goal: lesson.goal,
  page: lesson.page,
  page_order: lesson.order,
  tempo: lesson.tempo,
  meter_beats: lesson.meter.beats,
  meter_unit: lesson.meter.unit,
  key_fifths: lesson.fifths,
  events: lesson.events,
  warnings: lesson.warnings,
})

const SAVE_BATCH = 50

/**
 * Guarda las lecciones de un libro conforme se lee: cada vez escribe solo lo que cambió. Las que la
 * persona ya revisó no se tocan, y las que dejaron de existir (porque resultaron ser continuación de
 * otra) se quitan.
 */
export async function createLessonSaver(documentId: number): Promise<(lessons: BookLesson[]) => Promise<LessonChange>> {
  const client = requireClient()
  const existing = await allRows<{ id: number; page: number; page_order: number }>((from, to) =>
    client.from('user_practices').select('id, page, page_order').eq('document_id', documentId).order('id').range(from, to),
  )
  const ids = new Map(existing.map((row) => [place(row), row.id]))
  const written = new Map<string, string>()

  return async (lessons) => {
    const rows = lessons.map((lesson) => toRow(documentId, lesson))
    const changed = rows.filter((row) => written.get(place(row)) !== JSON.stringify(row))
    const change: LessonChange = { saved: [], removed: [] }

    for (let i = 0; i < changed.length; i += SAVE_BATCH) {
      const batch = changed.slice(i, i + SAVE_BATCH)
      // Se pregunta cada vez: la persona puede revisar una lección mientras se lee el resto.
      const { data: reviewed, error } = await client
        .from('user_practices')
        .select('page, page_order')
        .eq('document_id', documentId)
        .eq('reviewed', true)
        .in('page', [...new Set(batch.map((row) => row.page))])
      if (error) throw error
      const kept = new Set(reviewed.map(place))
      const wanted = batch.filter((row) => !kept.has(place(row)))
      if (wanted.length > 0) {
        const { data, error: saveError } = await client
          .from('user_practices')
          .upsert(wanted, { onConflict: 'document_id,page,page_order' })
          .select(COLUMNS)
        if (saveError) throw saveError
        const saved = data as unknown as LessonRow[]
        for (const row of saved) ids.set(place(row), row.id)
        change.saved.push(...saved.map(toPractice).filter((practice) => practice.events.length > 0))
      }
      for (const row of batch) written.set(place(row), JSON.stringify(row))
    }

    const places = new Set(rows.map(place))
    const gone = [...ids].filter(([where]) => !places.has(where))
    for (let i = 0; i < gone.length; i += SAVE_BATCH) {
      const batch = gone.slice(i, i + SAVE_BATCH)
      const { data, error } = await client
        .from('user_practices')
        .delete()
        .in('id', batch.map(([, id]) => id))
        .eq('reviewed', false)
        .select('id')
      if (error) throw error
      change.removed.push(...(data as { id: number }[]).map((row) => `user-${row.id}`))
      for (const [where] of batch) {
        ids.delete(where)
        written.delete(where)
      }
    }
    return change
  }
}

export interface LessonEdit {
  title: string
  tempo: number
  meter: Meter
  events: NoteEvent[]
}

/** Guarda lo que la persona corrigió; desde ahí, volver a leer el libro ya no cambia esta lección. */
export async function saveReviewedLesson(id: string, edit: LessonEdit): Promise<Practice> {
  const { data, error } = await requireClient()
    .from('user_practices')
    .update({
      title: edit.title,
      tempo: edit.tempo,
      meter_beats: edit.meter.beats,
      meter_unit: edit.meter.unit,
      events: edit.events,
      reviewed: true,
    })
    .eq('id', Number(id.replace('user-', '')))
    .select(COLUMNS)
    .single()
  if (error) throw error
  return toPractice(data as unknown as LessonRow)
}
