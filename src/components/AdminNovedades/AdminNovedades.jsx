import React, { useEffect, useState } from 'react';
import './AdminNovedades.css';
import { apiFetch } from '../../api';
import ModalBaja from '../Modal/ModalBaja';
import Toast from '../Toast/Toast';

const CATEGORIAS = [
  { key: 'torneos', label: 'Torneos' },
  { key: 'noticias', label: 'Noticias' },
  { key: 'promociones', label: 'Promociones' },
  { key: 'tips', label: 'Tips y Consejos' }
];

const FORM_VACIO = { categoria: 'torneos', titulo: '', fecha_texto: '', resumen: '' };

function AdminNovedades() {
  const [novedades, setNovedades] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');

  const [mostrandoForm, setMostrandoForm] = useState(false);
  const [editando, setEditando] = useState(null); // id_novedad en edición, o null si es alta
  const [form, setForm] = useState(FORM_VACIO);
  const [guardando, setGuardando] = useState(false);
  const [errorForm, setErrorForm] = useState('');

  const [novedadEnConfirmacion, setNovedadEnConfirmacion] = useState(null);
  const [procesandoId, setProcesandoId] = useState(null);
  const [toast, setToast] = useState(null);

  const cargar = async () => {
    setCargando(true);
    setError('');
    try {
      const res = await apiFetch('/admin/novedades');
      const data = await res.json();
      if (!res.ok) {
        setError(data.message || 'No se pudieron cargar las novedades.');
        return;
      }
      setNovedades(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error('Error al cargar novedades:', err);
      setError('No se pudieron cargar las novedades. Revisá tu conexión.');
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    cargar();
  }, []);

  const handleAbrirNueva = () => {
    setEditando(null);
    setForm(FORM_VACIO);
    setErrorForm('');
    setMostrandoForm(true);
  };

  const handleAbrirEditar = (n) => {
    setEditando(n.id_novedad);
    setForm({ categoria: n.categoria, titulo: n.titulo, fecha_texto: n.fecha_texto, resumen: n.resumen });
    setErrorForm('');
    setMostrandoForm(true);
  };

  const handleCerrarForm = () => {
    setMostrandoForm(false);
    setEditando(null);
  };

  const handleGuardar = async () => {
    if (!form.titulo.trim() || !form.fecha_texto.trim() || !form.resumen.trim()) {
      setErrorForm('Completá todos los campos');
      return;
    }

    setGuardando(true);
    setErrorForm('');
    try {
      const res = await apiFetch(editando ? `/admin/novedades/${editando}` : '/admin/novedades', {
        method: editando ? 'PUT' : 'POST',
        body: JSON.stringify(form)
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorForm(data.message || 'No se pudo guardar la novedad');
        return;
      }

      await cargar();
      handleCerrarForm();
      setToast({ tipo: 'exito', mensaje: editando ? 'Novedad actualizada' : 'Novedad creada' });
    } catch (err) {
      console.error('Error al guardar la novedad:', err);
      setErrorForm('Error al conectar con el servidor');
    } finally {
      setGuardando(false);
    }
  };

  const handleEliminar = async () => {
    if (!novedadEnConfirmacion) return;
    setProcesandoId(novedadEnConfirmacion.id_novedad);
    try {
      const res = await apiFetch(`/admin/novedades/${novedadEnConfirmacion.id_novedad}`, { method: 'DELETE' });
      if (res.ok) {
        await cargar();
        setToast({ tipo: 'exito', mensaje: 'Novedad eliminada correctamente.' });
      } else {
        const data = await res.json().catch(() => ({}));
        setToast({ tipo: 'error', mensaje: data.message || 'No se pudo eliminar la novedad' });
      }
    } catch (err) {
      console.error('Error al eliminar la novedad:', err);
      setToast({ tipo: 'error', mensaje: 'Ocurrió un error al conectar con el servidor' });
    } finally {
      setProcesandoId(null);
      setNovedadEnConfirmacion(null);
    }
  };

  return (
    <div className="contenedor-lista-admin">
      <div className="encabezado-admin-novedades">
        <h1 className="titulo-tabla-admin">Novedades</h1>
        <button type="button" className="btn-nueva-novedad" onClick={handleAbrirNueva}>
          + Nueva novedad
        </button>
      </div>

      {mostrandoForm && (
        <div className="form-novedad">
          <div className="form-novedad-fila">
            <label>
              Categoría
              <select
                value={form.categoria}
                onChange={(e) => setForm((prev) => ({ ...prev, categoria: e.target.value }))}
              >
                {CATEGORIAS.map((c) => <option key={c.key} value={c.key}>{c.label}</option>)}
              </select>
            </label>
            <label>
              Fecha (texto libre, ej: "15 de septiembre")
              <input
                type="text"
                value={form.fecha_texto}
                onChange={(e) => setForm((prev) => ({ ...prev, fecha_texto: e.target.value }))}
              />
            </label>
          </div>
          <label className="form-novedad-campo-ancho">
            Título
            <input
              type="text"
              value={form.titulo}
              onChange={(e) => setForm((prev) => ({ ...prev, titulo: e.target.value }))}
            />
          </label>
          <label className="form-novedad-campo-ancho">
            Resumen
            <textarea
              rows={3}
              value={form.resumen}
              onChange={(e) => setForm((prev) => ({ ...prev, resumen: e.target.value }))}
            />
          </label>
          {errorForm && <p className="mensaje-error-lista-admin">{errorForm}</p>}
          <div className="form-novedad-botones">
            <button type="button" className="btn-guardar-novedad" onClick={handleGuardar} disabled={guardando}>
              {guardando ? 'Guardando...' : (editando ? 'Guardar cambios' : 'Crear novedad')}
            </button>
            <button type="button" className="btn-cancelar-novedad" onClick={handleCerrarForm} disabled={guardando}>
              Cancelar
            </button>
          </div>
        </div>
      )}

      {cargando && <p className="mensaje-lista-admin">Cargando...</p>}
      {!cargando && error && <p className="mensaje-lista-admin mensaje-error-lista-admin">{error}</p>}
      {!cargando && !error && novedades.length === 0 && (
        <p className="mensaje-lista-admin">Todavía no hay novedades cargadas.</p>
      )}

      {!cargando && novedades.length > 0 && (
        <div className="tabla-clubes-wrap">
          <table className="tabla-clubes-admin tabla-novedades-admin">
            <thead>
              <tr>
                <th>Categoría</th>
                <th>Título</th>
                <th>Fecha</th>
                <th>Resumen</th>
                <th className="centrado">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {novedades.map((n) => (
                <tr key={n.id_novedad}>
                  <td><span className="chip-categoria-novedad">{CATEGORIAS.find((c) => c.key === n.categoria)?.label || n.categoria}</span></td>
                  <td><strong>{n.titulo}</strong></td>
                  <td>{n.fecha_texto}</td>
                  <td className="celda-resumen-novedad">{n.resumen}</td>
                  <td className="centrado">
                    <div className="acciones-novedad">
                      <button type="button" className="btn-accion-tabla btn-accion-editar" onClick={() => handleAbrirEditar(n)}>
                        Editar
                      </button>
                      <button
                        type="button"
                        className="btn-accion-tabla btn-accion-baja"
                        disabled={procesandoId === n.id_novedad}
                        onClick={() => setNovedadEnConfirmacion(n)}
                      >
                        {procesandoId === n.id_novedad ? 'Eliminando...' : 'Eliminar'}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {novedadEnConfirmacion && (
        <ModalBaja
          show={!!novedadEnConfirmacion}
          onAccept={handleEliminar}
          onCancel={() => setNovedadEnConfirmacion(null)}
          mensaje={`¿Eliminar la novedad "${novedadEnConfirmacion.titulo}"? Esta acción no se puede deshacer.`}
          procesando={procesandoId === novedadEnConfirmacion.id_novedad}
        />
      )}

      <Toast mensaje={toast?.mensaje} tipo={toast?.tipo} onCerrar={() => setToast(null)} />
    </div>
  );
}

export default AdminNovedades;
