package cl.artcrate.usuarios.controller;

import cl.artcrate.usuarios.dto.ActualizarUsuarioRequest;
import cl.artcrate.usuarios.dto.LoginRequest;
import cl.artcrate.usuarios.dto.LoginResponse;
import cl.artcrate.usuarios.dto.RegistroRequest;
import cl.artcrate.usuarios.dto.UsuarioResponse;
import cl.artcrate.usuarios.seguridad.FiltroJwt;
import cl.artcrate.usuarios.exception.ProhibidoException;
import cl.artcrate.usuarios.service.UsuarioService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/** Endpoints REST de /api/v1/usuarios. El controlador solo recibe la petición y delega en el servicio. */
@RestController
@RequestMapping("/api/v1/usuarios")
@Tag(name = "Usuarios", description = "Registro, login y gestión de usuarios")
public class UsuarioController {

    private final UsuarioService service;

    public UsuarioController(UsuarioService service) {
        this.service = service;
    }

    @Operation(summary = "Registrar un cliente nuevo")
    @PostMapping("/registro")
    @ResponseStatus(HttpStatus.CREATED) // 201
    public UsuarioResponse registro(@Valid @RequestBody RegistroRequest datos) {
        return service.registrar(datos);
    }

    @Operation(summary = "Iniciar sesión", description = "Devuelve el token JWT: se envía como 'Authorization: Bearer <token>'.")
    @PostMapping("/login")
    public LoginResponse login(@Valid @RequestBody LoginRequest datos) {
        return service.login(datos);
    }

    @Operation(summary = "Renovar el token JWT",
            description = "Con un token vigente (Authorization: Bearer) devuelve uno nuevo con el rol actual del usuario. "
                    + "Un token vencido no se puede renovar: hay que iniciar sesión de nuevo.")
    @PostMapping("/renovar")
    public LoginResponse renovar(HttpServletRequest req) {
        // quién renueva sale del token, nunca del cuerpo de la petición; los servicios (rol SERVICIO) no tienen sesión de usuario
        if ("SERVICIO".equals(req.getAttribute(FiltroJwt.ATRIBUTO_ROL))) {
            throw new ProhibidoException("Solo un usuario con sesión puede renovar su token");
        }
        return service.renovar(Long.valueOf((String) req.getAttribute(FiltroJwt.ATRIBUTO_USUARIO)));
    }

    @Operation(summary = "Listar todos los usuarios")
    @GetMapping
    public List<UsuarioResponse> listar() {
        return service.listar();
    }

    @Operation(summary = "Obtener un usuario por id")
    @GetMapping("/{id}")
    public UsuarioResponse obtener(@PathVariable Long id) {
        return service.obtener(id);
    }

    @Operation(summary = "Actualizar los datos de un usuario")
    @PutMapping("/{id}")
    public UsuarioResponse actualizar(@PathVariable Long id, @Valid @RequestBody ActualizarUsuarioRequest datos,
                                      HttpServletRequest req) {
        // quién pide el cambio sale del token, nunca del cuerpo de la petición
        Long solicitante = Long.valueOf((String) req.getAttribute(FiltroJwt.ATRIBUTO_USUARIO));
        return service.actualizar(id, datos, solicitante);
    }

    @Operation(summary = "Eliminar un usuario (no permitido)",
            description = "Siempre responde 409: los usuarios no se eliminan, se desactivan con PUT (activo = false).")
    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT) // 204
    public void eliminar(@PathVariable Long id) {
        service.eliminar(id);
    }
}
