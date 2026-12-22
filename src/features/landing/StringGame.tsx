import { type KeyboardEvent, useRef, useState } from 'react'
import { guitarSynth } from '../audio/guitarSynth'
import { GAME_ORDER, OPEN_STRINGS, openString, pluck, START } from './stringRound'

/**
 * Seis cuerdas que se tocan con ratón, dedo o teclado. MiGui pide una y espera:
 * no hay reloj, y si suena otra dice hacia dónde moverse.
 */
export function StringGame() {
  const [state, setState] = useState(START)
  const lines = useRef<Array<HTMLSpanElement | null>>([])
  const target = GAME_ORDER[state.found]

  function vibrate(string: number, strength: number) {
    const line = lines.current[string]
    if (!line || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    line.getAnimations().forEach((animation) => animation.cancel())
    const frames = Array.from({ length: 13 }, (_, i) => ({
      transform: `translateY(${(i % 2 ? 1 : -1) * strength * (1 - i / 12)}px)`,
    }))
    line.animate(frames, { duration: strength > 3 ? 620 : 320 })
  }

  function play(string: number) {
    guitarSynth.play(openString(string).pitch, 1.6)
    vibrate(string, 6)
    setState((current) => pluck(current, string))
  }

  function onKeyDown(event: KeyboardEvent) {
    if (event.ctrlKey || event.metaKey || event.altKey || event.repeat) return
    const string = Number(event.key)
    if (string >= 1 && string <= 6) {
      event.preventDefault()
      play(string)
    }
  }

  return (
    <div className={`strings is-${state.tone}`} role="group" aria-label="Las seis cuerdas de la guitarra" onKeyDown={onKeyDown}>
      <div className="strings-head">
        <p className="strings-status" role="status">
          {state.message}
        </p>
        <p className="strings-count">
          <span className="sr-only">
            {state.found} de {GAME_ORDER.length} cuerdas encontradas
          </span>
          {GAME_ORDER.map((string, i) => (
            <i key={string} aria-hidden="true" className={i < state.found ? 'is-on' : ''} />
          ))}
        </p>
      </div>

      <div className="strings-neck">
        {OPEN_STRINGS.map(({ string, name }) => (
          <button
            key={string}
            type="button"
            className="string-btn"
            aria-label={`Cuerda ${string}, ${name}`}
            onClick={() => play(string)}
            onPointerEnter={(event) => event.pointerType === 'mouse' && vibrate(string, 2)}
          >
            <span className="string-n">{string}</span>
            <span
              className="string-line"
              ref={(el) => {
                lines.current[string] = el
              }}
              style={{ ['--w' as string]: `${1 + string * 0.7}px` }}
            />
            <span className="string-name">{name}</span>
          </button>
        ))}
      </div>

      <div className="strings-foot">
        <p>
          Con el teclado: entra a las cuerdas con <kbd>Tab</kbd> y toca del <kbd>1</kbd> al <kbd>6</kbd>.
        </p>
        {target === undefined ? (
          <button type="button" className="btn btn-brand" onClick={() => setState(START)}>
            Tocar otra vez
          </button>
        ) : (
          <button type="button" className="btn btn-ghost" onClick={() => guitarSynth.play(openString(target).pitch, 1.6)}>
            Escuchar la que busco
          </button>
        )}
      </div>
    </div>
  )
}
