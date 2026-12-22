/** Una página en camino: cuándo empezó y, desde que el lector escribe, por qué compás va. */
export interface PageProgress {
  startedAt: number
  done: number
  measures: number
}

/** Mirar la página antes de escribir: no se puede medir, así que la barra avanza cada vez más despacio hasta aquí. */
const LOOKING = 0.3
const LOOKING_MS = 20_000
/** Lo último es guardar. */
const WRITTEN = 0.97

/** Parte leída de una página, de 0 a 1. Mientras el lector solo mira, es una estimación. */
export function pageFraction({ startedAt, done, measures }: PageProgress, now: number): number {
  const looked = LOOKING * (1 - Math.exp(-Math.max(0, now - startedAt) / LOOKING_MS))
  if (measures === 0) return looked
  return Math.max(looked, LOOKING + (WRITTEN - LOOKING) * Math.min(1, done / measures))
}

/** Avance de toda la lectura. El 100 solo llega cuando termina de verdad. */
export function readingPercent(total: number, finished: number, active: Iterable<PageProgress>, now: number): number {
  if (total === 0) return 0
  let pages = finished
  for (const page of active) pages += pageFraction(page, now)
  return Math.min(99, Math.floor((pages / total) * 100))
}
