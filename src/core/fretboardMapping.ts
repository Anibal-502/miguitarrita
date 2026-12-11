import type { StringNumber } from './types'

export interface Point {
  x: number
  y: number
}

/** Matriz 3×3 en orden de filas, con h[8] = 1. */
export type Homography = number[]

export const CALIBRATED_FRETS = 5

/**
 * Homografía que lleva 4 puntos `from` a 4 puntos `to` (resuelve el sistema 8×8
 * por eliminación gaussiana). Sirve para "enderezar" el mástil visto en la cámara.
 */
export function homography(from: Point[], to: Point[]): Homography {
  if (from.length !== 4 || to.length !== 4) throw new Error('Se necesitan 4 puntos')
  const rows: number[][] = []
  for (let i = 0; i < 4; i++) {
    const { x, y } = from[i]
    const { x: u, y: v } = to[i]
    rows.push([x, y, 1, 0, 0, 0, -u * x, -u * y, u])
    rows.push([0, 0, 0, x, y, 1, -v * x, -v * y, v])
  }
  for (let col = 0; col < 8; col++) {
    let pivot = col
    for (let r = col + 1; r < 8; r++) if (Math.abs(rows[r][col]) > Math.abs(rows[pivot][col])) pivot = r
    if (Math.abs(rows[pivot][col]) < 1e-12) throw new Error('Los puntos de calibración están alineados')
    ;[rows[col], rows[pivot]] = [rows[pivot], rows[col]]
    for (let r = 0; r < 8; r++) {
      if (r === col) continue
      const factor = rows[r][col] / rows[col][col]
      for (let c = col; c < 9; c++) rows[r][c] -= factor * rows[col][c]
    }
  }
  const h = rows.map((row, i) => row[8] / row[i])
  return [...h, 1]
}

export function applyHomography(h: Homography, p: Point): Point {
  const w = h[6] * p.x + h[7] * p.y + h[8]
  return { x: (h[0] * p.x + h[1] * p.y + h[2]) / w, y: (h[3] * p.x + h[4] * p.y + h[5]) / w }
}

/**
 * Esquinas del mástil calibrado en coordenadas normalizadas:
 * u = 0 en la cejuela y 1 en el traste 5; v = 0 en la 6.ª cuerda y 1 en la 1.ª.
 * El orden de los clics de calibración es el mismo.
 */
export const UNIT_CORNERS: Point[] = [
  { x: 0, y: 0 }, // cejuela, 6.ª cuerda
  { x: 0, y: 1 }, // cejuela, 1.ª cuerda
  { x: 1, y: 1 }, // traste 5, 1.ª cuerda
  { x: 1, y: 0 }, // traste 5, 6.ª cuerda
]

/** Proporción (0 a 1) donde está el alambre del traste n, entre la cejuela y el traste 5. */
export function fretWireRatio(fret: number): number {
  return (1 - 2 ** (-fret / 12)) / (1 - 2 ** (-CALIBRATED_FRETS / 12))
}

export interface NeckPosition {
  string: StringNumber
  fret: number
}

/** Cuerda y traste para un punto del mástil normalizado, o null si cae fuera. */
export function neckPosition(unit: Point): NeckPosition | null {
  const { x: u, y: v } = unit
  if (v < -0.12 || v > 1.12 || u < -0.02 || u > 1.05) return null
  const string = (6 - Math.round(Math.min(1, Math.max(0, v)) * 5)) as StringNumber
  let fret = CALIBRATED_FRETS
  for (let n = 1; n <= CALIBRATED_FRETS; n++) {
    if (u <= fretWireRatio(n)) {
      fret = n
      break
    }
  }
  return { string, fret }
}
