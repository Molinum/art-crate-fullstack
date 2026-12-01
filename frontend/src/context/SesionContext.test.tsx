import { act, renderHook } from '@testing-library/react'
import type { ReactNode } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Usuario } from '../types'
import { SesionProvider, useSesion } from './SesionContext'

const { renovar } = vi.hoisted(() => ({ renovar: vi.fn() }))
vi.mock('../services/artcrate.service', async (original) => ({
  ...(await original<typeof import('../services/artcrate.service')>()),
  usuariosApi: { renovar },
}))

const usuario: Usuario = {
  id: 2, nombre: 'Cliente', apellido: 'Prueba', correo: 'cliente@artcrate.cl', telefono: null, region: null, rol: 'CLIENTE', activo: true,
}
const envoltorio = ({ children }: { children: ReactNode }) => <SesionProvider>{children}</SesionProvider>

describe('SesionContext', () => {
  it('empieza sin sesión', () => {
    const { result } = renderHook(() => useSesion(), { wrapper: envoltorio })
    expect(result.current.usuario).toBeNull()
  })

  it('iniciar guarda al usuario y el token', () => {
    const { result } = renderHook(() => useSesion(), { wrapper: envoltorio })
    act(() => result.current.iniciar(usuario, 'token-123'))

    expect(result.current.usuario?.correo).toBe('cliente@artcrate.cl')
    expect(localStorage.getItem('artcrate.token')).toBe('token-123')
    expect(JSON.parse(localStorage.getItem('artcrate.usuario')!).id).toBe(2)
  })

  it('cerrar borra al usuario y el token', () => {
    const { result } = renderHook(() => useSesion(), { wrapper: envoltorio })
    act(() => result.current.iniciar(usuario, 'token-123'))
    act(() => result.current.cerrar())

    expect(result.current.usuario).toBeNull()
    expect(localStorage.getItem('artcrate.token')).toBeNull()
    expect(localStorage.getItem('artcrate.usuario')).toBeNull()
  })

  it('recupera la sesión guardada al recargar la página', () => {
    localStorage.setItem('artcrate.usuario', JSON.stringify(usuario))
    const { result } = renderHook(() => useSesion(), { wrapper: envoltorio })
    expect(result.current.usuario?.nombre).toBe('Cliente')
  })

  it('ignora un valor guardado dañado', () => {
    localStorage.setItem('artcrate.usuario', '{no es json')
    const { result } = renderHook(() => useSesion(), { wrapper: envoltorio })
    expect(result.current.usuario).toBeNull()
  })
})

// ----- renovación del token -----

describe('SesionContext: renovación del token', () => {
  const jwtDe = (segundosDeVida: number) => {
    const b64url = (o: object) => btoa(JSON.stringify(o)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
    return `${b64url({ alg: 'HS256' })}.${b64url({ exp: Date.now() / 1000 + segundosDeVida })}.firma`
  }
  const conSesion = (segundosDeVida: number, extra: Partial<Usuario> = {}) => {
    localStorage.setItem('artcrate.usuario', JSON.stringify({ ...usuario, ...extra }))
    localStorage.setItem('artcrate.token', jwtDe(segundosDeVida))
  }
  const HORA = 3600

  beforeEach(() => {
    renovar.mockReset()
  })
  afterEach(() => {
    vi.useRealTimers()
  })

  it('un token con vida de sobra no se renueva', async () => {
    conSesion(7 * HORA)
    renderHook(() => useSesion(), { wrapper: envoltorio })
    await act(async () => {})

    expect(renovar).not.toHaveBeenCalled()
  })

  it('un token que vence en menos de 2 horas se cambia por uno nuevo, conservando la comuna', async () => {
    conSesion(30 * 60, { comuna: 'La Serena' })
    const nuevo = jwtDe(8 * HORA)
    renovar.mockResolvedValue({ token: nuevo, usuario: { ...usuario, nombre: 'Cliente' } })
    const { result } = renderHook(() => useSesion(), { wrapper: envoltorio })
    await act(async () => {})

    expect(renovar).toHaveBeenCalledTimes(1)
    expect(localStorage.getItem('artcrate.token')).toBe(nuevo)
    expect(result.current.usuario?.comuna).toBe('La Serena') // el backend no la guarda: no se debe perder
  })

  it('un token ya vencido cierra la sesión y no intenta renovarlo', async () => {
    conSesion(-60)
    const { result } = renderHook(() => useSesion(), { wrapper: envoltorio })
    await act(async () => {})

    expect(renovar).not.toHaveBeenCalled()
    expect(result.current.usuario).toBeNull()
    expect(localStorage.getItem('artcrate.token')).toBeNull()
    expect(localStorage.getItem('artcrate.usuario')).toBeNull()
  })

  it('si el servidor rechaza la renovación, la pantalla no se rompe', async () => {
    conSesion(30 * 60)
    renovar.mockRejectedValue(new Error('Tu sesión expiró. Inicia sesión nuevamente.'))
    const { result } = renderHook(() => useSesion(), { wrapper: envoltorio })
    await act(async () => {})

    expect(renovar).toHaveBeenCalledTimes(1)
    expect(result.current.usuario?.id).toBe(2) // el cierre de sesión por un 401 lo hace el interceptor de axios, no este efecto
  })

  it('sin sesión no se revisa ni se renueva nada', async () => {
    renderHook(() => useSesion(), { wrapper: envoltorio })
    await act(async () => {})

    expect(renovar).not.toHaveBeenCalled()
  })

  it('con la página abierta se vuelve a revisar cada 5 minutos y se renueva al entrar en la zona de riesgo', async () => {
    vi.useFakeTimers()
    conSesion(3 * HORA) // hoy falta de sobra
    renovar.mockResolvedValue({ token: jwtDe(8 * HORA), usuario })
    renderHook(() => useSesion(), { wrapper: envoltorio })
    await act(async () => {})
    expect(renovar).not.toHaveBeenCalled()

    // pasa más de 1 hora: ahora faltan menos de 2 h y la siguiente revisión debe renovar
    await act(async () => { await vi.advanceTimersByTimeAsync(65 * 60 * 1000) })
    expect(renovar).toHaveBeenCalledTimes(1)
  })
})
