package cl.artcrate.gateway;

import static org.junit.jupiter.api.Assertions.assertEquals;

import com.fasterxml.jackson.databind.ObjectMapper;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.Date;
import java.util.concurrent.atomic.AtomicBoolean;
import javax.crypto.SecretKey;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.springframework.http.HttpMethod;
import org.springframework.mock.http.server.reactive.MockServerHttpRequest;
import org.springframework.mock.web.server.MockServerWebExchange;
import reactor.core.publisher.Mono;

/** Reglas del gateway: lo primero que ve cada petición antes de llegar a un servicio. */
class FiltroJwtTest {

    private static final String SECRETO = "artcrate-clave-jwt-solo-para-desarrollo-2026";
    private final FiltroJwt filtro = new FiltroJwt(SECRETO, new ObjectMapper());

    private static String token(String secreto, String id, String rol, Instant vence) {
        SecretKey clave = Keys.hmacShaKeyFor(secreto.getBytes(StandardCharsets.UTF_8));
        return Jwts.builder().subject(id).claim("rol", rol)
                .issuedAt(Date.from(Instant.now().minusSeconds(10))).expiration(Date.from(vence))
                .signWith(clave).compact();
    }

    private static String valido(String id, String rol) {
        return token(SECRETO, id, rol, Instant.now().plusSeconds(600));
    }

    /** 200 si la petición pasó hacia el servicio; si no, el código con que la rechazó el gateway. */
    private int llamar(String metodo, String ruta, String tk) {
        var builder = MockServerHttpRequest.method(HttpMethod.valueOf(metodo), ruta);
        if (tk != null) builder.header("Authorization", "Bearer " + tk);
        MockServerWebExchange exchange = MockServerWebExchange.from(builder);
        AtomicBoolean paso = new AtomicBoolean(false);
        filtro.filter(exchange, e -> { paso.set(true); return Mono.empty(); }).block();
        return paso.get() ? 200 : exchange.getResponse().getStatusCode().value();
    }

