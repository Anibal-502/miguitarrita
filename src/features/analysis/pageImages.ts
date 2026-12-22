const MAX_WIDTH = 1600
const JPEG_QUALITY = 0.85

function canvasToJpeg(canvas: HTMLCanvasElement): string {
  return canvas.toDataURL('image/jpeg', JPEG_QUALITY)
}

/** Imagen (foto de una página) a JPEG reducido, para mandarla al análisis. */
async function imageToDataUrl(blob: Blob, width: number): Promise<string> {
  const bitmap = await createImageBitmap(blob)
  const scale = Math.min(1, width / bitmap.width)
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(bitmap.width * scale)
  canvas.height = Math.round(bitmap.height * scale)
  const context = canvas.getContext('2d')
  if (!context) throw new Error('El navegador no permite dibujar la imagen.')
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  bitmap.close()
  return canvasToJpeg(canvas)
}

/** Un documento abierto: se piden sus páginas una a una, sin volver a cargarlo. */
export interface PageSource {
  pageCount: number
  /** La página como JPEG en data URL, al ancho de lectura si no se pide otro. */
  image: (page: number, width?: number) => Promise<string>
  close: () => void
}

/** pdf.js se carga solo cuando hace falta. */
async function openPdf(blob: Blob): Promise<PageSource> {
  const pdfjs = await import('pdfjs-dist')
  const { default: workerUrl } = await import('pdfjs-dist/build/pdf.worker.min.mjs?url')
  pdfjs.GlobalWorkerOptions.workerSrc = workerUrl

  const task = pdfjs.getDocument({ data: new Uint8Array(await blob.arrayBuffer()) })
  const pdf = await task.promise
  return {
    pageCount: pdf.numPages,
    image: async (number, width = MAX_WIDTH) => {
      const page = await pdf.getPage(number)
      const base = page.getViewport({ scale: 1 })
      const viewport = page.getViewport({ scale: width / base.width })
      const canvas = document.createElement('canvas')
      canvas.width = Math.round(viewport.width)
      canvas.height = Math.round(viewport.height)
      // Con la intención normal, pdf.js espera al siguiente cuadro de pantalla y se queda parado si la pestaña está oculta.
      await page.render({ canvas, viewport, intent: 'print' }).promise
      page.cleanup()
      const image = canvasToJpeg(canvas)
      // Libera la memoria ya: en un libro largo, Safari se queda sin lienzos.
      canvas.width = canvas.height = 0
      return image
    },
    close: () => void task.destroy(),
  }
}

export function isPdf(blob: Blob, fileName: string): boolean {
  return blob.type === 'application/pdf' || fileName.toLowerCase().endsWith('.pdf')
}

export async function openPages(blob: Blob, fileName: string): Promise<PageSource> {
  if (isPdf(blob, fileName)) return openPdf(blob)
  return { pageCount: 1, image: (_page, width = MAX_WIDTH) => imageToDataUrl(blob, width), close: () => {} }
}
