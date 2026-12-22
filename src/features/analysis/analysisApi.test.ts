import { describe, expect, it, vi } from 'vitest'
import { followReading } from './analysisApi'

/** Respuesta que llega en trozos cortados donde sea, como en la red. */
const response = (...chunks: string[]) =>
  new Response(
    new ReadableStream({
      start(controller) {
        for (const chunk of chunks) controller.enqueue(new TextEncoder().encode(chunk))
        controller.close()
      },
    }),
  )

describe('followReading', () => {
  it('cuenta los compases y devuelve la lectura', async () => {
    const onMeasures = vi.fn()
    const reading = await followReading(
      response('data: {"type":"start"}\n\ndata: {"type":"prog', 'ress","done":3,"total":8}\n', '\ndata: {"type":"reading","reading":{"material":"song","lessons":[]}}\n\n'),
      onMeasures,
    )
    expect(onMeasures.mock.calls).toEqual([[3, 8]])
    expect(reading).toEqual({ song: true, lessons: [] })
  })

  it('pasa el motivo del servidor', async () => {
    const promise = followReading(response('data: {"type":"error","code":"timeout","message":"Tarde"}\n\n'), vi.fn())
    await expect(promise).rejects.toMatchObject({ code: 'timeout', message: 'Tarde' })
  })

  it('si se corta a la mitad no lo da por leído ni como fallo que se reintenta', async () => {
    await expect(followReading(response('data: {"type":"start"}\n\n'), vi.fn())).rejects.toMatchObject({ code: 'cut' })
  })
})
