import { describe, expect, it } from 'vitest'
import { applyHomography, fretWireRatio, homography, neckPosition, UNIT_CORNERS } from './fretboardMapping'

describe('homografía', () => {
  it('lleva las esquinas de un mástil en perspectiva al cuadrado unidad', () => {
    const image = [
      { x: 0.2, y: 0.7 },
      { x: 0.22, y: 0.5 },
      { x: 0.8, y: 0.45 },
      { x: 0.78, y: 0.75 },
    ]
    const h = homography(image, UNIT_CORNERS)
    image.forEach((p, i) => {
      const u = applyHomography(h, p)
      expect(u.x).toBeCloseTo(UNIT_CORNERS[i].x, 6)
      expect(u.y).toBeCloseTo(UNIT_CORNERS[i].y, 6)
    })
  })

  it('falla si los puntos están alineados', () => {
    const line = [0, 1, 2, 3].map((i) => ({ x: i, y: i }))
    expect(() => homography(line, UNIT_CORNERS)).toThrow()
  })
})

describe('cuerda y traste', () => {
  it('el traste 5 termina en u = 1', () => {
    expect(fretWireRatio(5)).toBeCloseTo(1)
  })

  it('ubica una yema entre la cejuela y el primer traste en la 6.ª cuerda', () => {
    expect(neckPosition({ x: fretWireRatio(1) / 2, y: 0 })).toEqual({ string: 6, fret: 1 })
  })

  it('ubica el traste 3 de la 2.ª cuerda', () => {
    const u = (fretWireRatio(2) + fretWireRatio(3)) / 2
    expect(neckPosition({ x: u, y: 0.8 })).toEqual({ string: 2, fret: 3 })
  })

  it('devuelve null fuera del mástil', () => {
    expect(neckPosition({ x: 0.5, y: 1.4 })).toBeNull()
    expect(neckPosition({ x: 1.3, y: 0.5 })).toBeNull()
  })
})
