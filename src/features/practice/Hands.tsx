import type { PluckFinger } from '../../core/pluck'
import type { Finger } from '../../core/types'

/*
 * Las dos manos vistas desde atrás, como uno mira las suyas sobre la guitarra:
 * la izquierda (pulgar a la derecha) pisa las cuerdas; la derecha (pulgar a la izquierda) las pulsa.
 * Es solo apoyo visual: el panel ya dice con texto qué dedo usar en cada mano.
 */

const W = 140

interface HandFinger {
  /** Centro horizontal en la mano izquierda; la derecha se dibuja en espejo. */
  x: number
  top: number
}

// De izquierda a derecha en la mano izquierda: meñique, anular, medio, índice.
const FINGERS: HandFinger[] = [
  { x: 38, top: 34 },
  { x: 55, top: 18 },
  { x: 72, top: 11 },
  { x: 89, top: 20 },
]
const FINGER_W = 16
const THUMB = { baseX: 98, baseY: 112, angle: 48, length: 42 }
const THUMB_TIP = {
  x: THUMB.baseX + (THUMB.length - 6) * Math.sin((THUMB.angle * Math.PI) / 180),
  y: THUMB.baseY - (THUMB.length - 6) * Math.cos((THUMB.angle * Math.PI) / 180),
}

function HandShape({ active, labels, mirror }: { active: number; labels: string[]; mirror: boolean }) {
  // `active`: 0..3 dedos (meñique→índice), 4 pulgar, -1 ninguno. `labels` en el mismo orden.
  const fx = (x: number) => (mirror ? W - x : x)
  return (
    <svg viewBox={`0 0 ${W} 150`} className="hand-svg" aria-hidden="true" focusable="false">
      <g transform={mirror ? `translate(${W} 0) scale(-1 1)` : undefined}>
        {FINGERS.map((f, i) => (
          <rect
            key={i}
            className={active === i ? 'hand-part is-active' : 'hand-part'}
            x={f.x - FINGER_W / 2}
            y={f.top}
            width={FINGER_W}
            height={90 - f.top}
            rx={FINGER_W / 2}
          />
        ))}
        <rect
          className={active === 4 ? 'hand-part is-active' : 'hand-part'}
          x={-7.5}
          y={-THUMB.length}
          width={15}
          height={THUMB.length + 8}
          rx={7.5}
          transform={`translate(${THUMB.baseX} ${THUMB.baseY}) rotate(${THUMB.angle})`}
        />
        <path className="hand-palm" d="M30 84 Q30 70 44 70 H84 Q97 70 97 86 V118 Q97 134 82 138 L80 150 H44 L42 138 Q30 134 30 118 Z" />
      </g>
      {FINGERS.map((f, i) =>
        labels[i] ? (
          <text key={i} x={fx(f.x)} y={f.top + 13} className={active === i ? 'hand-label is-active' : 'hand-label'}>
            {labels[i]}
          </text>
        ) : null,
      )}
      {labels[4] && (
        <text x={fx(THUMB_TIP.x)} y={THUMB_TIP.y + 4} className={active === 4 ? 'hand-label is-active' : 'hand-label'}>
          {labels[4]}
        </text>
      )}
    </svg>
  )
}

const LEFT_LABELS = ['4', '3', '2', '1', '']
const RIGHT_LABELS = ['', 'a', 'm', 'i', 'p']
const RIGHT_ORDER: Record<PluckFinger, number> = { a: 1, m: 2, i: 3, p: 4 }

export function Hands({ finger, pluck }: { finger: Finger; pluck: PluckFinger }) {
  // Dedo 1 (índice) es el último de la fila; dedo 4 (meñique), el primero.
  const leftActive = finger === 0 ? -1 : 4 - finger
  return (
    <div className="hands" aria-hidden="true">
      <figure className="hand">
        <HandShape active={leftActive} labels={LEFT_LABELS} mirror={false} />
        <figcaption>
          <strong>Izquierda</strong>
          <span>{finger === 0 ? 'no pisa: al aire' : `pisa con el ${finger}`}</span>
        </figcaption>
      </figure>
      <figure className="hand">
        <HandShape active={RIGHT_ORDER[pluck]} labels={RIGHT_LABELS} mirror />
        <figcaption>
          <strong>Derecha</strong>
          <span>pulsa con {pluck} · sugerido</span>
        </figcaption>
      </figure>
    </div>
  )
}
