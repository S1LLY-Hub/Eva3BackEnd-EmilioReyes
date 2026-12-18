import {
    Routes,
    Route,
    NavLink,
    Outlet,
    useNavigate
} from "react-router-dom";

import { useState } from "react";
import { useAuth } from "./authcontext";
import { mensajeError } from "./api";

import RutaProtegida from "./rutaprotegida";
import Login from "./pages/login";
import Mantencion from "./pages/mantencion";
import Ventas from "./pages/ventas";
import Reporte from "./pages/reporte";

function Layout() {
    const { usuario, logout } = useAuth();
    const navigate = useNavigate();

    const [error, setError] = useState("");

    async function cerrarSesion() {
        try {
            await logout();
            navigate("/login", { replace: true });
        } catch (err) {
            setError(mensajeError(err));
        }
    }

    return (
        <>
            <header>
                <div>
                    <h2>Botica Central</h2>
                    <span>Sistema de administración</span>
                </div>

                <div className="usuario">
                    <p>Usuario: {usuario.username}</p>

                    <p>
                        Rol: {
                            usuario.is_superuser
                                ? "Superusuario"
                                : usuario.roles.join(", ")
                        }
                    </p>

                    <button onClick={cerrarSesion}>
                        Cerrar sesión
                    </button>
                </div>
            </header>

            <nav>
                <NavLink to="/" end>
                    Inicio
                </NavLink>

                <NavLink to="/laboratorios">
                    Laboratorios
                </NavLink>

                <NavLink to="/clientes">
                    Clientes
                </NavLink>

                <NavLink to="/medicamentos">
                    Medicamentos
                </NavLink>

                <NavLink to="/ventas">
                    Ventas
                </NavLink>

                <NavLink to="/reporte">
                    Reporte
                </NavLink>
            </nav>

            <main>
                {error && (
                    <p className="error">{error}</p>
                )}

                <Outlet />
            </main>
        </>
    );
}

function Inicio() {
    const { usuario } = useAuth();

    return (
        <section>
            <h1>Bienvenido, {usuario.username}</h1>

            <p>
                Seleccione una opción para administrar
                Botica Central.
            </p>

            <div className="menu-inicio">
                <NavLink to="/laboratorios">
                    <h2>Laboratorios</h2>
                    <p>Consultar y administrar laboratorios.</p>
                </NavLink>

                <NavLink to="/clientes">
                    <h2>Clientes</h2>
                    <p>Consultar y registrar clientes.</p>
                </NavLink>

                <NavLink to="/medicamentos">
                    <h2>Medicamentos</h2>
                    <p>Administrar el catálogo y stock.</p>
                </NavLink>

                <NavLink to="/ventas">
                    <h2>Ventas</h2>
                    <p>Registrar ventas y consultar detalles.</p>
                </NavLink>

                <NavLink to="/reporte">
                    <h2>Reportes</h2>
                    <p>Consultar medicamentos por vencer.</p>
                </NavLink>
            </div>
        </section>
    );
}

export default function App() {
    return (
        <Routes>
            <Route
                path="/login"
                element={<Login />}
            />

            <Route element={<RutaProtegida />}>
                <Route element={<Layout />}>
                    <Route
                        index
                        element={<Inicio />}
                    />

                    <Route
                        path="/laboratorios"
                        element={
                            <Mantencion
                                key="laboratorios"
                                entidad="laboratorios"
                            />
                        }
                    />

                    <Route
                        path="/clientes"
                        element={
                            <Mantencion
                                key="clientes"
                                entidad="clientes"
                            />
                        }
                    />

                    <Route
                        path="/medicamentos"
                        element={
                            <Mantencion
                                key="medicamentos"
                                entidad="medicamentos"
                            />
                        }
                    />

                    <Route
                        path="/ventas"
                        element={<Ventas />}
                    />

                    <Route
                        path="/reporte"
                        element={<Reporte />}
                    />
                </Route>
            </Route>

            <Route
                path="*"
                element={<h1>Página no encontrada</h1>}
            />
        </Routes>
    );
}