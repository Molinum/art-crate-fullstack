# ArtCrate Backend

Backend de ArtCrate, una tienda online de insumos de arte. Proyecto del curso Desarrollo Fullstack 2 (Duoc UC).

Está formado por 6 microservicios Spring Boot, un servidor Eureka para el registro de servicios y un API Gateway como único punto de entrada. Cada microservicio tiene su propia base de datos MySQL.

Más detalle del diseño en [docs/arquitectura.md](docs/arquitectura.md).

## Tecnologías

- Java 21
- Spring Boot 3.5.16 (Web, Data JPA, Validation)
- Spring Cloud 2025.0.3 (Eureka, OpenFeign, Gateway)
- MySQL 8.4 con Docker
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
- Docker con `docker compose`

## Cómo ejecutar

### 1. Base de datos

```bash
docker compose up -d
docker compose ps        # esperar a que aparezca "healthy"
```

Esto levanta MySQL en el puerto 3307 (el 3306 queda libre por si ya tienes un MySQL local) y crea las bases `usuarios_db`, `catalogo_db`, `inventario_db`, `carrito_db`, `pedidos_db` y `pagos_db`. Las tablas las crea cada servicio al arrancar.

El usuario de la base es `artcrate` con clave `artcrate` (solo para desarrollo). Se puede cambiar con las variables de entorno `DB_HOST`, `DB_PORT`, `DB_USER` y `DB_PASSWORD`.

Para borrar los datos y empezar de cero: `docker compose down -v`.

### 2. Servicios

Con MySQL arriba, compilar y levantar todo:

```bash
mvn clean package
```

- Windows: `run-all.bat`
- Linux, macOS o Git Bash: `./run-all.sh` (se detiene con `./stop-all.sh`)

Los scripts arrancan Eureka, luego los 6 servicios y al final el gateway. El panel de Eureka (`http://localhost:8761`) debe mostrar los 7 servicios en estado `UP`.

`run-all.sh` guarda los logs en `logs/<servicio>.log`. Las pausas y la memoria se pueden ajustar con variables de entorno, por ejemplo `ESPERA_ENTRE=5 JAVA_OPTS="-Xmx256m" ./run-all.sh`.

Para levantar un servicio por separado, entrar a su carpeta y ejecutar `mvn spring-boot:run` (primero Eureka y al final el gateway).

## Datos de ejemplo

Se cargan la primera vez que arranca cada servicio, si las tablas están vacías.

- Usuarios: `admin@artcrate.cl` / `Admin123` (ADMIN), `cliente@artcrate.cl` / `Cliente123` (CLIENTE, id 2) y `vendedor@artcrate.cl` / `Vendedor123` (VENDEDOR). Si la base viene de una versión anterior, el antiguo ENCARGADO se convierte en VENDEDOR al arrancar.

## Roles

| Puede | CLIENTE | VENDEDOR | ADMIN |
|---|---|---|---|
| Ver el catálogo (público, sin sesión) | sí | sí | sí |
| Comprar y ver sus propios carrito, pedidos y pagos | sí | sí | sí |
| Ver la lista y el detalle de productos y de pedidos (de todos) | no | sí (solo lectura) | sí |
| Crear, editar o desactivar productos, categorías y stock | no | no | sí |
| Cambiar el estado de un pedido | no | no | sí |
| Ver usuarios | no | sí (solo lectura) | sí |
| Cambiar roles y desactivar usuarios (nunca la propia cuenta) | no | no | sí |

## Seguridad (JWT)

