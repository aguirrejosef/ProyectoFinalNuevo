import React, { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import NavBar from '../NavBar/NavBar'
import BtnFlotanteWp from '../Button/BtnFlotanteWp/BtnFlotanteWp'
import Footer from '../Footer/Footer'
import './Novedades.css'
import { apiFetch } from '../../api'

// NOTA: las secciones "Próximamente" (ranking y "Falta Uno") son de EJEMPLO.
// Cuando esas funciones existan de verdad, se conectan a datos reales igual
// que hicimos con turnos. Los ítems de novedades sí son reales: vienen del
// backend (tabla `novedades`), el admin los carga desde su panel.

const SECCIONES = [
  { key: 'torneos', label: 'Torneos', etiqueta: 'COMPETENCIA', bajada: 'Enterate de los próximos torneos organizados por los clubes de la plataforma.' },
  { key: 'noticias', label: 'Noticias', etiqueta: 'ACTUALIDAD', bajada: 'Lo que está pasando en el mundo del pádel, en un solo lugar.' },
  { key: 'promociones', label: 'Promociones', etiqueta: 'DESCUENTOS', bajada: 'Beneficios puntuales de los clubes adheridos, por tiempo limitado.' },
  { key: 'tips', label: 'Tips y Consejos', etiqueta: 'PARA MEJORAR', bajada: 'Técnica, equipamiento y consejos para tu próximo partido.' }
]
 
function Novedades() {
  const navigate = useNavigate();
  const rol = localStorage.getItem('rol');
  const esClub = Number(rol) === 2;

  const [novedades, setNovedades] = useState([]);

  useEffect(() => {
    const cargarNovedades = async () => {
      try {
        const res = await apiFetch('/novedades');
        const data = await res.json();
        if (res.ok) setNovedades(Array.isArray(data) ? data : []);
      } catch (err) {
        console.error('Error al cargar las novedades:', err);
      }
    };
    cargarNovedades();
  }, []);

  return (
    <div className="novedades-pagina">
      <NavBar/>
 
      {/* ------------------ Hero ------------------ */}
      <section className="nov-hero">
        <span className="nov-eyebrow">— NOVEDADES</span>
        <h1 className="nov-hero-titulo">
          Todo lo nuevo, <span className="nov-resaltado">en un solo lugar.</span>
        </h1>
        <p className="nov-hero-subtitulo">
          Torneos, noticias, promociones y funciones nuevas de la plataforma.
        </p>
      </section>
 
      {/* ------------------ Tarjetas destacadas ------------------ */}
      <section className="nov-highlights">
        {SECCIONES.map((s) => (
          <a href={`#${s.key}`} key={s.key} className="nov-highlight-card">
            <h3>{s.label}</h3>
            <span className="nov-highlight-label">{s.etiqueta}</span>
            <p>{s.bajada}</p>
          </a>
        ))}
      </section>
 
      {/* ------------------ Secciones por categoría ------------------ */}
      {SECCIONES.map((seccion) => {
        const items = novedades.filter((n) => n.categoria === seccion.key);
        if (items.length === 0) return null;

        return (
          <section id={seccion.key} key={seccion.key} className="nov-seccion">
            <span className="nov-eyebrow">— {seccion.label.toUpperCase()}</span>
            <div className="nov-grid">
              {items.map((n) => (
                <div key={n.id_novedad} className="nov-card">
                  <span className="nov-card-fecha">{n.fecha_texto}</span>
                  <h4>{n.titulo}</h4>
                  <p>{n.resumen}</p>
                </div>
              ))}
            </div>
          </section>
        );
      })}
 
      {/* ------------------ Ranking (próximamente) ------------------ */}
      <section className="nov-feature">
        <div className="nov-feature-texto">
          <span className="nov-badge-proximamente">PRÓXIMAMENTE</span>
          <span className="nov-eyebrow">• RANKING Y REPUTACIÓN</span>
          <h2>Jugá. Sumá puntos.<br/><span className="nov-resaltado">Ganá reputación.</span></h2>
          <p>Vas a poder ver tu posición en el ranking de tu zona según los partidos que jugaste, con tu porcentaje de victorias y tu puntaje.</p>
        </div>
 
        <div className="nov-feature-visual">
          <div className="nov-mock-header">
            <span>ASÍ SE VA A VER EL RANKING</span>
            <span className="nov-mock-tag">Pádel · Mensual</span>
          </div>
 
          <div className="nov-mock-fila">
            <span className="nov-mock-pos">1</span>
            <span className="nov-mock-avatar">MM</span>
            <div className="nov-mock-info">
              <strong>Matías M.</strong>
              <small>41 PJ · 82% WR</small>
            </div>
            <span className="nov-mock-score">★ 4.8 · 1845</span>
          </div>
 
          <div className="nov-mock-fila">
            <span className="nov-mock-pos">2</span>
            <span className="nov-mock-avatar">JR</span>
            <div className="nov-mock-info">
              <strong>Julieta R.</strong>
              <small>33 PJ · 76% WR</small>
            </div>
            <span className="nov-mock-score">★ 4.7 · 1790</span>
          </div>
 
          <div className="nov-mock-fila">
            <span className="nov-mock-pos">3</span>
            <span className="nov-mock-avatar">FL</span>
            <div className="nov-mock-info">
              <strong>Facundo L.</strong>
              <small>29 PJ · 71% WR</small>
            </div>
            <span className="nov-mock-score">★ 4.6 · 1712</span>
          </div>
        </div>
      </section>
 
      {/* ------------------ Falta Uno (próximamente) ------------------ */}
      <section className="nov-feature nov-feature-invertido">
        <div className="nov-feature-texto">
          <span className="nov-badge-proximamente">PRÓXIMAMENTE</span>
          <span className="nov-eyebrow">• FALTA UNO — COMPLETÁ TU EQUIPO</span>
          <h2>¿Te faltan jugadores?<br/><span className="nov-resaltado">Acá los vas a encontrar.</span></h2>
          <p>Vas a poder abrir tu partido a la comunidad para que otros jugadores cerca tuyo se sumen y completen tu equipo, sin vueltas.</p>
        </div>
 
        <div className="nov-feature-visual">
          <div className="nov-mock-header">
            <span>ASÍ SE VAN A VER LOS PARTIDOS ABIERTOS</span>
          </div>
 
          <div className="nov-mock-partido">
            <div className="nov-mock-partido-info">
              <strong>Pádel 5 · Villa Crespo</strong>
              <small>Un complejo cerca tuyo · Cancha 2</small>
            </div>
            <span className="nov-mock-hora">21:00 <small>HOY</small></span>
          </div>
          <div className="nov-mock-partido-footer">
            <span>Falta 1 · $6.200 c/u</span>
            <button type="button" className="nov-mock-btn" disabled>Sumarme</button>
          </div>
 
          <div className="nov-mock-partido">
            <div className="nov-mock-partido-info">
              <strong>Pádel · Belgrano</strong>
              <small>Club ejemplo · Pádel 1</small>
            </div>
            <span className="nov-mock-hora">19:30 <small>MAR</small></span>
          </div>
          <div className="nov-mock-partido-footer">
            <span>Faltan 2 · $3.200 c/u</span>
            <button type="button" className="nov-mock-btn" disabled>Sumarme</button>
          </div>
        </div>
      </section>
 
      {/* ------------------ CTA para clubes (solo si NO sos club ya) ------------------ */}
      {!esClub && (
        <section className="nov-cta-clubes">
          <div className="nov-cta-texto">
            <span className="nov-eyebrow">— PARA CLUBES</span>
            <h2>Sumá tu club.<br/><span className="nov-resaltado">Nosotros nos ocupamos del resto.</span></h2>
            <p>Publicá tus canchas, gestioná turnos y llegá a más jugadores de tu zona.</p>
            <div className="nov-cta-botones">
              <button type="button" className="nov-btn-primario" onClick={() => navigate('/registro-club')}>
                Registrá tu club →
              </button>
              <button type="button" className="nov-btn-secundario" onClick={() => navigate('/planes')}>
                Ver planes
              </button>
            </div>
          </div>
 
          <ul className="nov-cta-lista">
            <li><strong>Panel</strong> Gestioná reservas, canchas y horarios desde un solo lugar</li>
            <li><strong>Visibilidad</strong> Tu cancha disponible para todos los jugadores de la plataforma</li>
            <li><strong>Simple</strong> Sumá tu club en minutos, sin complicaciones</li>
          </ul>
        </section>
      )}
 
      <div className="contenedor-btnFlotanteWsp">
        <BtnFlotanteWp
          NroCelular={'3814653130'}
        />
      </div>
      <Footer/>
    </div>
  )
}
 
export default Novedades