import { type AnalysisResult, parseAnalysis } from '../../core/detected'
import { supabase } from '../../lib/supabase'
import { ensureSession } from '../progress/progressStore'
import { pageAsImage } from './pageImages'

/** Descarga un documento propio desde el bucket privado. */
export async function downloadDocument(storagePath: string): Promise<Blob> {
  if (!supabase) throw new Error('Supabase no está configurado')
  await ensureSession()
  const { data, error } = await supabase.storage.from('documentos').download(storagePath)
  if (error) throw error
  return data
}

/** Convierte la página en imagen, la manda a la Edge Function `analyze-page` y valida la respuesta. */
export async function analyzePage(
  file: Blob,
  fileName: string,
  pageNumber: number,
): Promise<AnalysisResult & { pageCount: number }> {
  if (!supabase) throw new Error('Supabase no está configurado')
  await ensureSession()
  const { image, pageCount } = await pageAsImage(file, fileName, pageNumber)
  const { data, error } = await supabase.functions.invoke('analyze-page', { body: { image, page: pageNumber } })
  if (error) throw new Error(`El análisis no respondió: ${error.message}`)
  return { ...parseAnalysis(data), pageCount }
}

export async function setDocumentStatus(id: number, status: 'analyzing' | 'review' | 'ready' | 'failed') {
  if (!supabase) return
  await supabase.from('documents').update({ status }).eq('id', id)
}
