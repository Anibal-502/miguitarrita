/**
 * Pentagrama decorativo del hero: una melodía corta en primera posición cuyas notas se
 * encienden una a una, como avanza una práctica. Es decorativo (aria-hidden): el texto de
 * la página ya explica lo mismo.
 */

interface StaffNote {
  /** Posición en el pentagrama: 0 = primera línea (Mi), 1 = primer espacio (Fa)… */
  step: number
  /** Dedo de la mano izquierda (0 = cuerda al aire), como en la digitación del libro. */
  finger: number
}

const E5 = { step: 7, finger: 0 }
const D5 = { step: 6, finger: 3 }
const C5 = { step: 5, finger: 1 }
const B4 = { step: 4, finger: 0 }
const A4 = { step: 3, finger: 2 }
const G4 = { step: 2, finger: 0 }

const MELODY: StaffNote[][] = [
  [E5, D5, C5, B4],
  [C5, D5, E5, E5],
  [D5, D5, E5, D5],
  [C5, B4, A4, G4],
]

const GAP = 14
const TOP = 34
const BOTTOM = TOP + GAP * 4
const LEFT = 104
const BAR = 224
const WIDTH = LEFT + BAR * MELODY.length

export function StaffLine() {
  return (
    <svg className="staff-line" viewBox={`0 0 ${WIDTH + 2} 140`} aria-hidden="true" focusable="false">
      {[0, 1, 2, 3, 4].map((i) => (
        <line key={i} x1="0" x2={WIDTH} y1={TOP + i * GAP} y2={TOP + i * GAP} className="staff-rule" />
      ))}
      <text x="4" y={BOTTOM + 8} className="staff-clef">
        𝄞
      </text>
      <text x="74" y={TOP + GAP * 2 - 2} className="staff-time">
        4
      </text>
      <text x="74" y={BOTTOM - 2} className="staff-time">
        4
      </text>

      {MELODY.map((bar, b) => {
        const barX = LEFT + b * BAR
        const last = b === MELODY.length - 1
        return (
          <g key={b}>
            {b > 0 && (
              <text x={barX + 3} y={TOP - 12} className="staff-measure">
                {b + 1}
              </text>
            )}
            {bar.map((note, n) => {
              const x = barX + 38 + n * 50
              const y = BOTTOM - note.step * (GAP / 2)
              const stemUp = note.step < 4
              const i = b * bar.length + n
              return (
                <g key={n} className="staff-note" style={{ ['--i' as string]: i }}>
                  <ellipse cx={x} cy={y} rx="8.2" ry="5.8" transform={`rotate(-22 ${x} ${y})`} className="staff-head" />
                  <line
                    x1={stemUp ? x + 7.4 : x - 7.4}
                    x2={stemUp ? x + 7.4 : x - 7.4}
                    y1={y}
                    y2={y + (stemUp ? -40 : 40)}
                    className="staff-stem"
                  />
                  <text x={x} y={BOTTOM + 44} className="staff-finger">
                    {note.finger}
                  </text>
                </g>
              )
            })}
            {last ? (
              <>
                <line x1={barX + BAR - 9} x2={barX + BAR - 9} y1={TOP} y2={BOTTOM} className="staff-bar" />
                <line x1={barX + BAR - 2} x2={barX + BAR - 2} y1={TOP} y2={BOTTOM} className="staff-bar staff-bar-final" />
              </>
            ) : (
              <line x1={barX + BAR} x2={barX + BAR} y1={TOP} y2={BOTTOM} className="staff-bar" />
            )}
          </g>
        )
      })}
    </svg>
  )
}
