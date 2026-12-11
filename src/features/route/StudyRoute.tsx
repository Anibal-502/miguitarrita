import type { Practice } from '../../core/types'

interface StudyRouteProps {
  practices: Practice[]
  userPractices: Practice[]
  selectedId: string
  completed: ReadonlySet<string>
  onSelect: (id: string) => void
}

function PracticeList({
  practices,
  selectedId,
  completed,
  onSelect,
}: Omit<StudyRouteProps, 'userPractices' | 'practices'> & { practices: Practice[] }) {
  return (
    <ol className="route-list">
      {practices.map((practice, i) => {
        const isDone = completed.has(practice.id)
        return (
          <li key={practice.id}>
            <button
              type="button"
              className={`route-item${practice.id === selectedId ? ' is-selected' : ''}`}
              aria-current={practice.id === selectedId ? 'page' : undefined}
              onClick={() => onSelect(practice.id)}
            >
              <span className="route-number">Práctica {i + 1}</span>
              <span className="route-name">{practice.title}</span>
              <span className={isDone ? 'route-state is-done' : 'route-state'}>
                {isDone ? '✓ Completada' : 'Pendiente'}
              </span>
            </button>
          </li>
        )
      })}
    </ol>
  )
}

/** Ruta de estudio: libro → unidad → prácticas, más las prácticas creadas desde el material propio. */
export function StudyRoute({ practices, userPractices, selectedId, completed, onSelect }: StudyRouteProps) {
  const first = practices[0]
  const done = practices.filter((p) => completed.has(p.id)).length

  return (
    <nav className="route" aria-labelledby="route-title">
      <h2 id="route-title">Ruta de estudio</h2>
      <p className="route-path">
        {first.book} › {first.unit}
      </p>
      <p className="route-progress">
        {done} de {practices.length} prácticas completadas
      </p>
      <progress max={practices.length} value={done} aria-hidden="true" />
      <PracticeList practices={practices} selectedId={selectedId} completed={completed} onSelect={onSelect} />

      {userPractices.length > 0 && (
        <>
          <h3 className="route-subtitle">De tu material</h3>
          <PracticeList practices={userPractices} selectedId={selectedId} completed={completed} onSelect={onSelect} />
        </>
      )}
    </nav>
  )
}
