import { supabase } from '../../lib/supabase'
import { openPages } from '../analysis/pageImages'
import { ensureSession } from '../progress/progressStore'

export type DocumentStatus = 'uploaded' | 'analyzing' | 'review' | 'ready' | 'failed'

export interface StudyDocument {
  id: number
  file_name: string
  storage_path: string
  status: DocumentStatus
  created_at: string
  page_count: number | null
  /** Páginas ya leídas, en orden. */
  readPages: number[]
}

export const STATUS_LABELS: Record<DocumentStatus, string> = {
  uploaded: 'Guardado en privado · todavía sin leer',
  analyzing: 'Lectura a medias',
  review: 'Leído · con lecciones por revisar',
  ready: 'Leído y revisado',
  failed: 'No se pudo leer',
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

const COLUMNS = 'id, file_name, storage_path, status, created_at, page_count, book_pages(page)'

type DocumentRow = Omit<StudyDocument, 'readPages'> & { book_pages: { page: number }[] }

const toDocument = ({ book_pages, ...row }: DocumentRow): StudyDocument => ({
  ...row,
  readPages: book_pages.map(({ page }) => page).sort((a, b) => a - b),
})

/** Nombre del libro: el del archivo, sin extensión ni guiones bajos. */
export const bookName = (fileName: string) => fileName.replace(/\.[a-z0-9]{2,5}$/i, '').replace(/_+/g, ' ').trim() || fileName

function requireClient() {
  if (!supabase) throw new Error('Supabase no está configurado')
  return supabase
}

type Client = ReturnType<typeof requireClient>

/** Los archivos guardados de la persona: ruta → tamaño. */
async function storedSizes(client: Client, folder: string): Promise<Map<string, number>> {
  const { data, error } = await client.storage.from('documentos').list(folder, { limit: 1000 })
  if (error) throw error
  return new Map(data.map((file) => [`${folder}/${file.name}`, Number(file.metadata?.size)]))
}

/** De varias copias del mismo archivo queda una: la más leída o, si empatan, la primera de la lista. */
export function withoutCopies(documents: StudyDocument[], sizes: ReadonlyMap<string, number>): StudyDocument[] {
  const best = new Map<string, StudyDocument>()
  for (const doc of documents) {
    const size = sizes.get(doc.storage_path)
    // Sin tamaño no se puede saber si es el mismo archivo.
    const key = size ? `${size}/${doc.file_name}` : `id/${doc.id}`
    const kept = best.get(key)
    if (!kept || doc.readPages.length > kept.readPages.length) best.set(key, doc)
  }
  return documents.filter((doc) => [...best.values()].includes(doc))
}

export async function listDocuments(): Promise<StudyDocument[]> {
  const client = requireClient()
  await ensureSession()
  const { data, error } = await client
    .from('documents')
    .select(COLUMNS)
    .order('created_at', { ascending: false })
  if (error) throw error
  const documents = (data as unknown as DocumentRow[]).map(toDocument)
  if (new Set(documents.map((doc) => doc.file_name)).size === documents.length) return documents
  const sizes = await storedSizes(client, documents[0].storage_path.split('/')[0]).catch(() => new Map<string, number>())
  return withoutCopies(documents, sizes)
}

/**
 * Sube el archivo a la carpeta privada de la persona y lo registra para leerlo. Si ya lo había
 * subido, devuelve ese mismo en vez de guardar otra copia.
 */
export async function uploadDocument(file: File): Promise<StudyDocument> {
  const client = requireClient()
  await ensureSession()
  const { data: userData, error: userError } = await client.auth.getUser()
  if (userError || !userData.user) throw userError ?? new Error('Sin sesión')

  // Si no se puede abrir, mejor saberlo antes de subirlo.
  const pages = await openPages(file, file.name).catch(() => {
    throw new Error('No se pudo abrir el archivo. Revisa que no esté dañado ni protegido con contraseña.')
  })
  pages.close()

  const folder = userData.user.id
  const name = safeFileName(file.name)
  const sizes = await storedSizes(client, folder)
  const copies = [...sizes].filter(([path, size]) => size === file.size && path.replace(/^[^/]*\/\d+-/, '') === name).map(([path]) => path)
  if (copies.length > 0) {
    const { data, error } = await client
      .from('documents')
      .select(COLUMNS)
      .in('storage_path', copies)
      .eq('file_name', file.name)
      .order('created_at', { ascending: false })
    if (error) throw error
    const [known] = withoutCopies((data as unknown as DocumentRow[]).map(toDocument), sizes)
    if (known) return known
  }

  // Un intento anterior pudo dejar el archivo guardado sin registrar: se aprovecha.
  const path = copies[0] ?? `${folder}/${Date.now()}-${name}`
  if (copies.length === 0) {
    const { error: uploadError } = await client.storage
      .from('documentos')
      .upload(path, file, { contentType: file.type || 'application/octet-stream' })
    if (uploadError) throw uploadError
  }

  const { data, error } = await client
    .from('documents')
    .insert({ file_name: file.name, storage_path: path, rights_confirmed: true, page_count: pages.pageCount })
    .select(COLUMNS)
    .single()
  if (error) throw new Error(error.message)
  return toDocument(data as unknown as DocumentRow)
}
