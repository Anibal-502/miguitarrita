import { type ReactNode, type RefObject } from 'react'

/** Panel lateral que solo se abre cuando hace falta. <dialog> se encarga del foco y de Escape. */
export function OptionsPanel({ panel, children }: { panel: RefObject<HTMLDialogElement | null>; children: ReactNode }) {
  return (
    <dialog
      ref={panel}
      className="options"
      aria-labelledby="options-title"
      onClick={(event) => event.target === event.currentTarget && panel.current?.close()}
    >
      <div className="options-body">
        <header className="options-head">
          <h2 id="options-title">Más funciones</h2>
          <button type="button" className="btn" onClick={() => panel.current?.close()}>
            Cerrar
          </button>
        </header>
        {children}
      </div>
    </dialog>
  )
}
