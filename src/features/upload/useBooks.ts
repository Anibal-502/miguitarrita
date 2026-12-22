import { useCallback, useEffect, useRef, useState } from 'react'
import { assembleBook, type BookLesson } from '../../core/reading'
import { supabase } from '../../lib/supabase'
import { loadReadings, readPage, updateDocument } from '../analysis/analysisApi'
import { readPages } from '../analysis/bookReader'
import { createLessonSaver, type LessonChange } from '../practice/userPractices'
import { openBook } from './bookFiles'
import { listDocuments, type StudyDocument } from './documentsStore'
import { type PageProgress, readingPercent } from './readingPercent'

export interface BookProgress {
  documentId: number
  /** Páginas pedidas en esta lectura y cuántas están listas. */
  total: number
  done: number
  phase: 'opening' | 'reading' | 'pausing' | 'done'
  /** Última página que empezó a leerse, y las que siguen en camino. */
  page: number | null
  active: number[]
  /** De 0 a 100; solo es 100 al terminar. */
  percent: number
  /** Qué página y compás se leen ahora. */
  detail: string
  message: string
  /** Lo que se anuncia: menos que `message`, para no hablar en cada página de un libro largo. */
  notice: string
}

/** Se anuncia cada cuarto del camino, no cada compás. */
const ANNOUNCE_EVERY = 25
/** Una pieza corta se convierte al subirla; un libro largo espera a que la persona elija las páginas. */
export const AUTO_PAGES = 10

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`

/** Qué resultó ser el archivo, dicho para la persona. */
export function describeBook(lessons: BookLesson[]): string {
  if (lessons.length === 0) return 'No encontré música para tocar.'
  const songs = lessons.filter((lesson) => lesson.song).length
  if (songs === 1 && lessons.length === 1) return `Es una canción: “${lessons[0].title}” está lista para tocar de corrido, nota por nota.`
  if (songs === lessons.length) return `Es un cancionero: ${songs} canciones en tu ruta.`
  return `Es un libro de lecciones: ${plural(lessons.length, 'lección', 'lecciones')} en tu ruta.`
}

/** "3, 5 a 8 y 12" */
export function pageRanges(pages: number[]): string {
  const ranges: [number, number][] = []
  for (const page of pages) {
    const last = ranges.at(-1)
    if (last && last[1] === page - 1) last[1] = page
    else ranges.push([page, page])
  }
  return new Intl.ListFormat('es').format(ranges.map(([from, to]) => (from === to ? `${from}` : `${from} a ${to}`)))
}

/** Evita que la pantalla se apague durante una lectura larga, donde el navegador lo permita. */
function keepAwake(): () => void {
  let lock: WakeLockSentinel | undefined
  let released = false
  const request = async () => {
    if (released || document.hidden) return
    lock = await navigator.wakeLock?.request('screen').catch(() => undefined)
    if (released) void lock?.release()
  }
  // El navegador lo suelta al ocultar la pestaña.
  document.addEventListener('visibilitychange', request)
  void request()
  return () => {
    released = true
    document.removeEventListener('visibilitychange', request)
    void lock?.release()
  }
}

/**
 * Los libros de la persona y su lectura, página por página. Cada página queda guardada al leerse, así
 * que se puede pausar, cerrar y seguir otro día; las lecciones aparecen en la ruta conforme se completan.
 */
export function useBooks(onLessons: (change: LessonChange) => void, uploadedId?: number) {
  const [documents, setDocuments] = useState<StudyDocument[]>([])
  const [loadError, setLoadError] = useState(false)
  const [progress, setProgress] = useState<BookProgress | null>(null)
  const pauseRef = useRef<AbortController | null>(null)
  const leaveRef = useRef<AbortController | null>(null)

  const reading = progress !== null && progress.phase !== 'done'
  useEffect(() => {
    if (!reading) return
    const warn = (event: BeforeUnloadEvent) => event.preventDefault()
    window.addEventListener('beforeunload', warn)
    const release = keepAwake()
    return () => {
      window.removeEventListener('beforeunload', warn)
      release()
    }
  }, [reading])

  const pause = useCallback(() => {
    pauseRef.current?.abort()
    const message = 'Terminando las páginas en curso…'
    setProgress((p) => p && { ...p, phase: 'pausing', message, notice: message })
  }, [])

  const read = useCallback(
    async (doc: StudyDocument, from: number, to: number) => {
      const paused = new AbortController()
      const leave = new AbortController()
      pauseRef.current = paused
      leaveRef.current = leave
      const show = (change: Partial<BookProgress>) => {
        if (!leave.signal.aborted) setProgress((p) => p && { ...p, ...change })
      }
      const say = (message: string) => ({ message, notice: message })
      const change = (fields: Partial<StudyDocument>) =>
        setDocuments((previous) => previous.map((d) => (d.id === doc.id ? { ...d, ...fields } : d)))
      const active = new Map<number, PageProgress>()
      let total = 0
      let done = 0
      let announced = 0
      const tick = () => {
        const percent = readingPercent(total, done, active.values(), Date.now())
        const [current] = active
        const detail = !current
          ? ''
          : current[1].measures > 0
            ? `Página ${current[0]}: compás ${Math.min(current[1].done + 1, current[1].measures)} de ${current[1].measures}`
            : `Mirando la página ${current[0]}…`
        // Una página que falla y se repite no hace retroceder la barra.
        setProgress((p) => (p && !leave.signal.aborted ? { ...p, percent: Math.max(p.percent, percent), detail } : p))
        const quarter = Math.floor(percent / ANNOUNCE_EVERY) * ANNOUNCE_EVERY
        if (quarter > announced && !paused.signal.aborted) {
          announced = quarter
          show({ notice: `Lectura al ${quarter} %.` })
        }
      }
      const timer = setInterval(tick, 500)
      setProgress({ documentId: doc.id, total: 0, done: 0, phase: 'opening', page: null, active: [], percent: 0, detail: '', ...say(`Abriendo “${doc.file_name}”…`) })

      const book = openBook(doc)
      try {
        const [source, readings, saveLessons] = await Promise.all([book.source, loadReadings(doc.id), createLessonSaver(doc.id)])
        if (doc.page_count !== source.pageCount) {
          await updateDocument(doc.id, { page_count: source.pageCount })
          change({ page_count: source.pageCount })
        }
        const pages: number[] = []
        for (let page = from; page <= Math.min(to, source.pageCount); page++) if (!readings.has(page)) pages.push(page)
        const assemble = () => assembleBook([...readings].map(([page, reading]) => ({ page, reading })))

        // Se guarda de una en una; si llegan varias páginas mientras tanto, basta con otra pasada.
        let saving: Promise<void> | null = null
        let pending = false
        let saveError: unknown
        const save = async () => {
          do {
            pending = false
            onLessons(await saveLessons(assemble()))
            saveError = undefined
          } while (pending)
        }
        const requestSave = () => {
          pending = true
          saving ??= save()
            .catch((error: unknown) => {
              saveError = error
            })
            .finally(() => {
              saving = null
            })
        }

        if (pages.length > 0) await updateDocument(doc.id, { status: 'analyzing' })
        total = pages.length
        show({
          total,
          phase: 'reading',
          ...say(pages.length > 0 ? `Leyendo ${plural(pages.length, 'página', 'páginas')}…` : 'Preparando lecciones…'),
        })
        const result = await readPages({
          pages,
          paused: paused.signal,
          signal: leave.signal,
          readPage: async (page, signal) =>
            readPage(doc.id, page, await source.image(page), signal, (written, measures) => {
              const current = active.get(page)
              if (current) active.set(page, { ...current, done: written, measures })
            }),
          onStart: (page) => {
            active.set(page, { startedAt: Date.now(), done: 0, measures: 0 })
            show({ page, active: [...active.keys()] })
          },
          onFail: (page) => {
            active.delete(page)
            show({ active: [...active.keys()] })
          },
          onPage: (page, found) => {
            readings.set(page, found)
            active.delete(page)
            done++
            change({ readPages: [...readings.keys()].sort((a, b) => a - b) })
            const what = found.lessons.length === 0 ? 'sin música' : plural(found.lessons.length, 'lección', 'lecciones')
            const message = `Página ${page} leída: ${what}. ${done} de ${pages.length}.`
            show({ done, active: [...active.keys()], message })
            tick()
            requestSave()
          },
        })
        if (leave.signal.aborted) return

        requestSave()
        while (saving) await saving
        if (saveError) throw saveError

        const status = readings.size === 0 ? 'failed' : readings.size < source.pageCount ? 'analyzing' : 'review'
        await updateDocument(doc.id, { status })
        change({ status })
        const failed = result.failed.map(({ page }) => page)
        const parts = [
          result.stopped,
          readings.size > 0 && describeBook(assemble()),
          readings.size < source.pageCount && `${readings.size} de ${plural(source.pageCount, 'página leída', 'páginas leídas')}.`,
          failed.length > 0 &&
            `No se ${failed.length === 1 ? 'pudo leer la página' : 'pudieron leer las páginas'} ${pageRanges(failed)}. ${result.failed[0].message} Puedes intentarlo de nuevo.`,
        ]
        show({ phase: 'done', active: [], percent: 100, detail: '', ...say(parts.filter(Boolean).join(' ')) })
      } catch (error) {
        const why = error instanceof Error ? `No se pudo leer el libro: ${error.message}` : 'No se pudo leer el libro.'
        show({ phase: 'done', active: [], ...say(why) })
      } finally {
        clearInterval(timer)
        book.release()
        if (leaveRef.current === leave) leaveRef.current = null
      }
    },
    [onLessons],
  )

  const convert = useCallback((doc: StudyDocument) => read(doc, 1, doc.page_count ?? 1), [read])
  const convertIfShort = useCallback(
    (doc: StudyDocument) => {
      const busy = leaveRef.current && !leaveRef.current.signal.aborted
      const pages = doc.page_count ?? 1
      if (!busy && doc.readPages.length < pages && pages <= AUTO_PAGES) void convert(doc)
    },
    [convert],
  )

  const addDocument = useCallback(
    (doc: StudyDocument) => {
      setDocuments((previous) => [doc, ...previous.filter((d) => d.id !== doc.id)])
      convertIfShort(doc)
    },
    [convertIfShort],
  )

  useEffect(() => {
    let current = true
    if (supabase) {
      listDocuments()
        .then((loaded) => {
          if (!current) return
          setDocuments(loaded)
          // Recién subido desde la portada.
          const uploaded = loaded.find((doc) => doc.id === uploadedId)
          if (uploaded) convertIfShort(uploaded)
        })
        .catch(() => current && setLoadError(true))
    }
    return () => {
      current = false
      leaveRef.current?.abort()
    }
  }, [convertIfShort, uploadedId])

  return { documents, convert, loadError, addDocument, progress, reading, read, pause }
}

export type Books = ReturnType<typeof useBooks>
