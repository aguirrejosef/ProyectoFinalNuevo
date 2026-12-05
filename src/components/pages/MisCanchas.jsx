import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import NavBar from '../NavBar/NavBar';
import Footer from '../Footer/Footer';
import './MisCanchas.css';
import '../Modal/ModalConfirmacion.css';
import { apiFetch } from '../../api';
import { ordenarCanchasPorNombre } from '../../utils/ordenarNatural';
import Toast from '../Toast/Toast';

function MisCanchas() {
    const navigate = useNavigate();

    const [club, setClub] = useState(null);
    const [canchas, setCanchas] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    const [canchaEditando, setCanchaEditando] = useState(null);
    const [canchaEliminando, setCanchaEliminando] = useState(null);
    const [motivoBajaCancha, setMotivoBajaCancha] = useState('');
    const [canchaDesactivando, setCanchaDesactivando] = useState(null);
    const [motivoDesactivarCancha, setMotivoDesactivarCancha] = useState('');

    // ------------------ Cargar un turno a mano (cliente que paga en el club) ------------------
    const [canchaNuevoTurno, setCanchaNuevoTurno] = useState(null);
    const [busquedaCliente, setBusquedaCliente] = useState('');
    const [resultadosClientes, setResultadosClientes] = useState([]);
    const [buscandoClientes, setBuscandoClientes] = useState(false);
    const [clienteSeleccionado, setClienteSeleccionado] = useState(null);
    const [formNuevoTurno, setFormNuevoTurno] = useState({ fecha: '', hora_inicio: '', minutos: 60, id_metodo: 1 });
    const [creandoTurno, setCreandoTurno] = useState(false);
    const [errorNuevoTurno, setErrorNuevoTurno] = useState('');
    const [guardando, setGuardando] = useState(false);
    const [errorModal, setErrorModal] = useState('');
    const [fotosConError, setFotosConError] = useState(new Set());

    const [agregandoCancha, setAgregandoCancha] = useState(false);
    const [nuevaCancha, setNuevaCancha] = useState({ nombre: '', tipo: '', foto: '', precio: '', precio_nocturno: '' });
    const [subiendoFoto, setSubiendoFoto] = useState(false);
    const [procesandoId, setProcesandoId] = useState(null);
    const [toast, setToast] = useState(null);

    const handleErrorFoto = (idCancha) => {
        setFotosConError((prev) => new Set(prev).add(idCancha));
    };

    const idUsuario = localStorage.getItem('id');
    const rol = localStorage.getItem('rol');

    useEffect(() => {
        if (!rol || !idUsuario) {
            navigate('/login');
            return;
        }
        if (Number(rol) !== 2) {
            navigate('/');
            return;
        }

        cargarDatos();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const cargarDatos = async () => {
        setLoading(true);
        setError('');

        try {
            const resClub = await apiFetch('/club/mi-club');
            const dataClub = await resClub.json();

            if (!resClub.ok) {
                setError(dataClub.message || 'No se pudo cargar tu club');
                setLoading(false);
                return;
            }

            setClub(dataClub);

            const resCanchas = await apiFetch('/club/mis-canchas');
            const dataCanchas = await resCanchas.json();

            if (!resCanchas.ok) {
                setError(dataCanchas.message || 'No se pudieron cargar las canchas');
                setLoading(false);
                return;
            }

            // Las activas primero (ordenadas por nombre), las dadas de baja al final.
            const activas = ordenarCanchasPorNombre(dataCanchas.filter((c) => c.activo !== 0));
            const inactivas = ordenarCanchasPorNombre(dataCanchas.filter((c) => c.activo === 0));
            setCanchas([...activas, ...inactivas]);

        } catch (err) {
            console.error('Error al cargar mis canchas:', err);
            setError('Error al conectar con el servidor');
        } finally {
            setLoading(false);
        }
    };

    const handleToggleEstado = async (cancha, motivo) => {
        // La columna canchas.estado es un ENUM('disponible','mantenimiento') en
        // la base; 'inactiva' no existe ahí y quedaba guardado como string vacío.
        const nuevoEstado = cancha.estado === 'disponible' ? 'mantenimiento' : 'disponible';
        setProcesandoId(cancha.id_cancha);

        try {
            const res = await apiFetch(`/canchas/${cancha.id_cancha}/estado`, {
                method: 'PUT',
                body: JSON.stringify({ estado: nuevoEstado, motivo })
            });

            const data = await res.json().catch(() => ({}));

            if (!res.ok) {
                setToast({ tipo: 'error', mensaje: data.message || 'No se pudo cambiar el estado de la cancha' });
                return;
            }

            setCanchas((prev) =>
                prev.map((c) => c.id_cancha === cancha.id_cancha ? { ...c, estado: nuevoEstado } : c)
            );
            setToast({
                tipo: 'exito',
                mensaje: nuevoEstado === 'disponible'
                    ? 'Cancha activada correctamente.'
                    : (data.turnos_cancelados > 0
                        ? `Cancha desactivada. Se cancelaron ${data.turnos_cancelados} turno(s) futuro(s) y se avisó a cada cliente por correo.`
                        : 'Cancha desactivada correctamente.')
            });
        } catch (err) {
            console.error('Error al cambiar estado:', err);
            setToast({ tipo: 'error', mensaje: 'Ocurrió un error al conectar con el servidor' });
        } finally {
            setProcesandoId(null);
        }
    };

    const handleConfirmarDesactivar = async () => {
        if (!motivoDesactivarCancha.trim()) return;
        await handleToggleEstado(canchaDesactivando, motivoDesactivarCancha.trim());
        setCanchaDesactivando(null);
        setMotivoDesactivarCancha('');
    };

    // ------------------ Cargar un turno a mano ------------------
    const handleAbrirNuevoTurno = (cancha) => {
        setCanchaNuevoTurno(cancha);
        setBusquedaCliente('');
        setResultadosClientes([]);
        setClienteSeleccionado(null);
        setFormNuevoTurno({ fecha: '', hora_inicio: '', minutos: 60, id_metodo: 1 });
        setErrorNuevoTurno('');
    };

    const handleSeleccionarCliente = (cliente) => {
        setClienteSeleccionado(cliente);
        setBusquedaCliente('');
        setResultadosClientes([]);
    };

    useEffect(() => {
        if (!canchaNuevoTurno || clienteSeleccionado) return;
        const q = busquedaCliente.trim();
        if (q.length < 2) {
            setResultadosClientes([]);
            return;
        }
        const timer = setTimeout(async () => {
            setBuscandoClientes(true);
            try {
                const res = await apiFetch(`/club/clientes/buscar-rapido?q=${encodeURIComponent(q)}`);
                const data = await res.json();
                if (res.ok) setResultadosClientes(Array.isArray(data) ? data : []);
            } catch (err) {
                console.error('Error al buscar clientes:', err);
            } finally {
                setBuscandoClientes(false);
            }
        }, 350);
        return () => clearTimeout(timer);
    }, [busquedaCliente, canchaNuevoTurno, clienteSeleccionado]);

    const handleCrearTurnoManual = async () => {
        if (!clienteSeleccionado || !formNuevoTurno.fecha || !formNuevoTurno.hora_inicio) return;

        setCreandoTurno(true);
        setErrorNuevoTurno('');
        try {
            const res = await apiFetch('/club/turnos-manual', {
                method: 'POST',
                body: JSON.stringify({
                    id_cancha: canchaNuevoTurno.id_cancha,
                    id_usuario: clienteSeleccionado.id_usuario,
                    fecha: formNuevoTurno.fecha,
                    hora_inicio: `${formNuevoTurno.hora_inicio}:00`,
                    minutos: formNuevoTurno.minutos,
                    id_metodo: formNuevoTurno.id_metodo
                })
            });

            const data = await res.json();

            if (!res.ok) {
                setErrorNuevoTurno(data.message || 'No se pudo crear el turno');
                return;
            }

            setCanchaNuevoTurno(null);
            setToast({ tipo: 'exito', mensaje: 'Turno creado correctamente.' });

        } catch (err) {
            console.error('Error al crear turno manual:', err);
            setErrorNuevoTurno('Error al conectar con el servidor');
        } finally {
            setCreandoTurno(false);
        }
    };

    const handleGuardarEdicion = async (e) => {
        e.preventDefault();
        setGuardando(true);
        setErrorModal('');

        try {
            const res = await apiFetch(`/canchas/${canchaEditando.id_cancha}`, {
                method: 'PUT',
                body: JSON.stringify({
                    nombre: canchaEditando.nombre,
                    tipo: canchaEditando.tipo,
                    foto: canchaEditando.foto,
                    precio: canchaEditando.precio,
                    precio_nocturno: canchaEditando.precio_nocturno
                })
            });

            const data = await res.json();

            if (!res.ok) {
                setErrorModal(data.message || 'No se pudo guardar');
                setGuardando(false);
                return;
            }

            setCanchas((prev) => {
                const actualizadas = prev.map((c) => c.id_cancha === canchaEditando.id_cancha ? canchaEditando : c);
                const activas = ordenarCanchasPorNombre(actualizadas.filter((c) => c.activo !== 0));
                const inactivas = ordenarCanchasPorNombre(actualizadas.filter((c) => c.activo === 0));
                return [...activas, ...inactivas];
            });
            setCanchaEditando(null);
            setToast({ tipo: 'exito', mensaje: 'Cancha editada correctamente.' });

        } catch (err) {
            console.error('Error al editar cancha:', err);
            setErrorModal('Error al conectar con el servidor');
        } finally {
            setGuardando(false);
        }
    };

    const handleEliminar = async () => {
        if (!motivoBajaCancha.trim()) return;

        setGuardando(true);
        setErrorModal('');

        try {
            const res = await apiFetch(`/canchas/${canchaEliminando.id_cancha}`, {
                method: 'DELETE',
                body: JSON.stringify({ motivo: motivoBajaCancha.trim() })
            });

            const data = await res.json();

            if (!res.ok) {
                setErrorModal(data.message || 'No se pudo eliminar');
                setGuardando(false);
                return;
            }

            setCanchas((prev) => {
                const actualizadas = prev.map((c) =>
                    c.id_cancha === canchaEliminando.id_cancha ? { ...c, activo: 0 } : c
                );
                const activas = ordenarCanchasPorNombre(actualizadas.filter((c) => c.activo !== 0));
                const inactivas = ordenarCanchasPorNombre(actualizadas.filter((c) => c.activo === 0));
                return [...activas, ...inactivas];
            });
            setCanchaEliminando(null);
            setMotivoBajaCancha('');
            setToast({ tipo: 'exito', mensaje: 'Cancha dada de baja correctamente.' });

        } catch (err) {
            console.error('Error al eliminar cancha:', err);
            setErrorModal('Error al conectar con el servidor');
        } finally {
            setGuardando(false);
        }
    };

    const handleReactivar = async (cancha) => {
        setProcesandoId(cancha.id_cancha);

        try {
            const res = await apiFetch(`/canchas/${cancha.id_cancha}/reactivar`, { method: 'PUT' });
            if (!res.ok) {
                const data = await res.json().catch(() => ({}));
                setToast({ tipo: 'error', mensaje: data.message || 'No se pudo reactivar la cancha' });
                return;
            }

            setCanchas((prev) => {
                const actualizadas = prev.map((c) =>
                    c.id_cancha === cancha.id_cancha ? { ...c, activo: 1 } : c
                );
                const activas = ordenarCanchasPorNombre(actualizadas.filter((c) => c.activo !== 0));
                const inactivas = ordenarCanchasPorNombre(actualizadas.filter((c) => c.activo === 0));
                return [...activas, ...inactivas];
            });
            setToast({ tipo: 'exito', mensaje: 'Cancha reactivada correctamente.' });
        } catch (err) {
            console.error('Error al reactivar la cancha:', err);
            setToast({ tipo: 'error', mensaje: 'Ocurrió un error al conectar con el servidor' });
        } finally {
            setProcesandoId(null);
        }
    };

    const handleAbrirAgregar = () => {
        setNuevaCancha({ nombre: '', tipo: '', foto: '', precio: '', precio_nocturno: '' });
        setErrorModal('');
        setAgregandoCancha(true);
    };

    const handleGuardarNuevaCancha = async (e) => {
        e.preventDefault();
        setGuardando(true);
        setErrorModal('');

        try {
            const res = await apiFetch('/club/canchas', {
                method: 'POST',
                body: JSON.stringify({
                    id_club: club.id_club,
                    nombre: nuevaCancha.nombre,
                    tipo: nuevaCancha.tipo,
                    foto: nuevaCancha.foto,
                    precio: nuevaCancha.precio,
                    precio_nocturno: nuevaCancha.precio_nocturno
                })
            });

            const data = await res.json();

            if (!res.ok) {
                setErrorModal(data.message || 'No se pudo agregar la cancha');
                setGuardando(false);
                return;
            }

            await cargarDatos();
            setAgregandoCancha(false);
            setToast({ tipo: 'exito', mensaje: 'Cancha agregada correctamente.' });

        } catch (err) {
            console.error('Error al agregar cancha:', err);
            setErrorModal('Error al conectar con el servidor');
        } finally {
            setGuardando(false);
        }
    };

    // Sube el archivo elegido y guarda la URL devuelta en el form correspondiente
    const handleSubirFoto = async (e, setterForm, formActual) => {
        const archivo = e.target.files[0];
        if (!archivo) return;

        setSubiendoFoto(true);
        setErrorModal('');

        try {
            const formData = new FormData();
            formData.append('foto', archivo);

            const res = await apiFetch('/canchas/upload-foto', {
                method: 'POST',
                body: formData
            });

            const data = await res.json();

            if (!res.ok) {
                setErrorModal(data.message || 'No se pudo subir la foto');
                return;
            }

            setterForm({ ...formActual, foto: data.foto });

        } catch (err) {
            console.error('Error al subir la foto:', err);
            setErrorModal('Error al conectar con el servidor al subir la foto');
        } finally {
            setSubiendoFoto(false);
        }
    };

    const formatearPrecio = (precio) => {
        if (precio === null || precio === undefined || precio === '') return null;
        return Number(precio).toLocaleString('es-AR', { style: 'currency', currency: 'ARS', minimumFractionDigits: 0 });
    };

    return (
        <>
            <NavBar />

            <div className="contenedor-mis-canchas">

                <div className="header-mis-canchas">
                    <h2>Mis Canchas</h2>
                    {club && <p>{club.nombre}</p>}
                    <button type="button" className="btn-agregar-cancha" onClick={handleAbrirAgregar}>
                        + Agregar cancha
                    </button>
                </div>

                {loading && <p className="mensaje-canchas">Cargando canchas...</p>}
                {error && <p className="mensaje-canchas error-canchas">{error}</p>}

                {!loading && !error && canchas.length === 0 && (
                    <p className="mensaje-canchas">Todavía no tenés canchas cargadas.</p>
                )}

                <div className="grid-mis-canchas">
                    {canchas.map((cancha) => {
                        const canchaEliminadaLogicamente = cancha.activo === 0;

                        return (
                        <div
                            key={cancha.id_cancha}
                            className={`tarjeta-cancha ${cancha.estado === 'disponible' ? 'tarjeta-cancha-disponible' : 'tarjeta-cancha-inactiva'} ${canchaEliminadaLogicamente ? 'tarjeta-cancha-baja' : ''}`}
                        >

                            <div className="tarjeta-cancha-imagen">
                                {cancha.foto && !fotosConError.has(cancha.id_cancha) ? (
                                    <img
                                        src={cancha.foto}
                                        alt={cancha.nombre}
                                        onError={() => handleErrorFoto(cancha.id_cancha)}
                                    />
                                ) : (
                                    <div className="tarjeta-cancha-imagen-placeholder">
                                        <div className="cancha-textura-lineas"></div>
                                        <span className="cancha-icono-placeholder">🎾</span>
                                    </div>
                                )}

                                {canchaEliminadaLogicamente ? (
                                    <span className="badge-estado-cancha estado-baja">Dada de baja</span>
                                ) : (
                                    <span className={`badge-estado-cancha estado-${cancha.estado}`}>
                                        {cancha.estado === 'disponible' ? 'Disponible' : 'Inactiva'}
                                    </span>
                                )}

                                {(formatearPrecio(cancha.precio) || formatearPrecio(cancha.precio_nocturno)) && (
                                <span className="badge-precio-cancha">
                                    {formatearPrecio(cancha.precio) && `Día ${formatearPrecio(cancha.precio)}`}
                                    {formatearPrecio(cancha.precio) && formatearPrecio(cancha.precio_nocturno) && ' · '}
                                    {formatearPrecio(cancha.precio_nocturno) && `Noche ${formatearPrecio(cancha.precio_nocturno)}`}
                                </span>
                                    )}

                                <div className="tarjeta-cancha-overlay">
                                    <h3>{cancha.nombre}</h3>
                                    {cancha.tipo && <span className="tarjeta-cancha-tipo-overlay">{cancha.tipo}</span>}
                                </div>
                            </div>

                            <div className="tarjeta-cancha-body">

                                <div className="tarjeta-cancha-stat">
                                    📅 {cancha.turnos_semana} turno{cancha.turnos_semana === 1 ? '' : 's'} esta semana
                                </div>

                                <div className="tarjeta-cancha-acciones-iconos">
                                    {canchaEliminadaLogicamente ? (
                                        <button
                                            type="button"
                                            className="btn-reactivar-cancha"
                                            onClick={() => handleReactivar(cancha)}
                                            disabled={procesandoId === cancha.id_cancha}
                                        >
                                            {procesandoId === cancha.id_cancha ? 'Procesando...' : 'Reactivar'}
                                        </button>
                                    ) : (
                                        <>
                                            <button
                                                type="button"
                                                title="Editar cancha"
                                                aria-label="Editar cancha"
                                                onClick={() => setCanchaEditando({ ...cancha })}
                                            >
                                                ✏️
                                            </button>

                                            <button
                                                type="button"
                                                title={cancha.estado === 'disponible' ? 'Desactivar cancha' : 'Activar cancha'}
                                                aria-label={cancha.estado === 'disponible' ? 'Desactivar cancha' : 'Activar cancha'}
                                                onClick={() => {
                                                    if (cancha.estado === 'disponible') {
                                                        setCanchaDesactivando(cancha);
                                                        setMotivoDesactivarCancha('');
                                                    } else {
                                                        handleToggleEstado(cancha);
                                                    }
                                                }}
                                                disabled={procesandoId === cancha.id_cancha}
                                            >
                                                {cancha.estado === 'disponible' ? '⏸️' : '▶️'}
                                            </button>

                                            <button
                                                type="button"
                                                title="Eliminar cancha"
                                                aria-label="Eliminar cancha"
                                                className="btn-icono-eliminar"
                                                onClick={() => { setCanchaEliminando(cancha); setErrorModal(''); setMotivoBajaCancha(''); }}
                                            >
                                                🗑️
                                            </button>
                                        </>
                                    )}
                                </div>

                                <div className="fila-botones-cancha">
                                    <button
                                        type="button"
                                        className="btn-ver-turnos-principal"
                                        onClick={() => navigate(`/mis-canchas/${cancha.id_cancha}/turnos`)}
                                    >
                                        Ver turnos →
                                    </button>
                                    <button
                                        type="button"
                                        className="btn-nuevo-turno-manual"
                                        onClick={() => handleAbrirNuevoTurno(cancha)}
                                    >
                                        + Nuevo turno
                                    </button>
                                </div>
                            </div>

                        </div>
                        );
                    })}
                </div>

            </div>

            {/* ------------------ Modal Editar ------------------ */}
            {canchaEditando && (
                <div className="overlay-modal" onClick={() => setCanchaEditando(null)}>
                    <div className="modal-cancha" onClick={(e) => e.stopPropagation()}>
                        <h3>Editar cancha</h3>

                        <form onSubmit={handleGuardarEdicion}>
                            <label>Nombre</label>
                            <input
                                type="text"
                                value={canchaEditando.nombre}
                                onChange={(e) => setCanchaEditando({ ...canchaEditando, nombre: e.target.value })}
                                required
                            />

                            <label>Tipo de cancha</label>
                            <input
                                type="text"
                                placeholder="Ej: Cristal, Panorámica, Muro"
                                value={canchaEditando.tipo || ''}
                                onChange={(e) => setCanchaEditando({ ...canchaEditando, tipo: e.target.value })}
                            />

                            <label>Foto de la cancha</label>
                            <input
                                type="file"
                                accept="image/*"
                                onChange={(e) => handleSubirFoto(e, setCanchaEditando, canchaEditando)}
                                disabled={subiendoFoto}
                            />
                            {subiendoFoto && <p className="texto-subiendo-foto">Subiendo imagen...</p>}
                            {canchaEditando.foto && !subiendoFoto && (
                                <img src={canchaEditando.foto} alt="Vista previa" className="preview-foto-cancha" />
                            )}

                            <label>Precio por hora (de día)</label>
                            <input
                                type="number"
                                min="0"
                                placeholder="Ej: 8000"
                                value={canchaEditando.precio || ''}
                                onChange={(e) => setCanchaEditando({ ...canchaEditando, precio: e.target.value })}
                            />

                            <label>Precio por hora nocturno (opcional)</label>
                            <input
                                type="number"
                                min="0"
                                placeholder="Ej: 10000"
                                value={canchaEditando.precio_nocturno || ''}
                                onChange={(e) => setCanchaEditando({ ...canchaEditando, precio_nocturno: e.target.value })}
                            />
                            <p className="ayuda-precio-nocturno">
                                Se cobra a partir del horario nocturno configurado en "Mi Perfil". Dejalo vacío si esta cancha no tiene luces / no cambia de precio.
                            </p>

                            {errorModal && <p className="error-modal-cancha">{errorModal}</p>}

                            <div className="modal-cancha-botones">
                                <button type="button" className="btn-modal-cancelar" onClick={() => setCanchaEditando(null)}>
                                    Cancelar
                                </button>
                                <button type="submit" className="btn-modal-guardar" disabled={guardando}>
                                    {guardando ? 'Guardando...' : 'Guardar cambios'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* ------------------ Modal Agregar ------------------ */}
            {agregandoCancha && (
                <div className="overlay-modal" onClick={() => setAgregandoCancha(false)}>
                    <div className="modal-cancha" onClick={(e) => e.stopPropagation()}>
                        <h3>Agregar cancha</h3>

                        <form onSubmit={handleGuardarNuevaCancha}>
                            <label>Nombre</label>
                            <input
                                type="text"
                                placeholder="Ej: Cancha 5"
                                value={nuevaCancha.nombre}
                                onChange={(e) => setNuevaCancha({ ...nuevaCancha, nombre: e.target.value })}
                                required
                            />

                            <label>Tipo de cancha</label>
                            <input
                                type="text"
                                placeholder="Ej: Cristal, Panorámica, Muro"
                                value={nuevaCancha.tipo}
                                onChange={(e) => setNuevaCancha({ ...nuevaCancha, tipo: e.target.value })}
                            />

                            <label>Foto de la cancha</label>
                            <input
                                type="file"
                                accept="image/*"
                                onChange={(e) => handleSubirFoto(e, setNuevaCancha, nuevaCancha)}
                                disabled={subiendoFoto}
                            />
                            {subiendoFoto && <p className="texto-subiendo-foto">Subiendo imagen...</p>}
                            {nuevaCancha.foto && !subiendoFoto && (
                                <img src={nuevaCancha.foto} alt="Vista previa" className="preview-foto-cancha" />
                            )}

                            <label>Precio por hora (de día)</label>
                            <input
                                type="number"
                                min="0"
                                placeholder="Ej: 8000"
                                value={nuevaCancha.precio}
                                onChange={(e) => setNuevaCancha({ ...nuevaCancha, precio: e.target.value })}
                            />

                            <label>Precio por hora nocturno (opcional)</label>
                            <input
                                type="number"
                                min="0"
                                placeholder="Ej: 10000"
                                value={nuevaCancha.precio_nocturno}
                                onChange={(e) => setNuevaCancha({ ...nuevaCancha, precio_nocturno: e.target.value })}
                            />
                            <p className="ayuda-precio-nocturno">
                                Se cobra a partir del horario nocturno configurado en "Mi Perfil". Dejalo vacío si esta cancha no tiene luces / no cambia de precio.
                            </p>

                            {errorModal && <p className="error-modal-cancha">{errorModal}</p>}

                            <div className="modal-cancha-botones">
                                <button type="button" className="btn-modal-cancelar" onClick={() => setAgregandoCancha(false)}>
                                    Cancelar
                                </button>
                                <button type="submit" className="btn-modal-guardar" disabled={guardando}>
                                    {guardando ? 'Guardando...' : 'Agregar cancha'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* ------------------ Modal Eliminar ------------------ */}
            {canchaEliminando && (
                <div className="overlay-modal" onClick={() => setCanchaEliminando(null)}>
                    <div className="modal-cancha" onClick={(e) => e.stopPropagation()}>
                        <h3>Eliminar cancha</h3>
                        <p>¿Seguro que querés eliminar <strong>{canchaEliminando.nombre}</strong>? Dejará de poder reservarse, pero vas a poder reactivarla cuando quieras desde esta misma pantalla.</p>
                        <p>Si tiene turnos futuros reservados, se van a cancelar y se le va a avisar por correo a cada cliente con el motivo que escribas acá.</p>

                        <label className="label-motivo-baja-cancha">
                            Motivo de la baja (se le va a informar a los clientes afectados)
                            <textarea
                                value={motivoBajaCancha}
                                onChange={(e) => setMotivoBajaCancha(e.target.value)}
                                placeholder="Ej: la cancha va a estar en remodelación por tiempo indeterminado."
                                rows={4}
                            />
                        </label>

                        {errorModal && <p className="error-modal-cancha">{errorModal}</p>}

                        <div className="modal-cancha-botones">
                            <button type="button" className="btn-modal-cancelar" onClick={() => setCanchaEliminando(null)}>
                                Cancelar
                            </button>
                            <button
                                type="button"
                                className="btn-modal-eliminar"
                                onClick={handleEliminar}
                                disabled={guardando || !motivoBajaCancha.trim()}
                            >
                                {guardando ? 'Eliminando...' : 'Sí, eliminar'}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* ------------------ Modal Desactivar (pausa temporal) ------------------ */}
            {canchaDesactivando && (
                <div className="overlay-modal" onClick={() => setCanchaDesactivando(null)}>
                    <div className="modal-cancha" onClick={(e) => e.stopPropagation()}>
                        <h3>Desactivar cancha</h3>
                        <p>¿Seguro que querés desactivar <strong>{canchaDesactivando.nombre}</strong>? Mientras esté desactivada no se va a poder reservar; la podés reactivar cuando quieras desde esta misma pantalla.</p>
                        <p>Si tiene turnos futuros reservados, se van a cancelar y se le va a avisar por correo a cada cliente con el motivo que escribas acá.</p>

                        <label className="label-motivo-baja-cancha">
                            Motivo de la desactivación (se le va a informar a los clientes afectados)
                            <textarea
                                value={motivoDesactivarCancha}
                                onChange={(e) => setMotivoDesactivarCancha(e.target.value)}
                                placeholder="Ej: la red está rota y hay que reemplazarla."
                                rows={4}
                            />
                        </label>

                        <div className="modal-cancha-botones">
                            <button type="button" className="btn-modal-cancelar" onClick={() => setCanchaDesactivando(null)}>
                                Cancelar
                            </button>
                            <button
                                type="button"
                                className="btn-modal-eliminar"
                                onClick={handleConfirmarDesactivar}
                                disabled={procesandoId === canchaDesactivando.id_cancha || !motivoDesactivarCancha.trim()}
                            >
                                {procesandoId === canchaDesactivando.id_cancha ? 'Desactivando...' : 'Sí, desactivar'}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* ------------------ Modal Nuevo turno manual ------------------ */}
            {canchaNuevoTurno && (
                <div className="overlay-modal" onClick={() => setCanchaNuevoTurno(null)}>
                    <div className="modal-cancha modal-nuevo-turno" onClick={(e) => e.stopPropagation()}>
                        <h3>Nuevo turno en {canchaNuevoTurno.nombre}</h3>
                        <p className="texto-ayuda-nuevo-turno">Para cuando el cliente viene directo al club y paga ahí: el turno se crea ya confirmado, sin pasar por Mercado Pago.</p>

                        {!clienteSeleccionado ? (
                            <div className="buscador-cliente-turno">
                                <label>
                                    Buscar cliente (nombre, usuario, correo o teléfono)
                                    <input
                                        type="text"
                                        value={busquedaCliente}
                                        onChange={(e) => setBusquedaCliente(e.target.value)}
                                        placeholder="Empezá a escribir..."
                                        autoFocus
                                    />
                                </label>
                                {buscandoClientes && <p className="mensaje-busqueda-cliente">Buscando...</p>}
                                {!buscandoClientes && busquedaCliente.trim().length >= 2 && resultadosClientes.length === 0 && (
                                    <p className="mensaje-busqueda-cliente">No se encontró ningún cliente registrado con esa búsqueda.</p>
                                )}
                                {resultadosClientes.length > 0 && (
                                    <div className="lista-resultados-cliente">
                                        {resultadosClientes.map((c) => (
                                            <button
                                                type="button"
                                                key={c.id_usuario}
                                                className="item-resultado-cliente"
                                                onClick={() => handleSeleccionarCliente(c)}
                                            >
                                                <strong>{c.nombre} {c.apellido || ''}</strong>
                                                <span>@{c.usuario} · {c.correo}{c.telefono ? ` · ${c.telefono}` : ''}</span>
                                            </button>
                                        ))}
                                    </div>
                                )}
                            </div>
                        ) : (
                            <div className="cliente-elegido-turno">
                                <div>
                                    <strong>{clienteSeleccionado.nombre} {clienteSeleccionado.apellido || ''}</strong>
                                    <span>@{clienteSeleccionado.usuario} · {clienteSeleccionado.correo}{clienteSeleccionado.telefono ? ` · ${clienteSeleccionado.telefono}` : ''}</span>
                                </div>
                                <button type="button" className="btn-cambiar-cliente" onClick={() => setClienteSeleccionado(null)}>
                                    Cambiar
                                </button>
                            </div>
                        )}

                        <div className="fila-form-nuevo-turno">
                            <label>
                                Fecha
                                <input
                                    type="date"
                                    min={new Date().toISOString().slice(0, 10)}
                                    value={formNuevoTurno.fecha}
                                    onChange={(e) => setFormNuevoTurno((prev) => ({ ...prev, fecha: e.target.value }))}
                                />
                            </label>
                            <label>
                                Hora de inicio
                                <input
                                    type="time"
                                    value={formNuevoTurno.hora_inicio}
                                    onChange={(e) => setFormNuevoTurno((prev) => ({ ...prev, hora_inicio: e.target.value }))}
                                />
                            </label>
                        </div>

                        <div className="fila-form-nuevo-turno">
                            <label>
                                Duración
                                <select
                                    value={formNuevoTurno.minutos}
                                    onChange={(e) => setFormNuevoTurno((prev) => ({ ...prev, minutos: Number(e.target.value) }))}
                                >
                                    <option value={60}>1 hora</option>
                                    <option value={90}>1.5 horas</option>
                                    <option value={120}>2 horas</option>
                                </select>
                            </label>
                            <label>
                                Método de pago
                                <select
                                    value={formNuevoTurno.id_metodo}
                                    onChange={(e) => setFormNuevoTurno((prev) => ({ ...prev, id_metodo: Number(e.target.value) }))}
                                >
                                    <option value={1}>Efectivo</option>
                                    <option value={2}>Transferencia</option>
                                    <option value={3}>Tarjeta</option>
                                </select>
                            </label>
                        </div>

                        {errorNuevoTurno && <p className="error-modal-cancha">{errorNuevoTurno}</p>}

                        <div className="modal-cancha-botones">
                            <button type="button" className="btn-modal-cancelar" onClick={() => setCanchaNuevoTurno(null)}>
                                Cancelar
                            </button>
                            <button
                                type="button"
                                className="btn-modal-guardar"
                                onClick={handleCrearTurnoManual}
                                disabled={creandoTurno || !clienteSeleccionado || !formNuevoTurno.fecha || !formNuevoTurno.hora_inicio}
                            >
                                {creandoTurno ? 'Creando...' : 'Crear turno'}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            <Footer />

            <Toast mensaje={toast?.mensaje} tipo={toast?.tipo} onCerrar={() => setToast(null)} />
        </>
    );
}

export default MisCanchas;