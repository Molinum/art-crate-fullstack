import { describe, expect, it } from 'vitest'
import { segundosRestantes } from './jwt'

// JWT de prueba: cabecera.payload.firma, con el payload en base64url como los emite el backend
export const jwtCon = (payload: object) => {
  const b64url = (o: object) => btoa(JSON.stringify(o)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
  return `${b64url({ alg: 'HS256' })}.${b64url(payload)}.firma`
}

const AHORA = Date.UTC(2026, 11, 1, 12, 0, 0) // ms
const enSegundos = (s: number) => AHORA / 1000 + s

describe('segundosRestantes', () => {
  it('calcula cuánto falta para que venza el token', () => {
    expect(segundosRestantes(jwtCon({ exp: enSegundos(3600) }), AHORA)).toBe(3600)
  })

  it('un token vencido da un valor negativo', () => {
    expect(segundosRestantes(jwtCon({ exp: enSegundos(-90) }), AHORA)).toBe(-90)
  })

  it('lee bien un payload con caracteres base64url (- y _) y acentos', () => {
    const token = jwtCon({ exp: enSegundos(100), correo: '¿ñandú?>>>~~~@artcrate.cl' })
    expect(segundosRestantes(token, AHORA)).toBe(100)
  })

  it.each([
    ['sin token', null],
    ['texto cualquiera', 'esto-no-es-un-jwt'],
    ['payload que no es JSON', 'a.bm8gZXMganNvbg.c'],
    ['sin campo exp', jwtCon({ sub: '2' })],
    ['exp que no es número', jwtCon({ exp: 'mañana' })],
  ])('%s -> null (no se puede leer)', (_caso, token) => {
    expect(segundosRestantes(token, AHORA)).toBeNull()
  })
})
