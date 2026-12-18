import {
    createContext,
    useContext,
    useEffect,
    useState
} from "react";

import { api } from "./api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
    const [usuario, setUsuario] = useState(null);
    const [cargando, setCargando] = useState(true);

    useEffect(() => {
        async function recuperarSesion() {
            try {
                await api("/auth/csrf/");

                const datos = await api("/auth/me/");

                setUsuario(datos);
            } catch {
                setUsuario(null);
            } finally {
                setCargando(false);
            }
        }

        recuperarSesion();
    }, []);

    async function login(username, password) {
        await api("/auth/csrf/");

        const datos = await api("/auth/login/", "POST", {
            username,
            password
        });

        setUsuario(datos);
    }

    async function logout() {
        await api("/auth/logout/", "POST");
        setUsuario(null);
    }

    return (
        <AuthContext.Provider value={{
            usuario,
            cargando,
            login,
            logout
        }}>
            {children}
        </AuthContext.Provider>
    );
}

export function useAuth() {
    return useContext(AuthContext);
}