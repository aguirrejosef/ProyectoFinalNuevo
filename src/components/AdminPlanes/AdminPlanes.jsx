import React, { useEffect, useState } from 'react';
import './AdminPlanes.css';
import { apiFetch } from '../../api';
import Toast from '../Toast/Toast';

const NOMBRES_PLAN = { basico: 'Básico', estandar: 'Estándar', premium: 'Premium' };

function AdminPlanes() {
  const [planes, setPlanes] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');
  const [form, setForm] = useState({});
  const [guardandoNombre, setGuardandoNombre] = useState(null);
  const [toast, setToast] = useState(null);

  const cargar = async () => {
    setCargando(true);
    setError('');
    try {
      const res = await apiFetch('/planes');
      const data = await res.json();
      if (!res.ok) {
        setError(data.message || 'No se pudieron cargar los planes.');
        return;
      }
      setPlanes(data);
      const formInicial = {};
      for (const p of data) {
        formInicial[p.nombre] = {
          precio: String(p.precio),
          limite_canchas: p.limite_canchas == null ? '' : String(p.limite_canchas)
        };
      }
      setForm(formInicial);
    } catch (err) {
      console.error('Error al cargar los planes:', err);
      setError('No se pudieron cargar los planes. Revisá tu conexión.');
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    cargar();
  }, []);

  const handleCambiar = (nombre, campo, valor) => {
    setForm((prev) => ({ ...prev, [nombre]: { ...prev[nombre], [campo]: valor } }));
  };

  const handleGuardar = async (nombre) => {
    const { precio, limite_canchas } = form[nombre];
    setGuardandoNombre(nombre);
    try {
      const res = await apiFetch(`/admin/planes/${nombre}`, {
        method: 'PUT',
        body: JSON.stringify({ precio, limite_canchas: limite_canchas === '' ? null : limite_canchas })
      });
      const data = await res.json();
      if (!res.ok) {
        setToast({ tipo: 'error', mensaje: data.message || 'No se pudo guardar el plan' });
        return;
      }
      await cargar();
      setToast({ tipo: 'exito', mensaje: `Plan ${NOMBRES_PLAN[nombre] || nombre} actualizado correctamente.` });
    } catch (err) {
      console.error('Error al guardar el plan:', err);
      setToast({ tipo: 'error', mensaje: 'Ocurrió un error al conectar con el servidor' });
    } finally {
      setGuardandoNombre(null);
    }
  };

  return (
    <div className="contenedor-admin-planes">
      <h1 className="titulo-tabla-admin">Planes</h1>
      <p className="subtitulo-admin-planes">
        El precio y el tope de canchas que edités acá se aplican al instante: lo ve el club en la pantalla de Planes
        y se usa para las suscripciones nuevas que se creen de ahí en adelante (no les cambia el monto a los clubes
        que ya tienen una suscripción activa en Mercado Pago).
      </p>

      {cargando && <p className="mensaje-lista-admin">Cargando...</p>}
      {!cargando && error && <p className="mensaje-lista-admin mensaje-error-lista-admin">{error}</p>}

      {!cargando && !error && (
        <div className="grid-admin-planes">
          {planes.map((p) => (
            <div key={p.nombre} className="tarjeta-admin-plan">
              <h3>{NOMBRES_PLAN[p.nombre] || p.nombre}</h3>

              <label>
                Precio mensual ($)
                <input
                  type="number"
                  min="1"
                  value={form[p.nombre]?.precio ?? ''}
                  onChange={(e) => handleCambiar(p.nombre, 'precio', e.target.value)}
                />
              </label>

              <label>
                Tope de canchas activas (vacío = ilimitado)
                <input
                  type="number"
                  min="1"
                  placeholder="Ilimitado"
                  value={form[p.nombre]?.limite_canchas ?? ''}
                  onChange={(e) => handleCambiar(p.nombre, 'limite_canchas', e.target.value)}
                />
              </label>

              <button
                type="button"
                className="btn-guardar-plan"
                onClick={() => handleGuardar(p.nombre)}
                disabled={guardandoNombre === p.nombre}
              >
                {guardandoNombre === p.nombre ? 'Guardando...' : 'Guardar cambios'}
              </button>
            </div>
          ))}
        </div>
      )}

      <Toast mensaje={toast?.mensaje} tipo={toast?.tipo} onCerrar={() => setToast(null)} />
    </div>
  );
}

export default AdminPlanes;
