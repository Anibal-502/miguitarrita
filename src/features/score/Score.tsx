import { useEffect, useRef, useState } from 'react'
import { noteName, positionText } from '../../core/music'
import {
  BOTTOM_LINE_STEP,
  ledgerSteps,
  MIDDLE_LINE_STEP,
  noteValue,
  staffPosition,
} from '../../core/notation'
import { totalBeats } from '../../core/schedule'
import type { StringNumber, TimedEvent } from '../../core/types'
import './score.css'

const GAP = 12
const STAFF_TOP = 34
const STAFF_BOTTOM = STAFF_TOP + GAP * 4
const TAB_TOP = 140
const TAB_GAP = 13
const START_X = 96
const BEAT_W = 50
const HEIGHT = TAB_TOP + TAB_GAP * 5 + 22

const stepY = (step: number) => STAFF_BOTTOM - ((step - BOTTOM_LINE_STEP) * GAP) / 2
const tabY = (string: StringNumber) => TAB_TOP + (string - 1) * TAB_GAP
const noteX = (event: TimedEvent) => START_X + event.startBeat * BEAT_W + 14

interface ScoreProps {
  events: TimedEvent[]
  currentIndex: number
  onSelect: (index: number) => void
}

function StaffNote({ event, state }: { event: TimedEvent; state: 'active' | 'done' | 'todo' }) {
  const { step, sharp } = staffPosition(event.pitch)
  const { value, dotted } = noteValue(event.beats)
  const y = stepY(step)
  const stemUp = step < MIDDLE_LINE_STEP
  const hollow = value === 'half' || value === 'whole'
  const onLine = (step - BOTTOM_LINE_STEP) % 2 === 0

  return (
    <g className={`sc-note is-${state}`}>
      {ledgerSteps(step).map((s) => (
        <line key={s} className="sc-ledger" x1={-11} x2={11} y1={stepY(s)} y2={stepY(s)} />
      ))}
      {sharp && (
        <text className="sc-accidental" x={-20} y={y + 5}>
          ♯
        </text>
      )}
      <ellipse
        className={hollow ? 'sc-head is-hollow' : 'sc-head'}
        cx={0}
        cy={y}
        rx={6.8}
        ry={4.7}
        transform={`rotate(-20 0 ${y})`}
      />
      {value !== 'whole' &&
        (stemUp ? (
          <line className="sc-stem" x1={6} x2={6} y1={y - 1} y2={y - 38} />
        ) : (
          <line className="sc-stem" x1={-6} x2={-6} y1={y + 1} y2={y + 38} />
        ))}
      {value === 'eighth' && (
        <path
          className="sc-flag"
          d={stemUp ? `M6 ${y - 38} q 9 10 8 22` : `M-6 ${y + 38} q 9 -10 8 -22`}
        />
      )}
      {dotted && <circle className="sc-dot" cx={12} cy={onLine ? y - GAP / 2 : y} r={1.8} />}

      <rect className="sc-tab-bg" x={-9} y={tabY(event.string) - 8} width={18} height={16} rx={3} />
      <text className="sc-tab-number" x={0} y={tabY(event.string) + 5}>
        {event.fret}
      </text>
    </g>
  )
}

