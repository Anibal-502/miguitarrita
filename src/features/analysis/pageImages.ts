const MAX_WIDTH = 1600
const JPEG_QUALITY = 0.85

function canvasToJpeg(canvas: HTMLCanvasElement): string {
  return canvas.toDataURL('image/jpeg', JPEG_QUALITY)
}

/** Imagen (foto de una página) a JPEG reducido, para mandarla al análisis. */
async function imageToDataUrl(blob: Blob): Promise<string> {
  const bitmap = await createImageBitmap(blob)
  const scale = Math.min(1, MAX_WIDTH / bitmap.width)
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(bitmap.width * scale)
  canvas.height = Math.round(bitmap.height * scale)
  const context = canvas.getContext('2d')
  if (!context) throw new Error('El navegador no permite dibujar la imagen.')
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  bitmap.close()
  return canvasToJpeg(canvas)
}

/** Página de un PDF a JPEG. pdf.js se carga solo cuando hace falta. */
async function pdfPageToDataUrl(blob: Blob, pageNumber: number): Promise<{ image: string; pageCount: number }> {
  const pdfjs = await import('pdfjs-dist')
  const { default: workerUrl } = await import('pdfjs-dist/build/pdf.worker.min.mjs?url')
  pdfjs.GlobalWorkerOptions.workerSrc = workerUrl

  const task = pdfjs.getDocument({ data: new Uint8Array(await blob.arrayBuffer()) })
  const document_ = await task.promise
  try {
    const pageCount = document_.numPages
    const page = await document_.getPage(Math.min(Math.max(pageNumber, 1), pageCount))
    const base = page.getViewport({ scale: 1 })
    const viewport = page.getViewport({ scale: Math.min(2, MAX_WIDTH / base.width) })
    const canvas = document.createElement('canvas')
    canvas.width = Math.round(viewport.width)
    canvas.height = Math.round(viewport.height)
    await page.render({ canvas, viewport }).promise
    return { image: canvasToJpeg(canvas), pageCount }
  } finally {
    void task.destroy()
  }
}

export function isPdf(blob: Blob, fileName: string): boolean {
  return blob.type === 'application/pdf' || fileName.toLowerCase().endsWith('.pdf')
}

/** Devuelve la página pedida como imagen JPEG en data URL, y cuántas páginas tiene el archivo. */
export async function pageAsImage(
  blob: Blob,
  fileName: string,
  pageNumber: number,
): Promise<{ image: string; pageCount: number }> {
  if (isPdf(blob, fileName)) return pdfPageToDataUrl(blob, pageNumber)
  return { image: await imageToDataUrl(blob), pageCount: 1 }
}
