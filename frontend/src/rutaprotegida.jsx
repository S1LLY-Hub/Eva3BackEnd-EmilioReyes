import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "./authcontext";

export default function RutaProtegida() {
    const { usuario, cargando } = useAuth();

    if (cargando) {
        return <p>Verificando sesión...</p>;
    }

    if (!usuario) {
        return <Navigate to="/login" replace />;
    }

    return <Outlet />;
}