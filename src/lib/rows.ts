type Page = PromiseLike<{ data: unknown; error: unknown }>

/**
 * Todas las filas de una consulta, por tandas: Supabase devuelve como mucho 1000 y no avisa cuando
 * corta. La consulta debe tener un orden sin empates.
 */
export async function allRows<T>(query: (from: number, to: number) => Page, size = 200): Promise<T[]> {
  const rows: T[] = []
  for (;;) {
    const { data, error } = await query(rows.length, rows.length + size - 1)
    if (error) throw error
    const batch = data as T[]
    rows.push(...batch)
    if (batch.length < size) return rows
  }
}
