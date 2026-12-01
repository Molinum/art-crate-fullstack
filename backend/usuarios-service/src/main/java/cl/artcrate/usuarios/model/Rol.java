package cl.artcrate.usuarios.model;

/** Tipo de usuario del sistema. */
public enum Rol {
    CLIENTE,
    VENDEDOR, // solo lectura: ve la lista y el detalle de productos y de pedidos
    ADMIN // acceso total: además gestiona catálogo, stock, estados de pedido, usuarios y roles
}
