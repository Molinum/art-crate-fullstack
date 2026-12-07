# ArtCrate - Frontend (React)

Tienda online de insumos de arte. Proyecto del curso Desarrollo Fullstack 2 (Duoc UC).

Es la versión en React + TypeScript del sitio estático original ([ArtCrate](https://github.com/Molinum/ArtCrate)). Consume la API del [backend](../backend/README.md) a través del gateway.

## Tecnologías

- React 19 y TypeScript
- Vite
- React Router
- Axios
- Bootstrap 5.3 y CSS propio (`src/styles.css`)

## Requisitos

- Node.js 20.19 o superior (o 22.12+)
- El backend corriendo en `http://localhost:9080` (ver [`../backend`](../backend/README.md): MySQL con Docker, Eureka, los microservicios y el gateway)

## Cómo ejecutarlo

```bash
npm install
npm run dev
```

Se abre en http://localhost:5173. Sin el backend arriba, las páginas que piden datos muestran un mensaje de error.

Otros comandos:

```bash
npm run build     # compila para producción (carpeta dist)
npm run preview   # sirve la versión compilada
npm run lint
```
La dirección del gateway está en `frontend/.env` (`VITE_API_URL`, por defecto `http://localhost:9080`); si no existe, `src/services/api.service.ts` usa ese mismo valor. Para otro puerto edita ese archivo y reinicia `npm run dev`. En el backend, el puerto se cambia con la variable `GATEWAY_PORT` antes de ejecutar `run-all` (Linux/Mac: `GATEWAY_PORT=9500 ./run-all.sh`; Windows cmd: `set GATEWAY_PORT=9500` y luego `run-all.bat`).
La dirección del gateway está en `src/services/api.service.ts` (`API_URL`).

Es una SPA: si se publica el resultado de `npm run build`, el servidor tiene que devolver `index.html` para cualquier ruta.

## Páginas

| Ruta | Descripción |
|---|---|
| `/` | Inicio con categorías y productos destacados |
| `/catalogo` | Productos con filtro por categoría y búsqueda |
| `/producto/:id` | Detalle y botón para agregar al carrito |
| `/login`, `/registro` | Inicio de sesión y creación de cuenta |
| `/carrito` | Carrito, cambio de cantidades y datos de despacho para crear el pedido |
| `/pedidos`, `/pedidos/:id` | Lista de pedidos del usuario y su detalle: seguimiento, productos, despacho, pago y cancelación |
| `/contacto`, `/nosotros`, `/faq` | Páginas informativas |
| `/admin` | Panel de administración (solo ADMIN; el vendedor es enviado a la lista de productos): ventas, pedidos por enviar, stock bajo, últimos pedidos, más vendidos y ventas por categoría |
| `/admin/productos`, `/admin/productos/:id` | Productos con filtros. El ADMIN crea, edita y activa o desactiva (los productos no se eliminan, para conservar el historial de pedidos); el VENDEDOR solo ve la lista y el detalle, con los campos bloqueados |
| `/admin/pedidos`, `/admin/pedidos/:id` | Lista de pedidos filtrable por estado y detalle con cliente y pago. Solo el ADMIN puede cambiar el estado; el VENDEDOR solo consulta |
| `/admin/categorias`, `/admin/usuarios` | Solo ADMIN |

## Estructura

```
src/
├── components/   Layout, AdminLayout, tarjetas y mensajes de carga o error
├── context/      Sesión del usuario (persistida y con renovación del token) y carrito
├── pages/        Una página por ruta (admin/ para el panel)
├── services/     Llamadas a la API
├── types/        Tipos que reflejan las respuestas del backend
├── hooks.ts      useApi, para cargar datos con estado de carga y error
└── styles.css    Estilos propios
public/assets/img/  Imágenes de los productos y categorías
```

## Pruebas

Vitest + Testing Library. No necesitan el backend: las pantallas se dibujan con sus rutas y proveedores reales y solo se reemplaza la capa HTTP.

```
npm test               # corre todas una vez
npm run test:watch     # se vuelve a ejecutar al guardar
npm run test:coverage  # informe de cobertura (terminal y coverage/index.html)
```

Cubren las pantallas principales (inicio de sesión, registro, catálogo, producto, carrito, pedidos, pago y comprobante), el panel de administración, las restricciones de acceso por rol (visitante, cliente, vendedor y administrador), la sesión (guardado, recarga, cierre y renovación del token), las validaciones de tarjeta, el contrato de rutas con la API y el manejo de errores 401/4xx/5xx.

## Sesión y permisos

- La sesión (usuario y token JWT) se guarda en `localStorage`, por eso sobrevive a recargar la página. Si el token ya venció al abrir la página, la sesión se cierra; si le queda menos de 2 horas, se renueva sola con `POST /api/v1/usuarios/renovar`.
- Axios agrega `Authorization: Bearer <token>` a cada llamada, y un 401 con sesión cierra la sesión y lleva a `/login`.
- `Layout` y `AdminLayout` ocultan y bloquean pantallas según el rol (el vendedor solo ve Productos y Pedidos). Es una ayuda para el usuario: la seguridad real la impone el backend (401/403).

## Usuarios de prueba

El backend los crea al arrancar por primera vez:

- `cliente@artcrate.cl` / `Cliente123`
- `admin@artcrate.cl` / `Admin123`
- `vendedor@artcrate.cl` / `Vendedor123`

## Limitaciones

- El token se guarda en `localStorage` (práctica habitual en aplicaciones de una sola página); cookies `httpOnly` serían más resistentes a XSS pero exigirían cambios de CORS y CSRF.
- El formulario de contacto no envía nada, porque no hay un servicio que lo reciba.
- Solo 22 de los 48 productos tienen foto; los demás están desactivados y no aparecen en la tienda.

## Autor

[@Molinum](https://github.com/Molinum)