- **Login:** `POST /api/v1/usuarios/login` valida el correo y la contraseña (guardada con BCrypt) y devuelve un token JWT firmado (HS256) junto con el usuario. Si falla el correo o la clave, el mensaje es el mismo para no revelar cuál fue.
- **Contenido del token:** `sub` (id del usuario), `rol`, `correo`, `iat` y `exp` (vence a las 8 horas). La clave de firma es `artcrate.jwt.secret` (variable de entorno `JWT_SECRET` en producción, mínimo 32 caracteres) y es la misma en el gateway y en todos los servicios.
- **Uso:** el front envía `Authorization: Bearer <token>` en cada llamada.
- **Renovación:** `POST /api/v1/usuarios/renovar` con un token vigente devuelve uno nuevo. El rol y el estado se leen de la base de datos, no del token viejo: si el usuario fue desactivado o le cambiaron el rol, no se renueva. Un token vencido no se puede renovar (hay que iniciar sesión de nuevo).
- **Dos controles:** el gateway valida el token y los permisos antes de enrutar, y cada servicio vuelve a validarlo (defensa en profundidad), así que un servicio tampoco acepta peticiones directas sin permiso. El usuario y el rol salen solo del token.
- **Entre servicios:** cuando un servicio llama a otro (Feign), envía un token propio de 5 minutos con rol `SERVICIO`.
- **Rutas públicas:** login, registro, lectura del catálogo y del stock, y Swagger. Todo lo demás exige sesión.
- **Respuestas:** `401` si falta el token o es inválido o está vencido; `403` si el token es válido pero el rol no tiene permiso; los clientes solo pueden ver sus propios datos (`/carritos/{id}`, `/pedidos/usuario/{id}`).

- Catálogo: 5 categorías y 48 productos (ids 1 a 48), con precios en CLP y ficha técnica (marca, formato y contenido). Los 22 que tienen foto quedan activos y el resto desactivado. Si la base es de una versión anterior, al arrancar se actualiza.
- Inventario: stock para los productos 1 a 48.

## Endpoints

Todas las rutas llevan la versión de la API (`/api/v1/...`) y se llaman a través del gateway (`http://localhost:9080`). Salvo las públicas, exigen `Authorization: Bearer <token>`.

### Usuarios

| Método | Ruta | Descripción |
|---|---|---|
| POST | `/api/v1/usuarios/registro` | Registrar cliente |
| POST | `/api/v1/usuarios/login` | Iniciar sesión (devuelve el token JWT) |
| POST | `/api/v1/usuarios/renovar` | Renovar el token JWT (requiere un token vigente) |
| GET | `/api/v1/usuarios` | Listar usuarios |
| GET, PUT, DELETE | `/api/v1/usuarios/{id}` | Obtener, actualizar o eliminar |

### Catálogo

| Método | Ruta | Descripción |
|---|---|---|
| GET, POST | `/api/v1/categorias` | Listar o crear categorías |
| GET, PUT, DELETE | `/api/v1/categorias/{id}` | Obtener, actualizar o eliminar |
| GET | `/api/v1/productos?categoriaId=&q=` | Listar productos (filtros opcionales) |
| POST | `/api/v1/productos` | Crear producto |
| GET, PUT, DELETE | `/api/v1/productos/{id}` | Obtener, actualizar (también para desactivar) o eliminar. El DELETE siempre responde 409: los productos no se eliminan para conservar el historial de pedidos |

### Inventario

| Método | Ruta | Descripción |
|---|---|---|
| GET | `/api/v1/inventario` | Stock de todos los productos |
| GET, PUT | `/api/v1/inventario/{productoId}` | Ver o fijar el stock |
| POST | `/api/v1/inventario/descontar` | Descontar una lista de productos (todo o nada) |
| POST | `/api/v1/inventario/reponer` | Reponer stock |

### Carrito

| Método | Ruta | Descripción |
|---|---|---|
| GET | `/api/v1/carritos/{usuarioId}` | Ver el carrito |
| POST | `/api/v1/carritos/{usuarioId}/items` | Agregar un producto |
| PUT | `/api/v1/carritos/{usuarioId}/items/{productoId}` | Cambiar la cantidad |
| DELETE | `/api/v1/carritos/{usuarioId}/items/{productoId}` | Quitar un producto |
| DELETE | `/api/v1/carritos/{usuarioId}` | Vaciar el carrito |

### Pedidos

| Método | Ruta | Descripción |
|---|---|---|
| POST | `/api/v1/pedidos` | Crear pedido desde el carrito |
| GET | `/api/v1/pedidos` | Listar pedidos |
| GET | `/api/v1/pedidos/{id}` | Ver un pedido |
| GET | `/api/v1/pedidos/usuario/{usuarioId}` | Pedidos de un usuario |
| PATCH | `/api/v1/pedidos/{id}/estado` | Cambiar el estado |

### Pagos

