import { openStringName, positionText, STRINGS } from '../../core/music'
import type { NoteEvent, StringNumber } from '../../core/types'
import './fretboard.css'

const FRETS = 5
const NUT_X = 110
const END_X = 900
const TOP_Y = 48
const STRING_GAP = 38
const OPEN_X = NUT_X - 36

/** Posición x de cada traste (alambre), con la proporción real de una guitarra. */
function fretWireX(fret: number): number {
  const ratio = (1 - 2 ** (-fret / 12)) / (1 - 2 ** (-FRETS / 12))
  return NUT_X + (END_X - NUT_X) * ratio
}

function stringY(string: StringNumber): number {
  return TOP_Y + (string - 1) * STRING_GAP
}

/** Centro donde se pisa una nota: entre dos trastes, o junto a la cejuela si es al aire. */
export function notePoint(event: Pick<NoteEvent, 'string' | 'fret'>): { x: number; y: number } {
  const x = event.fret === 0 ? OPEN_X : (fretWireX(event.fret - 1) + fretWireX(event.fret)) / 2
  return { x, y: stringY(event.string) }
}

interface FretboardProps {
  current: NoteEvent
  next?: NoteEvent
  /** Cambia en cada nota para reiniciar la animación de pulso. */
  pulseKey: number
}

export function Fretboard({ current, next, pulseKey }: FretboardProps) {
  const point = notePoint(current)
  const nextPoint = next ? notePoint(next) : undefined
  const inlayY = (stringY(3) + stringY(4)) / 2
  const label = `Diapasón. Nota actual: ${positionText(current)}.`

  return (
    <figure className="fretboard">
      <svg viewBox="0 0 920 280" role="img" aria-label={label}>
        <rect className="fb-board" x={NUT_X} y={TOP_Y - 22} width={END_X - NUT_X} height={STRING_GAP * 5 + 44} rx={6} />

        {[3, 5].map((fret) => (
          <circle
            key={fret}
            className="fb-inlay"
            cx={(fretWireX(fret - 1) + fretWireX(fret)) / 2}
            cy={inlayY}
            r={9}
          />
        ))}

        <rect className="fb-nut" x={NUT_X - 8} y={TOP_Y - 22} width={10} height={STRING_GAP * 5 + 44} rx={2} />
        {Array.from({ length: FRETS }, (_, i) => i + 1).map((fret) => (
          <g key={fret}>
            <line className="fb-fret" x1={fretWireX(fret)} x2={fretWireX(fret)} y1={TOP_Y - 22} y2={TOP_Y + STRING_GAP * 5 + 22} />
            <text className="fb-fret-number" x={(fretWireX(fret - 1) + fretWireX(fret)) / 2} y={274}>
              {fret}
            </text>
          </g>
        ))}

        {STRINGS.map((string) => (
          <g key={string}>
            <text className="fb-string-label" x={14} y={stringY(string) + 5}>
              {string} {openStringName(string)}
            </text>
            <line
              className={string === current.string ? 'fb-string is-active' : 'fb-string'}
              x1={NUT_X - 50}
              x2={END_X}
              y1={stringY(string)}
              y2={stringY(string)}
              strokeWidth={1.2 + (string - 1) * 0.45}
            />
          </g>
        ))}

        {nextPoint && next && (
          <g className="fb-next" transform={`translate(${nextPoint.x} ${nextPoint.y})`}>
            <circle r={15} />
            <text y={5}>{next.fret === 0 ? '○' : next.finger}</text>
          </g>
        )}

        <g className="fb-marker" style={{ transform: `translate(${point.x}px, ${point.y}px)` }}>
          <circle key={pulseKey} className="fb-pulse" r={17} />
          <circle className={current.fret === 0 ? 'fb-dot is-open' : 'fb-dot'} r={17} />
          <text y={6}>{current.fret === 0 ? '0' : current.finger}</text>
        </g>
      </svg>
      <figcaption className="fb-legend">
        <span className="fb-legend-now">● Nota actual (número = dedo)</span>
        <span className="fb-legend-next">◌ Siguiente nota</span>
      </figcaption>
    </figure>
  )
}
