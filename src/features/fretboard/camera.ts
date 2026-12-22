import type { NoteEvent, StringNumber } from '../../core/types'

/*
 * Cámara del diapasón. El mundo se mide en trastes: x a lo largo del mástil (0 = cejuela),
 * y a lo ancho (0 = 1.ª cuerda, crece hacia quien mira) y z hacia arriba.
 */

export interface World {
  x: number
  y: number
  z: number
}

export interface Projected {
  x: number
  y: number
  /** Píxeles que mide aquí una unidad del mundo: lo cercano se ve más grande. */
  scale: number
}

/** Siempre se ven al menos estos trastes completos. */
export const MIN_FRETS = 5
/** Aire a cada lado: a la izquierda caben la cejuela, las notas al aire y el nombre de las cuerdas. */
const LEFT_AIR = 1.15
const RIGHT_AIR = 0.7
/** A qué altura del ancho van los números de traste, un poco más acá de la 6.ª cuerda. */
export const numberY = (gap: number) => 5.3 * gap + 0.36
/** Píxeles libres arriba (saltos de la bola, y la 1.ª cuerda al aire entera si hay altura) y abajo (mitad de un número). */
const topPx = (height: number) => Math.min(38, Math.max(20, height - 270))
const BOTTOM_PX = 16
/** El mástil siempre baja hacia la derecha con esta inclinación; en cuadros muy apaisados, algo menos. */
const TILT = (6.5 * Math.PI) / 180

type Spot = Pick<NoteEvent, 'string' | 'fret' | 'chord'>

/** Todos los trastes de un evento, también los de un acorde. */
const fretsOf = (event: Spot) => [event.fret, ...(event.chord ?? []).map((note) => note.fret)]

/** Lugar de una nota a lo largo del mástil: en medio de su traste o, al aire, antes de la cejuela. */
export const noteX = (fret: number) => (fret === 0 ? -0.32 : fret - 0.5)

/**
 * Cuántos trastes abarca el cuadro en una práctica: los que piden sus notas seguidas
 * (la que suena y las dos próximas) y nunca menos de cinco.
 */
export function visibleFrets(events: Spot[]): number {
  let widest = 0
  for (let i = 0; i < events.length; i++) {
    const frets = events.slice(i, i + 3).flatMap(fretsOf)
    widest = Math.max(widest, Math.max(...frets) - Math.min(...frets) + 1)
  }
  return Math.max(MIN_FRETS, widest)
}

/** Punto del mástil al que apunta la cámara: sigue a la nota que suena y se adelanta un poco a las que vienen. */
export function followNotes(current: Spot, upcoming: Spot[], frets: number): { x: number; string: number } {
  const xs = [current, ...upcoming].map((event) => noteX(event.fret))
  const ahead = upcoming.length > 0 ? xs.slice(1).reduce((sum, x) => sum + x, 0) / upcoming.length : xs[0]
  const marks = [current, ...upcoming].flatMap(fretsOf).map(noteX)
  const half = frets / 2
  let x = xs[0] * 0.65 + ahead * 0.35
  // Ninguna de las notas marcadas queda fuera del cuadro.
  x = Math.min(Math.max(x, Math.max(...marks) - half + 0.5), Math.max(Math.min(...marks) + half - 0.5, Math.max(...marks) - half + 0.5))
  return { x: Math.max(x, half), string: current.string }
}

export interface Shot {
  /** Centro del cuadro a lo largo del mástil. */
  x: number
  /** Nota que se acompaña: la cámara se inclina un poco hacia ella. */
  leanX: number
  leanString: number
}

export interface Lens {
  width: number
  height: number
  frets: number
}

export interface Camera {
  /** Separación entre cuerdas, en trastes. */
  gap: number
  project: (point: World) => Projected
}