| Método | Ruta | Descripción |
|---|---|---|
| POST | `/api/v1/pagos` | Pagar un pedido (`TARJETA` o `TRANSFERENCIA`) |
| GET | `/api/v1/pagos/{id}` | Ver un pago |
| GET | `/api/v1/pagos/pedido/{pedidoId}` | Pagos de un pedido |

La colección de Postman está en `postman/collections/ArtCrate - API de microservicios/` (formato YAML de Postman). La carpeta "0 - Flujo de compra" recorre una compra completa.

## Reglas principales

- Los precios están en CLP, como números enteros.
- El carrito no permite superar el stock ni agregar productos inexistentes o inactivos.
- El stock se descuenta al crear el pedido, no al agregar al carrito.
- Estados del pedido: `PENDIENTE_PAGO`, `PAGADO`, `ENVIADO`, `ENTREGADO` y `CANCELADO` (solo desde `PENDIENTE_PAGO`, repone el stock).
- Solo se puede pagar un pedido en `PENDIENTE_PAGO`. El pago es simulado: con tarjeta puede ser aprobado o rechazado según la tarjeta de prueba (un pago rechazado no cambia el pedido, que sigue en `PENDIENTE_PAGO`); la transferencia se aprueba.
- Los productos y los usuarios no se eliminan para conservar el historial de pedidos: se desactivan (`activo = false`) y su `DELETE` responde 409.

## Errores

Todos los servicios y el gateway responden los errores con el mismo formato:

```json
{ "timestamp": "2026-10-07T23:47:09.944", "status": 409, "error": "Conflict", "message": "Stock insuficiente para el producto 3" }
```

Códigos usados: 201 al crear, 204 al borrar, 400 datos inválidos, 401 sin sesión, token inválido o login incorrecto, 403 sin permiso, 404 no existe, 409 conflicto y 503 cuando un servicio no está disponible.

## Pruebas

Pruebas unitarias con JUnit 5 y Mockito (lógica de negocio de cada servicio y filtros de seguridad JWT del gateway y de los servicios):

```bash
mvn test
```

Para ver la cobertura con Jacoco, sin modificar los `pom.xml`:

```bash
mvn org.jacoco:jacoco-maven-plugin:0.8.12:prepare-agent test org.jacoco:jacoco-maven-plugin:0.8.12:report
# informe de cada módulo: <servicio>/target/site/jacoco/index.html
```

## Estructura del repositorio

```
artcrate-backend/
├── pom.xml                  # agregador de los módulos
├── docker-compose.yml       # MySQL
├── docker/mysql-init/       # script que crea las bases
├── run-all.bat / run-all.sh / stop-all.sh
├── docs/                    # arquitectura y colección Postman
├── eureka-server/
├── gateway-service/
└── usuarios-service, catalogo-service, inventario-service,
    carrito-service, pedidos-service, pagos-service
```

## Pruebas unitarias

JUnit 5 + Mockito, sin base de datos ni servicios levantados (los repositorios y clientes se simulan):

```
mvn test                       # todos los servicios
mvn test -pl pagos-service     # solo uno
```

| Servicio | Qué se prueba |
|---|---|
| usuarios | registro (rol CLIENTE, solo se guarda el hash BCrypt), login, usuarios desactivados, que no se elimine un usuario, generación del JWT |
| catalogo | que no se eliminen productos, categorías con productos y nombres duplicados |
| carrito | agregar (datos del catálogo, sumar cantidades, nunca superar el stock, producto desactivado), cambiar cantidad, quitar, vaciar y total calculado |
| inventario | descontar todo o nada, agrupar repetidos, reponer, validaciones |
| pedidos | crear pedido (total recalculado, deshacer si algo falla), flujo de estados, cancelar repone stock |
| pagos | tarjetas de prueba (0002, 9995, 0069), pedido no pendiente, pagos de otro usuario, deshacer el pago |
| gateway y todos los servicios | `FiltroJwt`: quién puede llamar a cada ruta según su rol, token vencido, falso o mal formado |

## Notas

- No hay seguridad (JWT ni roles) ni pruebas automáticas; las pruebas se hicieron a mano con Postman y curl.
- Los servicios se registran en Eureka como `localhost`, así que las llamadas entre servicios no dependen del nombre del equipo.
- Los tiempos de Eureka están acortados para desarrollo. En producción conviene volver a los valores por defecto.
