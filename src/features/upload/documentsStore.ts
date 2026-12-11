import { supabase } from '../../lib/supabase'
import { ensureSession } from '../progress/progressStore'

export type DocumentStatus = 'uploaded' | 'analyzing' | 'review' | 'ready' | 'failed'

export interface StudyDocument {
  id: number
  file_name: string
  storage_path: string
  status: DocumentStatus
  created_at: string
}

export const STATUS_LABELS: Record<DocumentStatus, string> = {
  uploaded: 'Guardado en privado · pendiente de análisis',
  analyzing: 'Analizando páginas…',
  review: 'Listo para revisar las notas detectadas',
  ready: 'Convertido en prácticas',
  failed: 'No se pudo analizar',
}

export const MAX_FILE_MB = 50

/** Nombre seguro para Storage: sin acentos, espacios ni símbolos raros. */
export function safeFileName(name: string): string {
  const cleaned = name
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-zA-Z0-9._-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
  return cleaned || 'documento'
}

function requireClient() {
  if (!supabase) throw new Error('Supabase no está configurado')
  return supabase
}

export async function listDocuments(): Promise<StudyDocument[]> {
  const client = requireClient()
  await ensureSession()
  const { data, error } = await client
    .from('documents')
    .select('id, file_name, storage_path, status, created_at')
    .order('created_at', { ascending: false })
  if (error) throw error
  return data as StudyDocument[]
}

/** Sube el archivo a la carpeta privada de la persona y lo registra para analizarlo. */
export async function uploadDocument(file: File): Promise<StudyDocument> {
  const client = requireClient()
  await ensureSession()
  const { data: userData, error: userError } = await client.auth.getUser()
  if (userError || !userData.user) throw userError ?? new Error('Sin sesión')

  const path = `${userData.user.id}/${Date.now()}-${safeFileName(file.name)}`
  const { error: uploadError } = await client.storage
    .from('documentos')
    .upload(path, file, { contentType: file.type || 'application/octet-stream' })
  if (uploadError) throw uploadError

  const { data, error } = await client
    .from('documents')
    .insert({ file_name: file.name, storage_path: path, rights_confirmed: true })
    .select('id, file_name, storage_path, status, created_at')
    .single()
  if (error) throw error
  return data as StudyDocument
}
