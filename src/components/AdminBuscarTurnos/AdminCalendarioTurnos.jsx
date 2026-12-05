import React, { useEffect, useState, useCallback } from 'react';
import { apiFetch } from '../../api';
import './AdminCalendarioTurnos.css';

const LIMITE = 10;

const NOMBRES_ESTADO = {
    reservado: 'Reservado',
    completado: 'Completado',
    cancelado: 'Cancelado',
    pendiente_pago: 'Pendiente de pago'
};

function aFechaStr(fecha) {
    return `${fecha.getFullYear()}-${String(fecha.getMonth() + 1).padStart(2, '0')}-${String(fecha.getDate()).padStart(2, '0')}`;
}

function AdminCalendarioTurnos() {
    const hoy = new Date();

    const [diaSeleccionado, setDiaSeleccionado] = useState(aFechaStr(hoy));
    const [turnosDia, setTurnosDia] = useState([]);
    const [cargandoDia, setCargandoDia] = useState(true);
    const [errorDia, setErrorDia] = useState('');
    const [total, setTotal] = useState(0);
    const [pagina, setPagina] = useState(1);
    const [totalPaginas, setTotalPaginas] = useState(1);

    const cargarDia = useCallback(async () => {
        if (!diaSeleccionado) return;
        setCargandoDia(true);
        setErrorDia('');
        try {
            const params = new URLSearchParams({ fecha: diaSeleccionado, pagina: String(pagina), limite: String(LIMITE) });
            const res = await apiFetch(`/admin/turnos/buscar?${params.toString()}`);
            const data = await res.json();
            if (!res.ok) {
                setTurnosDia([]);
                setErrorDia(data.message || 'No se pudieron cargar los turnos de este día.');
                return;
            }

            const nuevoTotalPaginas = data.totalPaginas || 1;
            if (pagina > nuevoTotalPaginas) {
                setPagina(nuevoTotalPaginas);
                return;
            }

            setTurnosDia(Array.isArray(data.turnos) ? data.turnos : []);
            setTotal(data.total || 0);
            setTotalPaginas(nuevoTotalPaginas);
        } catch (error) {
            console.error('Error al cargar los turnos del día:', error);
            setTurnosDia([]);
            setErrorDia('No se pudieron cargar los turnos de este día. Revisá tu conexión.');
        } finally {
            setCargandoDia(false);
        }
    }, [diaSeleccionado, pagina]);

    useEffect(() => {
        cargarDia();
    }, [cargarDia]);

    const handleCambiarDia = (nuevaFecha) => {
        setDiaSeleccionado(nuevaFecha);
        setPagina(1);
    };

    const handleDiaRelativo = (delta) => {
        const base = new Date(`${diaSeleccionado}T00:00:00`);
        base.setDate(base.getDate() + delta);
        handleCambiarDia(aFechaStr(base));
    };

    const formatearHora = (hora) => (hora ? hora.slice(0, 5) : '');

    return (
        <div className="admin-calendario-turnos">
            <div className="admin-calendario-selector-fecha">
                <button type="button" onClick={() => handleDiaRelativo(-1)}>‹</button>
                <input
                    type="date"
                    value={diaSeleccionado}
                    onChange={(e) => handleCambiarDia(e.target.value)}
                />
                <button type="button" onClick={() => handleDiaRelativo(1)}>›</button>
                <button type="button" className="admin-calendario-btn-hoy" onClick={() => handleCambiarDia(aFechaStr(hoy))}>
                    Hoy
                </button>
            </div>

            <div className="admin-calendario-dia-detalle">
                <h3>
                    {diaSeleccionado && new Date(`${diaSeleccionado}T00:00:00`).toLocaleDateString('es-AR', {
                        weekday: 'long', day: '2-digit', month: 'long', year: 'numeric'
                    })}
                </h3>

                {cargandoDia && <p className="mensaje-lista-admin">Cargando...</p>}
                {!cargandoDia && errorDia && <p className="mensaje-lista-admin mensaje-error-lista-admin">{errorDia}</p>}
                {!cargandoDia && !errorDia && turnosDia.length === 0 && (
                    <p className="mensaje-lista-admin">No hay turnos este día.</p>
                )}

                {!cargandoDia && turnosDia.length > 0 && (
                    <div className="admin-calendario-lista-turnos">
                        {turnosDia.map((t) => (
                            <div key={t.id_turno} className="admin-calendario-item-turno">
                                <span className="admin-calendario-item-hora">
                                    {formatearHora(t.hora_inicio)} - {formatearHora(t.hora_fin)}
                                </span>
                                <div className="admin-calendario-item-info">
                                    <strong>{t.nombre ? `${t.nombre} ${t.apellido || ''}` : t.usuario}</strong>
                                    <span>{t.club} · {t.cancha}</span>
                                </div>
                                <span className={`estado-badge-turno-admin estado-${t.estado}`}>
                                    {NOMBRES_ESTADO[t.estado] || t.estado}
                                </span>
                            </div>
                        ))}
                    </div>
                )}

                {!cargandoDia && totalPaginas > 1 && (
                    <div className="paginado-lista-admin">
                        <button type="button" disabled={pagina <= 1} onClick={() => setPagina((p) => p - 1)}>‹ Anterior</button>
                        <span>Página {pagina} de {totalPaginas} ({total} turnos)</span>
                        <button type="button" disabled={pagina >= totalPaginas} onClick={() => setPagina((p) => p + 1)}>Siguiente ›</button>
                    </div>
                )}
            </div>
        </div>
    );
}

export default AdminCalendarioTurnos;
