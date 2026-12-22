/* Convierte unos cuantos puntos en un trazo limpio. */

export type Point = [x: number, y: number]

const n = (value: number) => Math.round(value * 10) / 10

/** Curva suave que pasa por todos los puntos (Catmull-Rom). Un punto repetido hace una esquina. */
export function smooth(points: Point[], closed = true): string {
  const count = points.length
  const at = (i: number) => (closed ? points[(i + count) % count] : points[Math.min(count - 1, Math.max(0, i))])
  let d = `M${n(points[0][0])} ${n(points[0][1])}`
  for (let i = 0; i < (closed ? count : count - 1); i++) {
    const [a, b, c, e] = [at(i - 1), at(i), at(i + 1), at(i + 2)]
    if (b[0] === c[0] && b[1] === c[1]) continue
    d += `C${n(b[0] + (c[0] - a[0]) / 6)} ${n(b[1] + (c[1] - a[1]) / 6)} ${n(c[0] - (e[0] - b[0]) / 6)} ${n(c[1] - (e[1] - b[1]) / 6)} ${n(c[0])} ${n(c[1])}`
  }
  return closed ? `${d}Z` : d
}
