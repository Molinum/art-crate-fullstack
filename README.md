# ArtCrate

Tienda online de insumos de arte. Proyecto del curso Desarrollo Fullstack 2 (Duoc UC).

Este repositorio junta las dos partes del proyecto:

| Carpeta | Qué es | Tecnologías |
|---|---|---|
| [`frontend/`](frontend/README.md) | Sitio web de la tienda y panel de administración | React, TypeScript, Vite, Bootstrap |
| [`backend/`](backend/README.md) | API con 6 microservicios, Eureka y un API Gateway | Java 21, Spring Boot, Spring Cloud, MySQL |

El frontend solo habla con el gateway del backend (`http://localhost:9080`).

## Cómo ejecutarlo

Requisitos: Java 21, Maven 3.9+, Docker con `docker compose` y Node.js 20.19 o superior.

**1. Backend** (desde `backend/`):

```bash
docker compose up -d      # MySQL; esperar a que esté "healthy"
mvn clean package         # la primera vez
./run-all.sh              # en Windows: run-all.bat
```

Hay que esperar a que el panel de Eureka (http://localhost:8761) muestre los 7 servicios en estado UP. Hasta entonces, pedidos y carrito pueden responder 503.

**2. Frontend** (desde `frontend/`):

```bash
npm install
npm run dev
```

Se abre en http://localhost:5173.

Para detener todo: `./stop-all.sh` y `docker compose down` en `backend/`, y cerrar Vite.

## Usuarios de prueba

El backend los crea la primera vez que arranca:

- Administrador: `admin@artcrate.cl` / `Admin123`
- Cliente: `cliente@artcrate.cl` / `Cliente123`
- Vendedor (solo lectura de productos y pedidos): `vendedor@artcrate.cl` / `Vendedor123`

## Reportes de pruebas

Reportes HTML generados con las pruebas del proyecto. Para verlos hay que clonar el repositorio (o descargarlo) y abrir el archivo en el navegador; en GitHub solo se muestra el código.

- Frontend, cobertura (Vitest): [`reportes/frontend-cobertura/index.html`](reportes/frontend-cobertura/index.html)
- Backend, resultados por servicio (Surefire): [usuarios](reportes/backend/usuarios.html), [catálogo](reportes/backend/catalogo.html), [inventario](reportes/backend/inventario.html), [carrito](reportes/backend/carrito.html), [pedidos](reportes/backend/pedidos.html), [pagos](reportes/backend/pagos.html), [gateway](reportes/backend/gateway.html)

Para regenerarlos: `npm run test:html` en `frontend/` (el reporte queda en `coverage/`) y `mvn test org.apache.maven.plugins:maven-surefire-report-plugin:3.5.2:report` en `backend/` (uno por servicio, en `target/reports/`).

## Más información

- [`backend/README.md`](backend/README.md): servicios, puertos, endpoints y datos de ejemplo.
- [`backend/docs/`](backend/docs): arquitectura y modelo de datos.
- [`frontend/README.md`](frontend/README.md): páginas, estructura del código y limitaciones.

## Autor

[@Molinum](https://github.com/Molinum)
