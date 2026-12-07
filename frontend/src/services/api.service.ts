import axios from 'axios'

export const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:9080'

export type Metodo = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'

export interface Endpoint {
  etiqueta: string
  metodo: Metodo
  ruta: string
  cuerpo?: string
}

export interface Respuesta {
  ok: boolean
  status: number
  statusText: string
  ms: number
  datos: unknown
}

export const ENDPOINTS: Endpoint[] = [
  { etiqueta: 'Categorías', metodo: 'GET', ruta: '/api/v1/categorias' },
  { etiqueta: 'Productos', metodo: 'GET', ruta: '/api/v1/productos' },
  { etiqueta: 'Inventario', metodo: 'GET', ruta: '/api/v1/inventario' },
  { etiqueta: 'Usuarios', metodo: 'GET', ruta: '/api/v1/usuarios' },
  { etiqueta: 'Pedidos', metodo: 'GET', ruta: '/api/v1/pedidos' },
  { etiqueta: 'Carrito (usuario 1)', metodo: 'GET', ruta: '/api/v1/carritos/1' },
  { etiqueta: 'Pago (id 1)', metodo: 'GET', ruta: '/api/v1/pagos/1' },
]

export async function llamarApi(
  base: string,
  metodo: Metodo,
  ruta: string,
  cuerpo?: string,
): Promise<Respuesta> {
  const inicio = performance.now()
  const tieneCuerpo = metodo !== 'GET' && metodo !== 'DELETE' && !!cuerpo?.trim()

  const token = localStorage.getItem('artcrate.token')

  const res = await axios.request({
    url: base + ruta,
    method: metodo,
    headers: {
      ...(tieneCuerpo ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    data: tieneCuerpo ? cuerpo : undefined,
    validateStatus: () => true, // esta pantalla de prueba también muestra las respuestas de error
  })

  return {
    ok: res.status >= 200 && res.status < 300,
    status: res.status,
    statusText: res.statusText,
    ms: Math.round(performance.now() - inicio),
    datos: res.data === '' ? null : res.data,
  }
}