    @ParameterizedTest(name = "{0}: {1} {2} como {3} -> {4}")
    @CsvSource(delimiter = '|', value = {
        "login es público                 | POST    | /api/v1/usuarios/login       | -          | 200",
        "registro es público              | POST    | /api/v1/usuarios/registro    | -          | 200",
        "catálogo es público              | GET     | /api/v1/productos            | -          | 200",
        "categorías son públicas          | GET     | /api/v1/categorias           | -          | 200",
        "stock es público                 | GET     | /api/v1/inventario/3         | -          | 200",
        "swagger es público               | GET     | /docs/usuarios/v3/api-docs| -          | 200",
        "preflight CORS es público        | OPTIONS | /api/v1/pedidos              | -          | 200",
        "listar usuarios sin token        | GET     | /api/v1/usuarios             | -          | 401",
        "cliente no lista usuarios        | GET     | /api/v1/usuarios             | CLIENTE:2  | 403",
        "admin lista usuarios             | GET     | /api/v1/usuarios             | ADMIN:1    | 200",
        "cliente ve su usuario            | GET     | /api/v1/usuarios/2           | CLIENTE:2  | 200",
        "cliente no ve otro usuario       | GET     | /api/v1/usuarios/1           | CLIENTE:2  | 403",
        "cliente no se edita el rol       | PUT     | /api/v1/usuarios/2           | CLIENTE:2  | 403",
        "cliente no crea productos        | POST    | /api/v1/productos            | CLIENTE:2  | 403",
        "admin crea productos             | POST    | /api/v1/productos            | ADMIN:1    | 200",
        "cliente no fija stock            | PUT     | /api/v1/inventario/3         | CLIENTE:2  | 403",
        "cliente no descuenta stock       | POST    | /api/v1/inventario/descontar | CLIENTE:2  | 403",
        "cliente ve su carrito            | GET     | /api/v1/carritos/2           | CLIENTE:2  | 200",
        "cliente no ve carrito ajeno      | GET     | /api/v1/carritos/1           | CLIENTE:2  | 403",
        "cliente no lista pedidos         | GET     | /api/v1/pedidos              | CLIENTE:2  | 403",
        "cliente crea pedido              | POST    | /api/v1/pedidos              | CLIENTE:2  | 200",
        "cliente ve sus pedidos           | GET     | /api/v1/pedidos/usuario/2    | CLIENTE:2  | 200",
        "cliente no ve pedidos ajenos     | GET     | /api/v1/pedidos/usuario/1    | CLIENTE:2  | 403",
        "cliente no cambia estados        | PATCH   | /api/v1/pedidos/5/estado     | CLIENTE:2  | 403",
        "admin cambia estados             | PATCH   | /api/v1/pedidos/5/estado     | ADMIN:1    | 200",
        "cliente paga                     | POST    | /api/v1/pagos                | CLIENTE:2  | 200",
        "pagar sin token                  | POST    | /api/v1/pagos                | -          | 401",
        "vendedor no crea productos       | POST    | /api/v1/productos            | VENDEDOR:3 | 403",
        "vendedor no edita productos      | PUT     | /api/v1/productos/1          | VENDEDOR:3 | 403",
        "vendedor no edita categorías     | PUT     | /api/v1/categorias/1         | VENDEDOR:3 | 403",
        "vendedor no fija stock           | PUT     | /api/v1/inventario/3         | VENDEDOR:3 | 403",
        "vendedor ve productos            | GET     | /api/v1/productos            | VENDEDOR:3 | 200",
        "vendedor lista pedidos           | GET     | /api/v1/pedidos              | VENDEDOR:3 | 200",
        "vendedor ve detalle de un pedido | GET     | /api/v1/pedidos/5            | VENDEDOR:3 | 200",
        "vendedor no cambia estados       | PATCH   | /api/v1/pedidos/5/estado     | VENDEDOR:3 | 403",
        "vendedor consulta usuarios       | GET     | /api/v1/usuarios             | VENDEDOR:3 | 200",
        "vendedor no cambia usuarios      | PUT     | /api/v1/usuarios/2           | VENDEDOR:3 | 403",
        "vendedor no se cambia el rol     | PUT     | /api/v1/usuarios/3           | VENDEDOR:3 | 403",
        "vendedor no ve carritos ajenos   | GET     | /api/v1/carritos/2           | VENDEDOR:3 | 403",
        "vendedor ve su carrito           | GET     | /api/v1/carritos/3           | VENDEDOR:3 | 200",
        "cliente renueva su token         | POST    | /api/v1/usuarios/renovar     | CLIENTE:2  | 200",
        "vendedor renueva su token        | POST    | /api/v1/usuarios/renovar     | VENDEDOR:3 | 200",
        "renovar sin token                | POST    | /api/v1/usuarios/renovar     | -          | 401"
    })
    @DisplayName("permisos por ruta y rol")
    void permisos(String caso, String metodo, String ruta, String quien, int esperado) {
        String tk = "-".equals(quien) ? null : valido(quien.split(":")[1], quien.split(":")[0]);
        assertEquals(esperado, llamar(metodo, ruta, tk), caso);
    }

    @Test
    @DisplayName("token firmado con otra clave -> 401")
    void otraClave() {
        String falso = token("otra-clave-distinta-de-32-caracteres-o-mas!!", "1", "ADMIN", Instant.now().plusSeconds(600));
        assertEquals(401, llamar("GET", "/api/v1/usuarios", falso));
    }

    @Test
    @DisplayName("token vencido -> 401")
    void vencido() {
        assertEquals(401, llamar("GET", "/api/v1/usuarios", token(SECRETO, "1", "ADMIN", Instant.now().minusSeconds(60))));
    }

    @Test
    @DisplayName("token mal formado -> 401")
    void malFormado() {
        assertEquals(401, llamar("GET", "/api/v1/usuarios", "esto.no.es-un-jwt"));
    }

    @Test
    @DisplayName("el rechazo responde JSON con status y message")
    void formatoError() {
        MockServerWebExchange exchange = MockServerWebExchange.from(MockServerHttpRequest.get("/api/v1/usuarios"));
        filtro.filter(exchange, e -> Mono.empty()).block();
        String cuerpo = exchange.getResponse().getBodyAsString().block();
        assertEquals(401, exchange.getResponse().getStatusCode().value());
        assertEquals(true, cuerpo.contains("\"status\":401") && cuerpo.contains("\"message\""), cuerpo);
    }
}
