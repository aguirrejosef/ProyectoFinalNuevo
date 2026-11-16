import React, { useState, useEffect, useCallback } from 'react';
import './AdminResenas.css';
import { apiFetch } from '../../api';
import ModalBaja from '../Modal/ModalBaja';
import Toast from '../Toast/Toast';

const LIMITE = 10;

function AdminResenas() {
  const [resenas, setResenas] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');
  const [total, setTotal] = useState(0);
  const [pagina, setPagina] = useState(1);
  const [totalPaginas, setTotalPaginas] = useState(1);

  const [busquedaInput, setBusquedaInput] = useState('');
  const [busqueda, setBusqueda] = useState('');

  const [resenaEnConfirmacion, setResenaEnConfirmacion] = useState(null);
  const [procesandoId, setProcesandoId] = useState(null);
  const [toast, setToast] = useState(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setBusqueda(busquedaInput.trim());
      setPagina(1);
    }, 400);
    return () => clearTimeout(timer);
  }, [busquedaInput]);

  const cargar = useCallback(async () => {
    setCargando(true);
    setError('');
    try {
      const params = new URLSearchParams({ pagina: String(pagina), limite: String(LIMITE) });
      if (busqueda) params.set('busqueda', busqueda);

      const res = await apiFetch(`/admin/resenas?${params.toString()}`);
      const data = await res.json();

      if (!res.ok) {
        setResenas([]);
        setError(data.message || 'No se pudieron cargar las reseñas.');
        return;
      }

      const nuevoTotalPaginas = data.totalPaginas || 1;
      if (pagina > nuevoTotalPaginas) {
        setPagina(nuevoTotalPaginas);
        return;
      }

      setResenas(Array.isArray(data.resenas) ? data.resenas : []);
      setTotal(data.total || 0);
      setTotalPaginas(nuevoTotalPaginas);
    } catch (err) {
      console.error('Error al cargar reseñas:', err);
      setResenas([]);
      setError('No se pudieron cargar las reseñas. Revisá tu conexión.');
    } finally {
      setCargando(false);
    }
  }, [pagina, busqueda]);

  useEffect(() => {
    cargar();
  }, [cargar]);

  const formatearFecha = (fecha) => {
    if (!fecha) return '-';
    return new Date(fecha).toLocaleDateString('es-AR', { day: '2-digit', month: '2-digit', year: 'numeric' });
  };

  const handleEliminar = async (motivo) => {
    if (!resenaEnConfirmacion) return;
    setProcesandoId(resenaEnConfirmacion.id_resena);
    try {
      const res = await apiFetch(`/resenas/${resenaEnConfirmacion.id_resena}`, { method: 'DELETE' });
      if (res.ok) {
        await cargar();
        setToast({ tipo: 'exito', mensaje: 'Reseña eliminada correctamente.' });
      } else {
        const data = await res.json().catch(() => ({}));
        setToast({ tipo: 'error', mensaje: data.message || 'No se pudo eliminar la reseña' });
      }
    } catch (err) {
      console.error('Error al eliminar reseña:', err);
      setToast({ tipo: 'error', mensaje: 'Ocurrió un error al conectar con el servidor' });
    } finally {
      setProcesandoId(null);
      setResenaEnConfirmacion(null);
    }
  };

  return (
    <div className="contenedor-lista-admin">
      <h1 className="titulo-tabla-admin">Moderación de Reseñas</h1>

      <div className="controles-lista-admin">
        <input
          type="text"
          className="buscador-lista-admin"
          placeholder="Buscar por club, cliente o texto de la reseña..."
          value={busquedaInput}
          onChange={(e) => setBusquedaInput(e.target.value)}
        />
      </div>

      {cargando && <p className="mensaje-lista-admin">Cargando...</p>}
      {!cargando && error && <p className="mensaje-lista-admin mensaje-error-lista-admin">{error}</p>}
      {!cargando && !error && resenas.length === 0 && (
        <p className="mensaje-lista-admin">
          {busqueda ? 'No se encontró ninguna reseña con esa búsqueda.' : 'Todavía no hay reseñas en la plataforma.'}
        </p>
      )}

      {!cargando && resenas.length > 0 && (
        <div className="tabla-clubes-wrap">
          <table className="tabla-clubes-admin tabla-resenas-admin">
            <thead>
              <tr>
                <th>Club</th>
                <th>Cliente</th>
                <th className="centrado">Puntuación</th>
                <th>Comentario</th>
                <th>Fecha</th>
                <th className="centrado">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {resenas.map((r) => (
                <tr key={r.id_resena}>
                  <td><strong>{r.nombre_club}</strong></td>
                  <td>
                    {r.nombre_cliente ? `${r.nombre_cliente} ${r.apellido_cliente || ''}` : r.usuario}
                    <span className="dato-secundario"> @{r.usuario}</span>
                  </td>
                  <td className="centrado">{'★'.repeat(r.puntuacion)}{'☆'.repeat(5 - r.puntuacion)}</td>
                  <td className="celda-comentario-resena">{r.comentario || <span className="dato-secundario">Sin comentario</span>}</td>
                  <td>{formatearFecha(r.fecha)}</td>
                  <td className="centrado">
                    <button
                      type="button"
                      className="btn-accion-tabla btn-accion-baja"
                      disabled={procesandoId === r.id_resena}
                      onClick={() => setResenaEnConfirmacion(r)}
                    >
                      {procesandoId === r.id_resena ? 'Eliminando...' : 'Eliminar'}
                    </button>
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
          <span>Página {pagina} de {totalPaginas} ({total} reseñas)</span>
          <button type="button" disabled={pagina >= totalPaginas} onClick={() => setPagina((p) => p + 1)}>Siguiente ›</button>
        </div>
      )}

      {resenaEnConfirmacion && (
        <ModalBaja
          show={!!resenaEnConfirmacion}
          onAccept={handleEliminar}
          onCancel={() => setResenaEnConfirmacion(null)}
          mensaje={`¿Eliminar la reseña de @${resenaEnConfirmacion.usuario} en ${resenaEnConfirmacion.nombre_club}? Esta acción no se puede deshacer.`}
          procesando={procesandoId === resenaEnConfirmacion.id_resena}
        />
      )}

      <Toast mensaje={toast?.mensaje} tipo={toast?.tipo} onCerrar={() => setToast(null)} />
    </div>
  );
}

export default AdminResenas;
