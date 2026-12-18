import { useEffect, useState } from "react";
import { api, listarTodos, mensajeError } from "../api";
import { useAuth } from "../authcontext";

export default function Ventas() {
    const { usuario } = useAuth();

    const [ventas, setVentas] = useState([]);
    const [clientes, setClientes] = useState([]);
    const [medicamentos, setMedicamentos] = useState([]);
    const [detalle, setDetalle] = useState(null);

    const [cliente, setCliente] = useState("");
    const [receta, setReceta] = useState("");
    const [error, setError] = useState("");
    const [exito, setExito] = useState("");

    const [pagina, setPagina] = useState(1);
    const [totalPaginas, setTotalPaginas] = useState(0);
    const [filtroEstado, setFiltroEstado] = useState("");

    const [lineas, setLineas] = useState([
        { id_medicamento: "", cantidad: 1 }
    ]);

    const administrador =
        usuario.is_superuser ||
        usuario.roles.includes("Administrador");

    const puedeVender =
        administrador ||
        usuario.roles.includes("Vendedor");

    async function cargarVentas() {
        try {
            const datos = await api(
                `/ventas/?page=${pagina}` +
                `&page_size=10&estado=${filtroEstado}`
            );

            setVentas(datos.results);
            setTotalPaginas(datos.total_pages);

        } catch (err) {
            setError(mensajeError(err));
        }
    }

    async function cargarCatalogos() {
        try {
            const [c, m] = await Promise.all([
                listarTodos("/clientes/"),
                listarTodos("/medicamentos/")
            ]);

            setClientes(c);
            setMedicamentos(m);

        } catch (err) {
            setError(mensajeError(err));
        }
    }

    useEffect(() => {
        cargarVentas();
    }, [pagina, filtroEstado]);

    useEffect(() => {
        cargarCatalogos();
    }, []);

    function cambiarLinea(indice, campo, valor) {
        setLineas(actuales =>
            actuales.map((linea, i) =>
                i === indice
                    ? { ...linea, [campo]: valor }
                    : linea
            )
        );
    }

    async function crearVenta(e) {
        e.preventDefault();
        setError("");
        setExito("");

        try {
            const venta = await api("/ventas/", "POST", {
                id_cliente: Number(cliente),
                numero_receta: receta || null,
                detalles: lineas.map(linea => ({
                    id_medicamento:
                        Number(linea.id_medicamento),
                    cantidad: Number(linea.cantidad)
                }))
            });

            setDetalle(venta);
            setCliente("");
            setReceta("");

            setLineas([
                { id_medicamento: "", cantidad: 1 }
            ]);

            setExito("Venta registrada correctamente.");

            await cargarVentas();
            await cargarCatalogos();

        } catch (err) {
            setError(mensajeError(err));
        }
    }

    async function verDetalle(id) {
        setError("");

        try {
            const datos = await api(`/ventas/${id}/`);
            setDetalle(datos);
        } catch (err) {
            setError(mensajeError(err));
        }
    }

    async function cambiarEstado(id, estado) {
        setError("");
        setExito("");

        if (!window.confirm(`¿Cambiar estado a ${estado}?`)) {
            return;
        }

        try {
            const datos = await api(
                `/ventas/${id}/estado/`,
                "POST",
                { estado }
            );

            setDetalle(datos);
            setExito("Estado actualizado correctamente.");

            await cargarVentas();
            await cargarCatalogos();

        } catch (err) {
            setError(mensajeError(err));
        }
    }

    async function eliminarVenta(id) {
        if (!window.confirm("¿Eliminar esta venta?")) {
            return;
        }

        setError("");
        setExito("");

        try {
            await api(`/ventas/${id}/`, "DELETE");

            setDetalle(null);
            setExito("Venta eliminada correctamente.");

            if (ventas.length === 1 && pagina > 1) {
                setPagina(pagina - 1);
            } else {
                await cargarVentas();
            }

            await cargarCatalogos();

        } catch (err) {
            setError(mensajeError(err));
        }
    }

    function moneda(valor) {
        return new Intl.NumberFormat("es-CL", {
            style: "currency",
            currency: "CLP"
        }).format(Number(valor));
    }

    const totalEstimado = lineas.reduce((total, linea) => {
        const medicamento = medicamentos.find(m =>
            m.id_medicamento === Number(linea.id_medicamento)
        );

        return total +
            Number(medicamento?.precio || 0) *
            Number(linea.cantidad || 0);
    }, 0);

    return (
        <section>
            <h1>Administración de ventas</h1>

            {puedeVender && (
                <form onSubmit={crearVenta}>
                    <h2>Nueva venta</h2>

                    <label>Cliente</label>

                    <select
                        value={cliente}
                        onChange={e => setCliente(e.target.value)}
                        required
                    >
                        <option value="">
                            Seleccione cliente
                        </option>

                        {clientes.map(c => (
                            <option
                                key={c.id_cliente}
                                value={c.id_cliente}
                            >
                                {c.rut} - {c.nombre}
                            </option>
                        ))}
                    </select>

                    <label>Número de receta</label>

                    <input
                        type="text"
                        value={receta}
                        onChange={e => setReceta(e.target.value)}
                    />

                    <h3>Medicamentos</h3>

                    {lineas.map((linea, i) => (
                        <div className="linea-venta" key={i}>
                            <select
                                value={linea.id_medicamento}
                                onChange={e =>
                                    cambiarLinea(
                                        i,
                                        "id_medicamento",
                                        e.target.value
                                    )
                                }
                                required
                            >
                                <option value="">
                                    Seleccione medicamento
                                </option>

                                {medicamentos.map(m => (
                                    <option
                                        key={m.id_medicamento}
                                        value={m.id_medicamento}
                                    >
                                        {m.nombre}
                                        {" - "}
                                        Stock: {m.stock}
                                        {" - "}
                                        {moneda(m.precio)}
                                    </option>
                                ))}
                            </select>

                            <input
                                type="number"
                                min="1"
                                value={linea.cantidad}
                                onChange={e =>
                                    cambiarLinea(
                                        i,
                                        "cantidad",
                                        e.target.value
                                    )
                                }
                                required
                            />

                            {lineas.length > 1 && (
                                <button
                                    type="button"
                                    className="peligro"
                                    onClick={() =>
                                        setLineas(
                                            lineas.filter(
                                                (_, n) => n !== i
                                            )
                                        )
                                    }
                                >
                                    Quitar
                                </button>
                            )}
                        </div>
                    ))}

                    <button
                        type="button"
                        onClick={() =>
                            setLineas([
                                ...lineas,
                                {
                                    id_medicamento: "",
                                    cantidad: 1
                                }
                            ])
                        }
                    >
                        Agregar medicamento
                    </button>

                    <h3>
                        Total estimado: {moneda(totalEstimado)}
                    </h3>

                    <button type="submit">
                        Registrar venta
                    </button>
                </form>
            )}

            {error && (
                <p className="error">{error}</p>
            )}

            {exito && (
                <p className="exito">{exito}</p>
            )}

            <h2>Ventas registradas</h2>

            <label>Filtrar por estado</label>

            <select
                value={filtroEstado}
                onChange={e => {
                    setFiltroEstado(e.target.value);
                    setPagina(1);
                }}
            >
                <option value="">Todos</option>
                <option value="pendiente">Pendientes</option>
                <option value="pagada">Pagadas</option>
                <option value="anulada">Anuladas</option>
            </select>

            <div className="tabla-contenedor">
                <table>
                    <thead>
                        <tr>
                            <th>ID</th>
                            <th>Cliente</th>
                            <th>Fecha</th>
                            <th>Total</th>
                            <th>Estado</th>
                            <th>Acciones</th>
                        </tr>
                    </thead>

                    <tbody>
                        {ventas.map(v => (
                            <tr key={v.id_venta}>
                                <td>{v.id_venta}</td>

                                <td>
                                    {v.cliente?.nombre ?? v.id_cliente}
                                </td>

                                <td>
                                    {new Date(v.fecha)
                                        .toLocaleDateString("es-CL")}
                                </td>

                                <td>{moneda(v.total)}</td>

                                <td>
                                    <span className={`estado ${v.estado}`}>
                                        {v.estado}
                                    </span>
                                </td>

                                <td>
                                    <button onClick={() =>
                                        verDetalle(v.id_venta)
                                    }>
                                        Ver detalle
                                    </button>

                                    {puedeVender &&
                                     v.estado === "pendiente" && (
                                        <button onClick={() =>
                                            cambiarEstado(
                                                v.id_venta,
                                                "pagada"
                                            )
                                        }>
                                            Pagar
                                        </button>
                                    )}

                                    {(
                                        puedeVender &&
                                        v.estado === "pendiente"
                                        ||
                                        administrador &&
                                        v.estado === "pagada"
                                    ) && (
                                        <button
                                            className="peligro"
                                            onClick={() =>
                                                cambiarEstado(
                                                    v.id_venta,
                                                    "anulada"
                                                )
                                            }
                                        >
                                            Anular
                                        </button>
                                    )}

                                    {administrador &&
                                     v.estado !== "pagada" && (
                                        <button
                                            className="peligro"
                                            onClick={() =>
                                                eliminarVenta(v.id_venta)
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

            {detalle && (
                <div className="panel">
                    <h2>Detalle de venta #{detalle.id_venta}</h2>

                    <p>
                        Cliente: {detalle.cliente?.nombre}
                    </p>

                    <p>
                        Fecha: {new Date(detalle.fecha)
                            .toLocaleString("es-CL")}
                    </p>

                    <p>
                        Receta: {detalle.numero_receta || "Sin receta"}
                    </p>

                    <p>Estado: {detalle.estado}</p>

                    <p>Total: {moneda(detalle.total)}</p>

                    <div className="tabla-contenedor">
                        <table>
                            <thead>
                                <tr>
                                    <th>Medicamento</th>
                                    <th>Cantidad</th>
                                    <th>Precio unitario</th>
                                    <th>Subtotal</th>
                                </tr>
                            </thead>

                            <tbody>
                                {detalle.detalles.map((d, i) => (
                                    <tr key={i}>
                                        <td>
                                            {d.medicamento?.nombre
                                                ?? d.id_medicamento}
                                        </td>

                                        <td>{d.cantidad}</td>

                                        <td>
                                            {moneda(d.precio_unitario)}
                                        </td>

                                        <td>
                                            {moneda(d.subtotal)}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>

                    <button
                        className="secundario"
                        onClick={() => setDetalle(null)}
                    >
                        Cerrar detalle
                    </button>
                </div>
            )}
        </section>
    );
}