/** Partitura: pentagrama en clave de sol y tablatura debajo, con la nota activa destacada. */
export function Score({ events, currentIndex, onSelect }: ScoreProps) {
  const scrollRef = useRef<HTMLDivElement>(null)
  const [focusIndex, setFocusIndex] = useState<number | null>(null)
  const beats = totalBeats(events)
  const width = START_X + beats * BEAT_W + 36
  const current = events[currentIndex]
  const marked = focusIndex ?? currentIndex

  useEffect(() => {
    const box = scrollRef.current
    const event = events[marked]
    if (!box || !event) return
    box.scrollTo({ left: Math.max(0, noteX(event) - box.clientWidth * 0.35), behavior: 'smooth' })
  }, [events, marked])

  const bars: number[] = []
  for (let b = 4; b < beats; b += 4) bars.push(START_X + b * BEAT_W - 4)

  return (
    <section className="score" aria-labelledby="score-title">
      <h2 id="score-title" className="score-title">
        Partitura
      </h2>
      <div className="score-scroll" ref={scrollRef}>
        <svg className="score-svg" width={width} height={HEIGHT} viewBox={`0 0 ${width} ${HEIGHT}`} aria-hidden="true">
          {current && (
            <rect className="sc-playhead" x={noteX(current) - 17} y={10} width={34} height={HEIGHT - 16} rx={8} />
          )}
          {focusIndex !== null && events[focusIndex] && (
            <rect className="sc-focus" x={noteX(events[focusIndex]) - 19} y={8} width={38} height={HEIGHT - 12} rx={9} />
          )}

          {[0, 1, 2, 3, 4].map((i) => (
            <line key={i} className="sc-line" x1={8} x2={width - 10} y1={STAFF_TOP + i * GAP} y2={STAFF_TOP + i * GAP} />
          ))}
          <text className="sc-clef" x={10} y={STAFF_BOTTOM + 8}>
            𝄞
          </text>
          <text className="sc-time" x={58} y={STAFF_TOP + GAP * 2 - 2}>
            4
          </text>
          <text className="sc-time" x={58} y={STAFF_BOTTOM - 2}>
            4
          </text>

          {[0, 1, 2, 3, 4, 5].map((i) => (
            <line key={i} className="sc-line" x1={8} x2={width - 10} y1={TAB_TOP + i * TAB_GAP} y2={TAB_TOP + i * TAB_GAP} />
          ))}
          <text className="sc-tab-label" x={22} y={TAB_TOP + 18}>
            T
          </text>
          <text className="sc-tab-label" x={22} y={TAB_TOP + 40}>
            A
          </text>
          <text className="sc-tab-label" x={22} y={TAB_TOP + 62}>
            B
          </text>

          {bars.map((x) => (
            <g key={x}>
              <line className="sc-bar" x1={x} x2={x} y1={STAFF_TOP} y2={STAFF_BOTTOM} />
              <line className="sc-bar" x1={x} x2={x} y1={TAB_TOP} y2={TAB_TOP + TAB_GAP * 5} />
            </g>
          ))}
          <line className="sc-bar" x1={width - 16} x2={width - 16} y1={STAFF_TOP} y2={STAFF_BOTTOM} />
          <line className="sc-bar is-final" x1={width - 11} x2={width - 11} y1={STAFF_TOP} y2={STAFF_BOTTOM} />
          <line className="sc-bar" x1={width - 16} x2={width - 16} y1={TAB_TOP} y2={TAB_TOP + TAB_GAP * 5} />
          <line className="sc-bar is-final" x1={width - 11} x2={width - 11} y1={TAB_TOP} y2={TAB_TOP + TAB_GAP * 5} />

          {events.map((event) => (
            <g
              key={event.index}
              transform={`translate(${noteX(event)} 0)`}
              className="sc-hit"
              onClick={() => onSelect(event.index)}
            >
              <rect x={-16} y={10} width={32} height={HEIGHT - 16} fill="transparent" />
              <StaffNote
                event={event}
                state={event.index === currentIndex ? 'active' : event.index < currentIndex ? 'done' : 'todo'}
              />
            </g>
          ))}
        </svg>
      </div>

      {/* Versión accesible: la misma partitura como lista de botones para teclado y lector de pantalla. */}
      <ol className="sr-only" aria-label="Notas de la partitura">
        {events.map((event) => (
          <li key={event.index}>
            <button
              type="button"
              aria-current={event.index === currentIndex ? 'step' : undefined}
              onFocus={() => setFocusIndex(event.index)}
              onBlur={() => setFocusIndex(null)}
              onClick={() => onSelect(event.index)}
            >
              {`Nota ${event.index + 1} de ${events.length}: ${noteName(event.pitch)}, ${positionText(event)}, ${event.beats === 1 ? '1 tiempo' : `${event.beats} tiempos`}`}
            </button>
          </li>
        ))}
      </ol>
    </section>
  )
}
