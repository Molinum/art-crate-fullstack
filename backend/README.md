# ArtCrate Backend

Backend de ArtCrate, una tienda online de insumos de arte. Proyecto del curso Desarrollo Fullstack 2 (Duoc UC).

Está formado por 6 microservicios Spring Boot, un servidor Eureka para el registro de servicios y un API Gateway como único punto de entrada. Cada microservicio tiene su propia base de datos MySQL.

Más detalle del diseño en [docs/arquitectura.md](docs/arquitectura.md).

## Tecnologías

- Java 21
- Spring Boot 3.5.16 (Web, Data JPA, Validation)
- Spring Cloud 2025.0.3 (Eureka, OpenFeign, Gateway)
- MySQL 8.4 (con Docker o instalado en el equipo)
- springdoc-openapi 2.8.17 (Swagger)
- Maven

## Servicios

| Servicio | Puerto | Descripción | Base de datos |
|---|---|---|---|
| gateway-service | 9080 | API Gateway, punto de entrada del front | - |
| eureka-server | 8761 | Registro de servicios | - |
| usuarios-service | 8081 | Registro, login y CRUD de usuarios | usuarios_db |
| catalogo-service | 8082 | Categorías y productos | catalogo_db |
| inventario-service | 8083 | Stock por producto | inventario_db |
| carrito-service | 8084 | Carrito de compras | carrito_db |
| pedidos-service | 8085 | Pedidos y sus estados | pedidos_db |
| pagos-service | 8086 | Pago simulado de pedidos | pagos_db |

El front debe llamar solo al gateway (`http://localhost:9080`), que es el único con CORS configurado. Cada servicio también tiene Swagger en `http://localhost:<puerto>/swagger-ui.html`. Además, el gateway junta los 6 en una sola pantalla: `http://localhost:9080/swagger-ui.html`, con un selector arriba a la derecha para elegir el servicio. Desde ahí, "Try it out" llama por el gateway (cada servicio lo declara en su `config/OpenApiConfig.java`), porque es el único con CORS habilitado.

## Requisitos

- Java 21
- Maven 3.9 o superior
- Una base MySQL o MariaDB: con Docker (`docker compose`) o instalada en el equipo (por ejemplo XAMPP)

## Cómo ejecutar

### 1. Base de datos

Los servicios necesitan las bases `usuarios_db`, `catalogo_db`, `inventario_db`, `carrito_db`, `pedidos_db` y `pagos_db`, y el usuario `artcrate` con clave `artcrate` (solo para desarrollo). Las tablas las crea cada servicio al arrancar. Hay tres formas de tener la base lista; basta con una.

Por defecto los servicios buscan MySQL en el puerto **3307** (el de Docker). Se puede cambiar con las variables de entorno `DB_HOST`, `DB_PORT`, `DB_USER` y `DB_PASSWORD`.

#### Opción A: Docker

```bash
docker compose up -d
docker compose ps        # esperar a que aparezca "healthy"
```

Esto levanta MySQL en