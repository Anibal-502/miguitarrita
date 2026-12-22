import { useEffect, useMemo, useRef, useState } from 'react'
import { describeEvent } from '../../core/music'
import {
  barStarts,
  BOTTOM_LINE_STEP,
  keySignature,
  ledgerSteps,
  MIDDLE_LINE_STEP,
  type NoteValue,
  noteValue,
  type WrittenNote,
  writeNotes,
} from '../../core/notation'
import { beatsText } from '../../core/reading'
import { totalBeats } from '../../core/schedule'
import type { Meter, StringNumber, TimedEvent } from '../../core/types'
import './score.css'

const GAP = 12
const STAFF_TOP = 46
const STAFF_BOTTOM = STAFF_TOP + GAP * 4
const TAB_TOP = 158
const TAB_GAP = 13
const KEY_X = 54
const KEY_W = 10
const HEIGHT = TAB_TOP + TAB_GAP * 5 + 22
/** Ancho de un tiempo y separación mínima entre dos notas seguidas. */
const BEAT_W = 50
const MIN_NOTE_W = 30
const MAX_BEAT_W = 120

const stepY = (step: number) => STAFF_BOTTOM - ((step - BOTTOM_LINE_STEP) * GAP) / 2
const tabY = (string: StringNumber) => TAB_TOP + (string - 1) * TAB_GAP

const FOUR_FOUR: Meter = { beats: 4, unit: 4 }
/** Silencios de la fuente Noto Music, y a qué altura se apoyan. */
const REST: Record<NoteValue, string> = { whole: '𝄻', half: '𝄼', quarter: '𝄽', eighth: '𝄾', sixteenth: '𝄿' }

interface ScoreProps {
  events: TimedEvent[]
  meter?: Meter
  /** Armadura: sostenidos (positivo) o bemoles (negativo). */
  fifths?: number
  currentIndex: number
  onSelect: (index: number) => void
}

type NoteState = 'active' | 'done' | 'todo'

function StaffRest({ event, state }: { event: TimedEvent; state: NoteState }) {
  const { value, dotted } = noteValue(event.beats)
  return (
    <g className={`sc-note is-${state}`}>
      <text className="sc-rest" x={0} y={STAFF_BOTTOM}>
        {REST[value]}
      </text>
      {dotted && <circle className="sc-dot" cx={12} cy={stepY(MIDDLE_LINE_STEP + 1)} r={1.8} />}
    </g>
  )
}

function StaffNote({ event, written, tieWidth, state }: { event: TimedEvent; written: WrittenNote[]; tieWidth: number; state: NoteState }) {
  const { value, dotted, triplet } = noteValue(event.beats)
  const steps = written.map((note) => note.step)
  const [low, high] = [Math.min(...steps), Math.max(...steps)]
  // La plica sale hacia donde hay más sitio, según la nota más alejada del centro.
  const stemUp = MIDDLE_LINE_STEP - low > high - MIDDLE_LINE_STEP
  const hollow = value === 'half' || value === 'whole'
  const stemX = stemUp ? 6 : -6
  const tip = stemUp ? stepY(high) - 38 : stepY(low) + 38
  const flags = value === 'eighth' ? 1 : value === 'sixteenth' ? 2 : 0
  const ledgers = [...new Set(steps.flatMap(ledgerSteps))]

  return (
    <g className={`sc-note is-${state}`}>
      {ledgers.map((s) => (
        <line key={s} className="sc-ledger" x1={-11} x2={11} y1={stepY(s)} y2={stepY(s)} />
      ))}
      {written.map(({ note, step, accidental }) => {
        const y = stepY(step)
        // Dos notas en pasos vecinos no caben en la misma columna.
        const shifted = steps.includes(step - 1) && !steps.includes(step - 2)
        const x = shifted ? (stemUp ? 12 : -12) : 0
        return (
          <g key={`${note.string}-${step}`}>
            {accidental && (
              <text className="sc-accidental" x={-20 - (shifted && !stemUp ? 12 : 0)} y={y + 5}>
                {accidental}
              </text>
            )}
            {event.tied && (
              <path className="sc-tie" d={`M${-tieWidth + 7} ${y + 8}Q${-tieWidth / 2} ${y + 17} -7 ${y + 8}`} />
            )}
            <ellipse
              className={hollow ? 'sc-head is-hollow' : 'sc-head'}
              cx={x}
              cy={y}
              rx={6.8}
              ry={4.7}
              transform={`rotate(-20 ${x} ${y})`}
            />
            {dotted && <circle className="sc-dot" cx={12 + Math.max(0, x)} cy={(step - BOTTOM_LINE_STEP) % 2 === 0 ? y - GAP / 2 : y} r={1.8} />}
          </g>
        )
      })}
      {value !== 'whole' && <line className="sc-stem" x1={stemX} x2={stemX} y1={stemUp ? stepY(low) - 1 : stepY(high) + 1} y2={tip} />}
      {Array.from({ length: flags }, (_, i) => (
        <path
          key={i}
          className="sc-flag"
          d={stemUp ? `M6 ${tip + i * 8} q 9 10 8 22` : `M-6 ${tip - i * 8} q 9 -10 8 -22`}
        />
      ))}
      {triplet && (
        <text className="sc-triplet" x={stemX} y={stemUp ? tip - 4 : tip + 12}>
          3
        </text>
      )}

      {written.map(({ note }) => (
        <g key={note.string}>
          <rect className="sc-tab-bg" x={-9} y={tabY(note.string) - 7} width={18} height={14} rx={3} />
          <text className="sc-tab-number" x={0} y={tabY(note.string) + 5}>
            {event.tied ? `(${note.fret})` : note.fret}
          </text>
        </g>
      ))}
    </g>
  )
}

