import { describe, expect, it } from 'vitest'
import { BOTTOM_LINE_STEP, ledgerSteps, noteValue, staffPosition, TOP_LINE_STEP } from './notation'

describe('pentagrama de guitarra', () => {
  it('escribe la guitarra una octava arriba: Mi4 sonando cae en el último espacio', () => {
    expect(staffPosition(64).step).toBe(TOP_LINE_STEP - 1)
  })

  it('Mi3 sonando (cuarta cuerda, traste 2) cae en la línea inferior', () => {
    expect(staffPosition(52).step).toBe(BOTTOM_LINE_STEP)
  })

  it('Do3 sonando necesita la línea adicional del Do central', () => {
    const { step } = staffPosition(48)
    expect(ledgerSteps(step)).toEqual([BOTTOM_LINE_STEP - 2])
  })

  it('marca los sostenidos', () => {
    expect(staffPosition(61).sharp).toBe(true)
    expect(staffPosition(60).sharp).toBe(false)
  })

  it('elige la figura según los tiempos', () => {
    expect(noteValue(1)).toEqual({ value: 'quarter', dotted: false })
    expect(noteValue(2)).toEqual({ value: 'half', dotted: false })
    expect(noteValue(3)).toEqual({ value: 'half', dotted: true })
    expect(noteValue(4)).toEqual({ value: 'whole', dotted: false })
  })
})
