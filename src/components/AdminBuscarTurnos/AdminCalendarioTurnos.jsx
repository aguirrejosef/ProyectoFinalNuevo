import React, { useEffect, useState, useCallback } from 'react';
import { apiFetch } from '../../api';
import './AdminCalendarioTurnos.css';

const DIAS_SEMANA = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];
const NOMBRES_MES = [
    'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
    'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'
];

const NOMBRES_ESTADO = {
    reservado: 'Reservado',
    completado: 'Completado',
    cancelado: 'Cancelado',
    pendiente_pago: 'Pendiente de pago'
};

function aFechaStr(anio, mes, dia) {
    return `${anio}-${String(mes).padStart(2, '0')}-${String(dia).padStart(2, '0')}`;
}

function AdminCalendarioTurnos() {
    const hoy = new Date();
    const [anio, setAnio] = useState(hoy.getFullYear());
    const [mes, setMes] = useState(hoy.getMonth() + 1);

    const [diasConTurnos, setDiasConTurnos] = useState({});
    const [cargandoMes, setCargandoMes] = useState(true);
    const [errorMes, setErrorMes] = useState('');

    const [diaSeleccionado, setDiaSeleccionado] = useState(aFechaStr(hoy.getFullYear(), hoy.getMonth() + 1, hoy.getDate()));
    const [turnosDia, setTurnosDia] = useState([]);
    const [cargandoDia, setCargandoDia] = useState(true);
    const [errorDia, setErrorDia] = useState('');

    const cargarMes = useCallback(async () => {
        setCargandoMes(true);
        setErrorMes('');
        try {
            const res = await apiFetch(`/admin/turnos-calendario?anio=${anio}&mes=${mes}`);
            const data = await res.json();
            if (!res.ok) {
                setDiasConTurnos({});
                setErrorMes(data.message || 'No se pudo cargar el calendario.');
                return;
            }
            setDiasConTurnos(data.dias || {});
        } catch (error) {
            console.error('Error al cargar el calendario:', error);
            setDiasConTurnos({});
            setErrorMes('No se pudo cargar el calendario. Revisá tu conexión.');
        } finally {
            setCargandoMes(false);
        }
    }, [anio, mes]);

    useEffect(() => {
        cargarMes();
    }, [cargarMes]);

    const cargarDia = useCallback(async () => {
        if (!diaSeleccionado) return;
        setCargandoDia(true);
        setErrorDia('');
        try {
            const res = await apiFetch(`/admin/turnos/buscar?fecha=${diaSeleccionado}&limite=50`);
            const data = await res.json();
            if (!res.ok) {
                setTurnosDia([]);
                setErrorDia(data.message || 'No se pudieron cargar los turnos de este día.');
                return;
            }
            setTurnosDia(Array.isArray(data.turnos) ? data.turnos : []);
        } catch (error) {
            console.error('Error al cargar los turnos del día:', error);
            setTurnosDia([]);
            setErrorDia('No se pudieron cargar los turnos de este día. Revisá tu conexión.');
        } finally {
            setCargandoDia(false);
        }
    }, [diaSeleccionado]);

    useEffect(() => {
        cargarDia();
    }, [cargarDia]);

    const handleMesAnterior = () => {
        if (mes === 1) { setMes(12); setAnio((a) => a - 1); } else { setMes((m) => m - 1); }
    };

    const handleMesSiguiente = () => {
        if (mes === 12) { setMes(1); setAnio((a) => a + 1); } else { setMes((m) => m + 1); }
    };

    const primerDiaSemana = (new Date(anio, mes - 1, 1).getDay() + 6) % 7;
    const diasEnMes = new Date(anio, mes, 0).getDate();
    const celdas = [];
    for (let i = 0; i < primerDiaSemana; i++) celdas.push(null);
    for (let d = 1; d <= diasEnMes; d++) celdas.push(d);

    const esHoy = (d) => aFechaStr(anio, mes, d) === aFechaStr(hoy.getFullYear(), hoy.getMonth() + 1, hoy.getDate());
    const esSeleccionado = (d) => aFechaStr(anio, mes, d) === diaSeleccionado;

    const formatearHora = (hora) => (hora ? hora.slice(0, 5) : '');

    return (
        <div className="admin-calendario-turnos">
            <div className="admin-calendario-panel">
                <div className="admin-calendario-header">
                    <button type="button" onClick={handleMesAnterior}>‹</button>
                    <strong>{NOMBRES_MES[mes - 1]} {anio}</strong>
                    <button type="button" onClick={handleMesSiguiente}>›</button>
                </div>

                {errorMes && <p className="mensaje-lista-admin mensaje-error-lista-admin">{errorMes}</p>}

                <div className="admin-calendario-grilla-dias">
                    {DIAS_SEMANA.map((d) => <span key={d} className="admin-calendario-dia-semana">{d}</span>)}

                    {celdas.map((d, i) => {
                        if (d === null) return <span key={`vacio-${i}`} className="admin-calendario-celda-vacia"></span>;
                        const cantidad = diasConTurnos[aFechaStr(anio, mes, d)] || 0;
                        return (
                            <button
                                type="button"
                                key={d}
                                className={`admin-calendario-celda-dia ${esHoy(d) ? 'admin-calendario-dia-hoy' : ''} ${esSeleccionado(d) ? 'admin-calendario-dia-seleccionado' : ''}`}
                                onClick={() => setDiaSeleccionado(aFechaStr(anio, mes, d))}
                            >
                                <span className="admin-calendario-numero-dia">{d}</span>
                                {cantidad > 0 && <span className="admin-calendario-punto-turnos">{cantidad}</span>}
                            </button>
                        );
                    })}
                </div>

                {cargandoMes && <p className="admin-calendario-mensaje-sutil">Cargando mes...</p>}
            </div>

            <div className="admin-calendario-dia-detalle">
                <h3>
                    {diaSeleccionado && new Date(`${diaSeleccionado}T00:00:00`).toLocaleDateString('es-AR', {
                        weekday: 'long', day: '2-digit', month: 'long'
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
            </div>
        </div>
    );
}

export default AdminCalendarioTurnos;
