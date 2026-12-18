const API_URL = "http://localhost:8000/api";

export function obtenerCSRF() {
    const cookie = document.cookie
        .split("; ")
        .find(c => c.startsWith("csrftoken="));

    return cookie
        ? decodeURIComponent(cookie.substring(10))
        : "";
}

export async function api(ruta, metodo = "GET", datos = null) {
    const headers = {
        "Content-Type": "application/json"
    };

    if (!["GET", "HEAD", "OPTIONS"].includes(metodo)) {
        headers["X-CSRFToken"] = obtenerCSRF();
    }

    const respuesta = await fetch(`${API_URL}${ruta}`, {
        method: metodo,
        credentials: "include",
        headers,
        body: datos !== null
            ? JSON.stringify(datos)
            : undefined
    });

    if (respuesta.status === 204) {
        return null;
    }

    const resultado = await respuesta.json().catch(() => ({
        detalle: `Error HTTP ${respuesta.status}`
    }));

    if (!respuesta.ok) {
        const error = new Error(
            resultado.detalle ||
            resultado.detail ||
            "Error en la solicitud"
        );

        error.status = respuesta.status;
        error.campos = resultado.campos || {};

        throw error;
    }

    return resultado;
}

export async function listarTodos(ruta) {
    let pagina = 1;
    let registros = [];

    while (pagina !== null) {
        const datos = await api(
            `${ruta}?page=${pagina}&page_size=100`
        );

        registros = [...registros, ...datos.results];
        pagina = datos.next;
    }

    return registros;
}

export function mensajeError(error) {
    const campos = Object.entries(error.campos || {})
        .map(([campo, mensaje]) =>
            `${campo}: ${JSON.stringify(mensaje)}`
        );

    return [error.message, ...campos].join(" | ");
}