/** Partitura: pentagrama en clave de sol y tablatura debajo, con la nota activa destacada. */
export function Score({ events, meter = FOUR_FOUR, fifths = 0, currentIndex, onSelect }: ScoreProps) {
  const scrollRef = useRef<HTMLDivElement>(null)
  const [focusIndex, setFocusIndex] = useState<number | null>(null)
  const beats = totalBeats(events)
  const signature = keySignature(fifths)
  const timeX = KEY_X + 4 + signature.length * KEY_W
  const startX = timeX + 38
  const { starts, written, beatWidth } = useMemo(() => {
    const starts = barStarts(events, meter)
    const shortest = Math.min(1, ...events.map((event) => event.beats))
    return {
      starts,
      written: writeNotes(events, starts, fifths),
      beatWidth: Math.min(MAX_BEAT_W, Math.max(BEAT_W, MIN_NOTE_W / shortest)),
    }
  }, [events, fifths, meter])
  const noteX = (event: TimedEvent) => startX + event.startBeat * beatWidth + 14
  const width = startX + beats * beatWidth + 36
  const current = events[currentIndex]
  const marked = focusIndex ?? currentIndex

  useEffect(() => {
    const box = scrollRef.current
    const event = events[marked]
    if (!box || !event) return
    const x = startX + event.startBeat * beatWidth
    const smooth = !window.matchMedia('(prefers-reduced-motion: reduce)').matches
    box.scrollTo({ left: Math.max(0, x - box.clientWidth * 0.35), behavior: smooth ? 'smooth' : 'auto' })
  }, [beatWidth, events, marked, startX])

  const bars = events.filter((event) => event.index > 0 && starts[event.index]).map((event) => noteX(event) - 20)
  let measure = 0
  const measureOf = starts.map((start) => (start ? ++measure : measure))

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
          {signature.map(({ step, sign }, i) => (
            <text key={step} className="sc-accidental" x={KEY_X + i * KEY_W} y={stepY(step) + 5}>
              {sign}
            </text>
          ))}
          <text className="sc-time" x={timeX + 11} y={STAFF_TOP + GAP * 2 - 2}>
            {meter.beats}
          </text>
          <text className="sc-time" x={timeX + 11} y={STAFF_BOTTOM - 2}>
            {meter.unit}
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

          {events.map((event, i) => {
            const state = event.index === currentIndex ? 'active' : event.index < currentIndex ? 'done' : 'todo'
            return (
            <g
              key={event.index}
              transform={`translate(${noteX(event)} 0)`}
              className="sc-hit"
              onClick={() => onSelect(event.index)}
            >
              <rect x={-16} y={10} width={32} height={HEIGHT - 16} fill="transparent" />
              {event.rest ? (
                <StaffRest event={event} state={state} />
              ) : (
                <StaffNote event={event} written={written[i]} tieWidth={(events[i - 1]?.beats ?? 1) * beatWidth} state={state} />
              )}
              {event.doubt && (
                <text className="sc-doubt" x={0} y={18}>
                  ?
                </text>
              )}
            </g>
            )
          })}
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
              {`${starts[event.index] ? `Compás ${measureOf[event.index]}. ` : ''}${event.index + 1} de ${events.length}: ${describeEvent(event)} ${event.beats <= 1 ? `${beatsText(event.beats)} tiempo` : `${beatsText(event.beats)} tiempos`}.${event.doubt ? ` Lectura dudosa. ${event.doubt}` : ''}`}
            </button>
          </li>
        ))}
      </ol>
    </section>
  )
}
