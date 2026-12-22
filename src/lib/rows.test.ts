import { describe, expect, it } from 'vitest'
import { allRows } from './rows'

const table = (n: number) => {
  const rows = Array.from({ length: n }, (_, i) => i)
  return async (from: number, to: number) => ({ data: rows.slice(from, to + 1), error: null })
}

describe('allRows', () => {
  it('trae todo aunque pase de una tanda', async () => {
    expect(await allRows(table(1234))).toHaveLength(1234)
    expect(await allRows(table(400))).toHaveLength(400)
    expect(await allRows(table(0))).toEqual([])
  })

  it('no se calla un error a mitad de camino', async () => {
    const query = async (from: number) => (from === 0 ? { data: [1, 2], error: null } : { data: null, error: new Error('corte') })
    await expect(allRows(query, 2)).rejects.toThrow('corte')
  })
})
