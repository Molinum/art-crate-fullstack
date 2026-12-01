import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { segundosRestantes } from '../data/jwt'
import { CLAVE_TOKEN, usuariosApi } from '../services/artcrate.service'
import type { Usuario } from '../types'

interface SesionValor {
  usuario: Usuario | null
  iniciar: (u: Usuario, token: string) => void
  cerrar: () => void
}

const CLAVE = 'artcrate.usuario'
const RENOVAR_BAJO = 2 * 3600 // segundos de vida: con menos de 2 h se pide un token nuevo
const REVISAR_CADA = 5 * 60 * 1000 // cada 5 minutos se revisa el token
const SesionContext = createContext<SesionValor | null>(null)

function leerGuardado(): Usuario | null {
  try {
    const t = localStorage.getItem(CLAVE)
    return t ? (JSON.parse(t) as Usuario) : null
  } catch {
    return null
  }
}

// El login entrega un JWT: se guarda junto al usuario y artcrate.service lo envía en cada llamada
export function SesionProvider({ children }: { children: ReactNode }) {
  const [usuario, setUsuario] = useState<Usuario | null>(leerGuardado)

  function iniciar(u: Usuario, token: string) {
    setUsuario(u)
    localStorage.setItem(CLAVE, JSON.stringify(u))
    localStorage.setItem(CLAVE_TOKEN, token)
  }

  function cerrar() {
    setUsuario(null)
    localStorage.removeItem(CLAVE)
    localStorage.removeItem(CLAVE_TOKEN)
  }

  // Sesión deslizante: mientras la tienda está abierta, el token se renueva antes de vencer.
  // Si ya venció (por ejemplo, al abrir la página días después), se cierra la sesión en vez de dejarla a medias.
  useEffect(() => {
    if (!usuario) return
    let activo = true
    async function revisar() {
      const restante = segundosRestantes(localStorage.getItem(CLAVE_TOKEN))
      if (restante === null) return
      if (restante <= 0) {
        cerrar()
        return
      }
      if (restante < RENOVAR_BAJO) {
        try {
          const nuevo = await usuariosApi.renovar()
          // la comuna no la guarda el backend: se conserva la que ya estaba en el navegador
          if (activo) iniciar({ ...nuevo.usuario, comuna: usuario!.comuna }, nuevo.token)
        } catch {
          // si el servidor rechaza la renovación (401), el interceptor de axios ya cierra la sesión
        }
      }
    }
    void revisar()
    const intervalo = setInterval(revisar, REVISAR_CADA)
    return () => {
      activo = false
      clearInterval(intervalo)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [usuario?.id])

  return <SesionContext.Provider value={{ usuario, iniciar, cerrar }}>{children}</SesionContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useSesion() {
  const ctx = useContext(SesionContext)
  if (!ctx) throw new Error('useSesion debe usarse dentro de SesionProvider')
  return ctx
}