function rig(shot: Shot, frets: number, gap: number, tilt: number) {
  const span = frets + LEFT_AIR + RIGHT_AIR
  const reach = span / 6.4
  const look = { x: shot.x + (RIGHT_AIR - LEFT_AIR) / 2, y: 2.5 * gap, z: 0 }
  const eye = {
    x: look.x - 1.7 * reach + (shot.leanX - shot.x) * 0.3,
    y: look.y + 4.6 * reach + (shot.leanString - 3.5) * gap * 0.6,
    z: 4.9 * reach,
  }
  const d = { x: look.x - eye.x, y: look.y - eye.y, z: look.z - eye.z }
  const length = Math.hypot(d.x, d.y, d.z)
  const forward = { x: d.x / length, y: d.y / length, z: d.z / length }
  const flat = Math.hypot(forward.x, forward.y)
  const right = { x: -forward.y / flat, y: forward.x / flat }
  const up = { x: (-forward.z * forward.x) / flat, y: (-forward.z * forward.y) / flat, z: flat }
  const see = ({ x, y, z }: World) => {
    const p = { x: x - eye.x, y: y - eye.y, z: z - eye.z }
    const depth = Math.max(0.4, p.x * forward.x + p.y * forward.y + p.z * forward.z)
    return { x: (p.x * right.x + p.y * right.y) / depth, y: -(p.x * up.x + p.y * up.y + p.z * up.z) / depth, scale: 1 / depth }
  }
  // Se gira la imagen lo justo para que el centro del mástil quede con la inclinación pedida.
  const a = see({ x: shot.x - frets / 2, y: look.y, z: 0 })
  const b = see({ x: shot.x + frets / 2, y: look.y, z: 0 })
  const roll = tilt - Math.atan2(b.y - a.y, b.x - a.x)
  const [cos, sin] = [Math.cos(roll), Math.sin(roll)]
  return (point: World) => {
    const p = see(point)
    return { x: p.x * cos - p.y * sin, y: p.x * sin + p.y * cos, scale: p.scale }
  }
}

/** Arma la cámara para que los trastes pedidos llenen el cuadro, sea ancho o de teléfono. */
export function makeCamera(shot: Shot, { width, height, frets }: Lens): Camera {
  // El encuadre se mide con la cámara en reposo: así no «respira» al seguir las notas.
  const rest: Shot = { x: shot.x, leanX: shot.x, leanString: 3.5 }
  const left = shot.x - frets / 2 - LEFT_AIR
  const end = shot.x + frets / 2 + RIGHT_AIR
  const tilt = Math.min(TILT, Math.atan((0.26 * height) / width))
  let gap = 0.4
  let zoom = 1
  for (let pass = 0; pass < 6; pass++) {
    const see = rig(rest, frets, gap, tilt)
    const middle = 2.5 * gap
    zoom = width / (see({ x: end, y: middle, z: 0 }).x - see({ x: left, y: middle, z: 0 }).x)
    // Alto que ocupan, con la inclinación, desde la 1.ª cuerda hasta el último número.
    const high = see({ x: shot.x - frets / 2, y: 0, z: 0 }).y
    const low = see({ x: shot.x + frets / 2 - 0.5, y: numberY(gap), z: 0 }).y
    const lowLeft = see({ x: shot.x - frets / 2 + 0.5, y: numberY(gap), z: 0 }).y
    const tall = (Math.max(low, lowLeft) - high) * zoom
    gap = Math.min(0.5, Math.max(0.2, gap + (height - topPx(height) - BOTTOM_PX - tall) / (6 * zoom * see({ x: shot.x, y: middle, z: 0 }).scale)))
  }
  // Al inclinarse, el encuadre se vuelve a centrar: los trastes pedidos nunca se salen.
  const see = rig(shot, frets, gap, tilt)
  const from = see({ x: left, y: 2.5 * gap, z: 0 })
  const to = see({ x: end, y: 2.5 * gap, z: 0 })
  zoom = Math.min(zoom, width / (to.x - from.x))
  const center = (from.x + to.x) / 2
  const high = Math.min(see({ x: shot.x - frets / 2, y: 0, z: 0 }).y, see({ x: shot.x + frets / 2, y: 0, z: 0 }).y)
  const low = Math.max(
    see({ x: shot.x - frets / 2 + 0.5, y: numberY(gap), z: 0 }).y,
    see({ x: shot.x + frets / 2 - 0.5, y: numberY(gap), z: 0 }).y,
  )
  const lift = (height + topPx(height) - BOTTOM_PX) / 2 - ((high + low) / 2) * zoom
  return {
    gap,
    project: (point) => {
      const p = see(point)
      return { x: width / 2 + (p.x - center) * zoom, y: p.y * zoom + lift, scale: p.scale * zoom }
    },
  }
}

export const stringY = (string: StringNumber | number, gap: number) => (string - 1) * gap
