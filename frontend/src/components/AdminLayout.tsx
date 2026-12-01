import { useState } from 'react'
import { Link, NavLink, Navigate, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { useSesion } from '../context/SesionContext'
import { esAdmin as soyAdmin, esPersonal } from '../data/negocio'

// Panel de la tienda: administrador y vendedor. El vendedor es de solo lectura y solo ve productos y pedidos;
// el resto es del administrador. Esto solo oculta pantallas: el backend valida el rol en cada petición
export function AdminLayout() {
  const { usuario, cerrar } = useSesion()
  const navegar = useNavigate()
  const { pathname } = useLocation()
  const [saliendo, setSaliendo] = useState(false) // true mientras el admin cierra sesión y vuelve a la tienda
  const [menuAbierto, setMenuAbierto] = useState(false) // solo se usa en pantallas angostas
  if (!usuario) return saliendo ? null : <Navigate to="/login" replace />
  if (!esPersonal(usuario.rol)) return <Navigate to="/" replace />
  const esAdmin = soyAdmin(usuario.rol)
  // el vendedor solo puede estar en la lista y el detalle de productos y de pedidos (no en /nuevo, categorías, usuarios ni el panel)
  const rutaDeVendedor = /^\/admin\/(productos|pedidos)(\/\d+)?\/?$/.test(pathname)
  if (!esAdmin && !rutaDeVendedor) return <Navigate to="/admin/productos" replace />

  return (
    <>
      <header>
        <nav className="navbar navbar-expand-lg admin-navbar" aria-label="Navegación de administración">
          <div className="container">
            <Link className="navbar-brand" to="/admin">
              <img src="/assets/img/logo-artcrate-claro.svg" alt="ArtCrate, administración" width="180" height="48" />
            </Link>
            <button
              className="navbar-toggler" type="button" data-bs-theme="dark" aria-label="Mostrar u ocultar el menú"
              aria-expanded={menuAbierto} aria-controls="menu-admin" onClick={() => setMenuAbierto(!menuAbierto)}
            >
              <span className="navbar-toggler-icon"></span>
            </button>
            <div id="menu-admin" className={`collapse navbar-collapse ${menuAbierto ? 'show' : ''}`} onClick={() => setMenuAbierto(false)}>
            <ul className="navbar-nav ms-auto">
              {esAdmin && <li className="nav-item"><NavLink className="nav-link" to="/admin" end>Panel</NavLink></li>}
              <li className="nav-item"><NavLink className="nav-link" to="/admin/productos">Productos</NavLink></li>
              {esAdmin && <li className="nav-item"><NavLink className="nav-link" to="/admin/categorias">Categorías</NavLink></li>}
              <li className="nav-item"><NavLink className="nav-link" to="/admin/pedidos">Pedidos</NavLink></li>
              {esAdmin && <li className="nav-item"><NavLink className="nav-link" to="/admin/usuarios">Usuarios</NavLink></li>}
              <li className="nav-item"><Link className="nav-link" to="/">Ver tienda</Link></li>
              <li className="nav-item">
                <button className="nav-link" onClick={() => { setSaliendo(true); navegar('/'); cerrar() }}>Salir ({usuario.nombre})</button>
              </li>
            </ul>
            </div>
          </div>
        </nav>
      </header>
      <main className="container py-5">
        <Outlet />
      </main>
      <footer className="admin-footer text-center small py-3">&copy; 2026 ArtCrate · Administración</footer>
    </>
  )
}
