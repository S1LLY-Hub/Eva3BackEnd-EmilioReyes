import { useEffect, useState } from "react";
import { api, mensajeError } from "../api";

export default function Reporte() {
    const [dias, setDias] = useState(30);
    const [reporte, setReporte] = useState(null);
    const [error, setError] = useState("");
    const [cargando, setCargando] = useState(false);

    async function cargarReporte(cantidadDias) {
        setError("");
        setCargando(true);

        try {
            const datos = await api(
                `/reportes/medicamentos-por-vencer/?dias=${cantidadDias}`
            );

            setReporte(datos);

        } catch (err) {
            setError(mensajeError(err));
            setReporte(null);
        } finally {
            setCargando(false);
        }
    }

    useEffect(() => {
        cargarReporte(30);
    }, []);

    function consultar(e) {
        e.preventDefault();
        cargarReporte(dias);
    }

    return (
        <section>
            <h1>Reporte de medicamentos por vencer</h1>

            <form onSubmit={consultar}>
                <label>
                    Consultar medicamentos que vencen
                    dentro de los próximos días
                </label>

                <input
                    type="number"
                    min="0"
                    max="3650"
                    value={dias}
                    onChange={e => setDias(e.target.value)}
                    required
                />

                <button
                    type="submit"
                    disabled={cargando}
                >
                    {cargando
                        ? "Consultando..."
                        : "Generar reporte"}
                </button>
            </form>

            {error && (
                <p className="error">{error}</p>
            )}

            {reporte && (
                <>
                    <div className="indicadores">
                        <article>
                            <h3>Período consultado</h3>
                            <p>{reporte.dias} días</p>
                        </article>

                        <article>
                            <h3>Medicamentos por vencer</h3>
                            <p>{reporte.total}</p>
                        </article>

                        <article>
                            <h3>Stock total</h3>
                            <p>{reporte.stock_total}</p>
                        </article>
                    </div>

                    <div className="tabla-contenedor">
                        <table>
                            <thead>
                                <tr>
                                    <th>ID</th>
                                    <th>Código</th>
                                    <th>Medicamento</th>
                                    <th>Fecha de vencimiento</th>
                                    <th>Días restantes</th>
                                    <th>Stock</th>
                                </tr>
                            </thead>

                            <tbody>
                                {reporte.medicamentos.map(m => (
                                    <tr key={m.id_medicamento}>
                                        <td>{m.id_medicamento}</td>
                                        <td>{m.codigo}</td>
                                        <td>{m.nombre}</td>
                                        <td>{m.fecha_vencimiento}</td>

                                        <td className={
                                            m.dias_para_vencer <= 7
                                                ? "urgente"
                                                : ""
                                        }>
                                            {m.dias_para_vencer}
                                        </td>

                                        <td>{m.stock}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>

                    {reporte.medicamentos.length === 0 && (
                        <p>
                            No hay medicamentos próximos a vencer
                            dentro del período seleccionado.
                        </p>
                    )}
                </>
            )}
        </section>
    );
}