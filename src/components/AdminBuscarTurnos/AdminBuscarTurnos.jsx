import React, { useState, useEffect, useCallback } from 'react';
import './AdminBuscarTurnos.css';
import { apiFetch } from '../../api';
import AdminCalendarioTurnos from './AdminCalendarioTurnos';

const LIMITE = 10;

const NOMBRES_ESTADO = {
  reservado: 'Reservado',
  completado: 'Completado',
  cancelado: 'Cancelado',
  pendiente_pago: 'Pendiente de pago'
};

function AdminBuscarTurnos() {
  const [turnos, setTurnos] = useState([]);
  const [cargando, setCargando] = useState(false);
  const [yaBusco, setYaBusco] = useState(false);
  const [error, setError] = useState('');
  const [total, setTotal] = useState(0);
  const [pagina, setPagina] = useState(1);
  const [totalPaginas, setTotalPaginas] = useState(1);

  const [busquedaInput, setBusquedaInput] = useState('');
  const [busqueda, setBusqueda] = useState('');
  const [vista, setVista] = useState('lista');

  useEffect(() => {
    const timer = setTimeout(() => {
      setBusqueda(busquedaInput.trim());
      setPagina(1);
    }, 400);
    return () => clearTimeout(timer);
  }, [busquedaInput]);

  const cargar = useCallback(async () => {
    if (!busqueda) {
      setTurnos([]);
      setYaBusco(false);
      return;
    }

    setCargando(true);
    setError('');
    try {
      const params = new URLSearchParams({ pagina: String(pagina), limite: String(LIMITE), busqueda });
      const res = await apiFetch(`/admin/turnos/buscar?${params.toString()}`);
      const data = await res.json();

      if (!res.ok) {
        setTurnos([]);
        setError(data.message || 'No se pudo buscar.');
        return;
      }

      const nuevoTotalPaginas = data.totalPaginas || 1;
      if (pagina > nuevoTotalPaginas) {
        setPagina(nuevoTotalPaginas);
        return;
      }

      setTurnos(Array.isArray(data.turnos) ? data.turnos : []);
      setTotal(data.total || 0);
      setTotalPaginas(nuevoTotalPaginas);
    } catch (err) {
      console.error('Error al buscar turnos:', err);
      setTurnos([]);
      setError('No se pudo buscar. Revisá tu conexión.');
    } finally {
      setCargando(false);
      setYaBusco(true);
    }
  }, [pagina, busqueda]);

  useEffect(() => {
    cargar();
  }, [cargar]);

  const formatearFecha = (fecha) => {
    if (!fecha) return '-';
    return new Date(fecha).toLocaleDateString('es-AR', { day: '2-digit', month: '2-digit', year: 'numeric' });
  };

  const formatearHora = (hora) => (hora ? hora.slice(0, 5) : '');

  const formatearMoneda = (monto) => `$${Math.round(Number(monto)).toLocaleString('es-AR')}`;

  const estadoPagoTexto = (t) => {
    if (!t.estado_pago) return 'Sin pago registrado';
    if (t.estado_pago === 'pagado') {
      return t.resto_pagado_en ? 'Seña y resto pagados' : 'Seña pagada';
    }
    return 'Pago pendiente';
  };

  return (
    <div className="contenedor-lista-admin">
      <div className="encabezado-admin-turnos">
        <h1 className="titulo-tabla-admin">Buscar Turno / Pago</h1>
        <div className="toggle-vista-turnos-admin">
          <button type="button" className={vista === 'lista' ? 'activo' : ''} onClick={() => setVista('lista')}>
            Lista
          </button>
          <button type="button" className={vista === 'calendario' ? 'activo' : ''} onClick={() => setVista('calendario')}>
            Calendario
          </button>
        </div>
      </div>

      {vista === 'calendario' ? (
        <AdminCalendarioTurnos />
      ) : (
      <>
      <div className="controles-lista-admin">
        <input
          type="text"
          className="buscador-lista-admin"
          placeholder="Buscar por ID de turno, cliente o club..."
          value={busquedaInput}
          onChange={(e) => setBusquedaInput(e.target.value)}
        />
      </div>

      {!busqueda && !cargando && (
        <p className="mensaje-lista-admin">Escribí un ID de turno, el nombre/usuario de un cliente o el nombre de un club para buscar.</p>
      )}

      {cargando && <p className="mensaje-lista-admin">Buscando...</p>}
      {!cargando && error && <p className="mensaje-lista-admin mensaje-error-lista-admin">{error}</p>}
      {!cargando && !error && busqueda && yaBusco && turnos.length === 0 && (
        <p className="mensaje-lista-admin">No se encontró ningún turno con esa búsqueda.</p>
      )}

      {!cargando && turnos.length > 0 && (
        <div className="tabla-clubes-wrap">
          <table className="tabla-clubes-admin tabla-turnos-admin">
            <thead>
              <tr>
                <th>ID</th>
                <th>Fecha / Horario</th>
                <th>Cliente</th>
                <th>Club / Cancha</th>
                <th className="centrado">Estado</th>
                <th>Pago</th>
              </tr>
            </thead>
            <tbody>
              {turnos.map((t) => (
                <tr key={t.id_turno}>
                  <td><span className="dato-secundario">#{t.id_turno}</span></td>
                  <td>
                    <strong>{formatearFecha(t.fecha)}</strong>
                    <br />
                    <span className="dato-secundario">{formatearHora(t.hora_inicio)} a {formatearHora(t.hora_fin)}</span>
                  </td>
                  <td>
                    {t.nombre ? `${t.nombre} ${t.apellido || ''}` : t.usuario}
                    <br />
                    <span className="dato-secundario">@{t.usuario} · {t.correo}</span>
                  </td>
                  <td>
                    {t.club}
                    <br />
                    <span className="dato-secundario">{t.cancha}</span>
                  </td>
                  <td className="centrado">
                    <span className={`estado-badge-turno-admin estado-${t.estado}`}>{NOMBRES_ESTADO[t.estado] || t.estado}</span>
                    {t.estado === 'cancelado' && t.motivo_cancelacion && (
                      <>
                        <br />
                        <span className="dato-secundario">{t.motivo_cancelacion}</span>
                      </>
                    )}
                  </td>
                  <td>
                    {estadoPagoTexto(t)}
                    {t.monto_sena != null && <span className="dato-secundario"> ({formatearMoneda(t.monto_sena)})</span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {!cargando && totalPaginas > 1 && (
        <div className="paginado-lista-admin">
          <button type="button" disabled={pagina <= 1} onClick={() => setPagina((p) => p - 1)}>‹ Anterior</button>
          <span>Página {pagina} de {totalPaginas} ({total} turnos)</span>
          <button type="button" disabled={pagina >= totalPaginas} onClick={() => setPagina((p) => p + 1)}>Siguiente ›</button>
        </div>
      )}
      </>
      )}
    </div>
  );
}

export default AdminBuscarTurnos;
