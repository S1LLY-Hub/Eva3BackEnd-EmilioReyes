import { useEffect, useState } from "react";
import { api, listarTodos, mensajeError } from "../api";
import { useAuth } from "../authcontext";

const configuraciones = {
    laboratorios: {
        id: "id_laboratorio",
        campos: {
            nombre: "text",
            pais: "text"
        }
    },
    clientes: {
        id: "id_cliente",
        campos: {
            rut: "text",
            nombre: "text",
            email: "email",
            telefono: "text"
        }
    },
    medicamentos: {
        id: "id_medicamento",
        campos: {
            id_laboratorio: "select",
            codigo: "text",
            nombre: "text",
            descripcion: "text",
            precio: "number",
            stock: "number",
            requiere_receta: "checkbox",
            fecha_vencimiento: "date"
        }
    }
};

export default function Mantencion({ entidad }) {
    const { usuario } = useAuth();

    const config = configuraciones[entidad];

    const [registros, setRegistros] = useState([]);
    const [laboratorios, setLaboratorios] = useState([]);
    const [formulario, setFormulario] = useState({});
    const [editando, setEditando] = useState(null);
    const [error, setError] = useState("");
    const [exito, setExito] = useState("");
    const [busqueda, setBusqueda] = useState("");
    const [pagina, setPagina] = useState(1);
    const [totalPaginas, setTotalPaginas] = useState(0);
    const [total, setTotal] = useState(0);

    const administrador =
        usuario.is_superuser ||
        usuario.roles.includes("Administrador");

    const puedeEditar =
        administrador ||
        (
            entidad === "clientes" &&
            usuario.roles.includes("Vendedor")
        );

    async function cargar() {
        try {
            const datos = await api(
                `/${entidad}/?page=${pagina}` +
                `&page_size=10&search=${encodeURIComponent(busqueda)}`
            );

            setRegistros(datos.results);
            setTotalPaginas(datos.total_pages);
            setTotal(datos.count);
        } catch (err) {
            setError(mensajeError(err));
        }
    }

    useEffect(() => {
        cargar();
    }, [entidad, pagina, busqueda]);

    useEffect(() => {
        if (entidad === "medicamentos") {
            listarTodos("/laboratorios/")
                .then(setLaboratorios)
                .catch(err =>
                    setError(mensajeError(err))
                );
        }
    }, [entidad]);

    function limpiar() {
        setFormulario({});
        setEditando(null);
    }

    async function guardar(e) {
        e.preventDefault();
        setError("");
        setExito("");

        const datos = { ...formulario };

        if (entidad === "medicamentos") {
            datos.id_laboratorio =
                Number(datos.id_laboratorio);

            datos.stock = Number(datos.stock || 0);

            datos.requiere_receta =
                Boolean(datos.requiere_receta);
        }

        try {
            if (editando !== null) {
                await api(
                    `/${entidad}/${editando}/`,
                    "PUT",
                    datos
                );

                setExito("Registro actualizado correctamente.");
            } else {
                await api(
                    `/${entidad}/`,
                    "POST",
                    datos
                );

                setExito("Registro creado correctamente.");
            }

            limpiar();
            await cargar();

        } catch (err) {
            setError(mensajeError(err));
        }
    }

    function editar(registro) {
        setEditando(registro[config.id]);
        setError("");
        setExito("");

        setFormulario(
            Object.fromEntries(
                Object.keys(config.campos).map(campo => [
                    campo,
                    registro[campo]
                ])
            )
        );
    }

    async function eliminar(id) {
        if (!window.confirm("¿Desea eliminar este registro?")) {
            return;
        }

        setError("");
        setExito("");

        try {
            await api(
                `/${entidad}/${id}/`,
                "DELETE"
            );

            if (editando === id) {
                limpiar();
            }

            setExito("Registro eliminado correctamente.");

            if (registros.length === 1 && pagina > 1) {
                setPagina(pagina - 1);
            } else {
                await cargar();
            }

        } catch (err) {
            setError(mensajeError(err));
        }
    }

    function cambiarCampo(campo, valor) {
        setFormulario(anterior => ({
            ...anterior,
            [campo]: valor
        }));
    }

    return (
        <section>
            <h1>Mantención de {entidad}</h1>

            {puedeEditar && (
                <form onSubmit={guardar}>
                    <h2>
                        {editando !== null
                            ? "Editar registro"
                            : "Nuevo registro"}
                    </h2>

                    {Object.entries(config.campos).map(
                        ([campo, tipo]) => (
                            <label key={campo}>
                                {campo.replaceAll("_", " ")}

                                {tipo === "select" ? (
                                    <select
                                        value={formulario[campo] ?? ""}
                                        onChange={e =>
                                            cambiarCampo(
                                                campo,
                                                e.target.value
                                            )
                                        }
                                        required
                                    >
                                        <option value="">
                                            Seleccione laboratorio
                                        </option>

                                        {laboratorios.map(l => (
                                            <option
                                                key={l.id_laboratorio}
                                                value={l.id_laboratorio}
                                            >
                                                {l.nombre}
                                            </option>
                                        ))}
                                    </select>
                                ) : tipo === "checkbox" ? (
                                    <input
                                        type="checkbox"
                                        checked={
                                            !!formulario[campo]
                                        }
                                        onChange={e =>
                                            cambiarCampo(
                                                campo,
                                                e.target.checked
                                            )
                                        }
                                    />
                                ) : (
                                    <input
                                        type={tipo}
                                        value={
                                            formulario[campo] ?? ""
                                        }
                                        step={
                                            campo === "precio"
                                                ? "0.01"
                                                : undefined
                                        }
                                        min={
                                            tipo === "number"
                                                ? "0"
                                                : undefined
                                        }
                                        required={
                                            ![
                                                "email",
                                                "telefono",
                                                "descripcion",
                                                "stock"
                                            ].includes(campo)
                                        }
                                        onChange={e =>
                                            cambiarCampo(
                                                campo,
                                                e.target.value
                                            )
                                        }
                                    />
                                )}
                            </label>
                        )
                    )}

                    <div>
                        <button type="submit">
                            {editando !== null
                                ? "Actualizar"
                                : "Crear"}
                        </button>

                        <button
                            type="button"
                            className="secundario"
                            onClick={limpiar}
                        >
                            Cancelar
                        </button>
                    </div>
                </form>
            )}

            {error && (
                <p className="error">{error}</p>
            )}

            {exito && (
                <p className="exito">{exito}</p>
            )}

            <input
                type="search"
                placeholder={`Buscar ${entidad}...`}
                value={busqueda}
                onChange={e => {
                    setBusqueda(e.target.value);
                    setPagina(1);
                }}
            />

            <p>Total de registros: {total}</p>

            <div className="tabla-contenedor">
                <table>
                    <thead>
                        <tr>
                            <th>ID</th>

                            {Object.keys(config.campos).map(c => (
                                <th key={c}>
                                    {c.replaceAll("_", " ")}
                                </th>
                            ))}

                            <th>Acciones</th>
                        </tr>
                    </thead>

                    <tbody>
                        {registros.map(registro => (
                            <tr key={registro[config.id]}>
                                <td>
                                    {registro[config.id]}
                                </td>

                                {Object.keys(config.campos).map(c => (
                                    <td key={c}>
                                        {c === "id_laboratorio"
                                            ? registro.laboratorio?.nombre
                                                ?? registro[c]
                                            : typeof registro[c] === "boolean"
                                                ? registro[c] ? "Sí" : "No"
                                                : String(registro[c] ?? "")}
                                    </td>
                                ))}

                                <td>
                                    {puedeEditar && (
                                        <button
                                            onClick={() =>
                                                editar(registro)
                                            }
                                        >
                                            Editar
                                        </button>
                                    )}

                                    {administrador && (
                                        <button
                                            className="peligro"
                                            onClick={() =>
                                                eliminar(
                                                    registro[config.id]
                                                )
                                            }
                                        >
                                            Eliminar
                                        </button>
                                    )}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            {registros.length === 0 && (
                <p>No se encontraron registros.</p>
            )}

            <div className="paginacion">
                <button
                    disabled={pagina <= 1}
                    onClick={() => setPagina(pagina - 1)}
                >
                    Anterior
                </button>

                <span>
                    Página {pagina} de {Math.max(totalPaginas, 1)}
                </span>

                <button
                    disabled={pagina >= totalPaginas}
                    onClick={() => setPagina(pagina + 1)}
                >
                    Siguiente
                </button>
            </div>
        </section>
    );
}