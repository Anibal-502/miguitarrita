import { describe, expect, it, vi } from 'vitest'
import { PageError, readPages, type ReadPagesOptions } from './bookReader'

const reading = { song: false, lessons: [] }
const run = (change: Partial<ReadPagesOptions>) =>
  readPages({
    pages: [1, 2, 3, 4],
    readPage: async () => reading,
    onPage: () => {},
    paused: new AbortController().signal,
    signal: new AbortController().signal,
    retryDelay: 0,
    ...change,
  })

describe('readPages', () => {
  it('una página que falla no detiene a las demás', async () => {
    const onPage = vi.fn()
    const result = await run({
      onPage,
      readPage: async (page) => {
        if (page === 2) throw new PageError('timeout', 'Tardó demasiado')
        return reading
      },
    })
    expect(onPage).toHaveBeenCalledTimes(3)
    expect(result).toEqual({ failed: [{ page: 2, message: 'Tardó demasiado' }] })
  })

  it('reintenta solo los fallos pasajeros', async () => {
    const calls: Record<string, number> = {}
    const result = await run({
      readPage: async (page) => {
        calls[page] = (calls[page] ?? 0) + 1
        if (page === 1 && calls[page] === 1) throw new PageError('busy', 'Ocupado')
        if (page === 2) throw new PageError('server', 'Falló')
        return reading
      },
    })
    expect(calls).toEqual({ 1: 2, 2: 1, 3: 1, 4: 1 })
    expect(result.failed.map((f) => f.page)).toEqual([2])
  })

  it('se detiene al llegar al tope diario', async () => {
    const readPage = vi.fn(async () => {
      throw new PageError('daily_limit', 'Mañana')
    })
    expect(await run({ readPage, concurrency: 1 })).toEqual({ failed: [], stopped: 'Mañana' })
    expect(readPage).toHaveBeenCalledTimes(1)
  })

  it('al pausar guarda la página en curso y no empieza otra', async () => {
    const paused = new AbortController()
    const onPage = vi.fn()
    await run({
      concurrency: 1,
      paused: paused.signal,
      onPage,
      readPage: async () => {
        paused.abort()
        return reading
      },
    })
    expect(onPage).toHaveBeenCalledTimes(1)
  })

  it('para si fallan muchas páginas seguidas, sin gastar el libro entero', async () => {
    const readPage = vi.fn(async () => {
      throw new PageError('server', 'Falló')
    })
    const result = await run({ readPage, concurrency: 1, pages: Array.from({ length: 200 }, (_, i) => i + 1) })
    expect(readPage).toHaveBeenCalledTimes(5)
    expect(result.stopped).toBeDefined()
  })

  it('lee un libro largo completo aunque alguna página falle de vez en cuando', async () => {
    const onPage = vi.fn()
    const result = await run({
      onPage,
      pages: Array.from({ length: 300 }, (_, i) => i + 1),
      readPage: async (page) => {
        if (page % 10 === 0) throw new PageError('refused', 'No')
        return reading
      },
    })
    expect(onPage).toHaveBeenCalledTimes(270)
    expect(result.failed).toHaveLength(30)
    expect(result.stopped).toBeUndefined()
  })
})
