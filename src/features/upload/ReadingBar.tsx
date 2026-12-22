import type { BookProgress } from './useBooks'

/** Cuánto va de la lectura: porcentaje, barra y qué está pasando. */
export function ReadingBar({ progress, name }: { progress: BookProgress; name: string }) {
  return (
    <div className="reading-bar">
      <p className="reading-percent">
        <strong>{progress.percent} %</strong> <span>{progress.detail || progress.message}</span>
      </p>
      <progress max={100} value={progress.percent} aria-label={`Lectura de ${name}`} />
    </div>
  )
}
