package cl.artcrate.pedidos.controller;

import cl.artcrate.pedidos.dto.CambiarEstadoRequest;
import cl.artcrate.pedidos.dto.CrearPedidoRequest;
import cl.artcrate.pedidos.dto.PedidoResponse;
import cl.artcrate.pedidos.exception.ProhibidoException;
import cl.artcrate.pedidos.seguridad.FiltroJwt;
import cl.artcrate.pedidos.service.PedidoService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/** Endpoints REST de /api/v1/pedidos. */
@RestController
@RequestMapping("/api/v1/pedidos")
@Tag(name = "Pedidos", description = "Pedidos de compra y sus estados")
public class PedidoController {

    private final PedidoService service;

    public PedidoController(PedidoService service) {
        this.service = service;
    }

    @Operation(summary = "Crear un pedido a partir del carrito")
    @PostMapping
    @ResponseStatus(HttpStatus.CREATED) // 201
    public PedidoResponse crear(@Valid @RequestBody CrearPedidoRequest datos, HttpServletRequest req) {
        exigirPropio(req, datos.usuarioId());
        return service.crear(datos);
    }

    @Operation(summary = "Listar todos los pedidos")
    @GetMapping
    public List<PedidoResponse> listar() {
        return service.listar();
    }

    @Operation(summary = "Obtener un pedido por id")
    @GetMapping("/{id}")
    public PedidoResponse obtener(@PathVariable Long id, HttpServletRequest req) {
        PedidoResponse pedido = service.obtener(id);
        if (!"VENDEDOR".equals(req.getAttribute(FiltroJwt.ATRIBUTO_ROL))) {
            exigirPropio(req, pedido.usuarioId());
        }
        return pedido;
    }

    @Operation(summary = "Listar los pedidos de un usuario")
    @GetMapping("/usuario/{usuarioId}")
    public List<PedidoResponse> listarPorUsuario(@PathVariable Long usuarioId) {
        return service.listarPorUsuario(usuarioId);
    }

    @Operation(summary = "Cambiar el estado de un pedido")
    @PatchMapping("/{id}/estado")
    public PedidoResponse cambiarEstado(@PathVariable Long id, @Valid @RequestBody CambiarEstadoRequest datos) {
        return service.cambiarEstado(id, datos.estado());
    }

    /** Un cliente solo puede crear y ver SUS pedidos; el administrador y los servicios internos pueden con cualquiera. */
    private void exigirPropio(HttpServletRequest req, Long usuarioId) {
        String rol = (String) req.getAttribute(FiltroJwt.ATRIBUTO_ROL);
        boolean privilegiado = "ADMIN".equals(rol) || "SERVICIO".equals(rol);
        if (!privilegiado && !String.valueOf(usuarioId).equals(req.getAttribute(FiltroJwt.ATRIBUTO_USUARIO))) {
            throw new ProhibidoException("No tienes permiso para acceder a este pedido");
        }
    }
}
