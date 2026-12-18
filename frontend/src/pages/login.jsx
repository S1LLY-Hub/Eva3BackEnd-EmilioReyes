import { useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { useAuth } from "../authcontext";
import { mensajeError } from "../api";

export default function Login() {
    const [username, setUsername] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState("");
    const [enviando, setEnviando] = useState(false);

    const { login, usuario, cargando } = useAuth();
    const navigate = useNavigate();

    async function iniciarSesion(e) {
        e.preventDefault();
        setError("");
        setEnviando(true);

        try {
            await login(username, password);
            navigate("/");
        } catch (err) {
            setError(mensajeError(err));
        } finally {
            setEnviando(false);
        }
    }

    if (cargando) {
        return <p>Cargando...</p>;
    }

    if (usuario) {
        return <Navigate to="/" replace />;
    }

    return (
        <div className="login">
            <h1>Botica Central</h1>
            <p>Sistema de administración de farmacia</p>

            <form onSubmit={iniciarSesion}>
                <label>Usuario</label>

                <input
                    type="text"
                    value={username}
                    onChange={e =>
                        setUsername(e.target.value)
                    }
                    autoComplete="username"
                    required
                />

                <label>Contraseña</label>

                <input
                    type="password"
                    value={password}
                    onChange={e =>
                        setPassword(e.target.value)
                    }
                    autoComplete="current-password"
                    required
                />

                {error && (
                    <p className="error">{error}</p>
                )}

                <button disabled={enviando}>
                    {enviando
                        ? "Iniciando sesión..."
                        : "Iniciar sesión"}
                </button>
            </form>
        </div>
    );
}