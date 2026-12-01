// Segundos que le quedan de vida a un token JWT, leyendo el "exp" de su payload.
// Solo sirve para decidir cuándo renovar o cerrar la sesión: quien valida el token de verdad es el servidor.
// Devuelve null si el token no se puede leer.
export function segundosRestantes(token: string | null, ahora = Date.now()): number | null {
  try {
    const payload = token!.split('.')[1].replace(/-/g, '+').replace(/_/g, '/') // base64url -> base64
    const { exp } = JSON.parse(atob(payload)) as { exp?: unknown }
    return typeof exp === 'number' ? exp - ahora / 1000 : null
  } catch {
    return null
  }
}
