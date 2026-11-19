import React, { useState } from 'react';
import ListaTablaAdmin from '../ListaTablaAdmin/ListaTablaAdmin';
import CardsUsuarios from '../CardsUsuarios/CardsUsuarios';
import AdminResumen from '../AdminResumen/AdminResumen';
import AdminResenas from '../AdminResenas/AdminResenas';
import AdminBuscarTurnos from '../AdminBuscarTurnos/AdminBuscarTurnos';
import AdminPlanes from '../AdminPlanes/AdminPlanes';
import AdminNovedades from '../AdminNovedades/AdminNovedades';
import BtnFlotanteWp from '../Button/BtnFlotanteWp/BtnFlotanteWp';
import Footer from '../Footer/Footer';
import NavBar from '../NavBar/NavBar';

const VISTA_CLUBES = 'clubes';
const VISTA_USUARIOS = 'usuarios';
const VISTA_RESENAS = 'resenas';
const VISTA_TURNOS = 'turnos';
const VISTA_PLANES = 'planes';
const VISTA_NOVEDADES = 'novedades';

function PanelAdmin() {
  const [vista, setVista] = useState(VISTA_CLUBES);
  const [refrescarResumen, setRefrescarResumen] = useState(0);

  const dispararRefrescoResumen = () => setRefrescarResumen((r) => r + 1);

  return (
    <div>
        <NavBar/>
        <AdminResumen mostrandoClubes={vista === VISTA_CLUBES} refrescar={refrescarResumen} />
      <div className="botones-alternancia">
        <button
          className={`nav-btn ${vista === VISTA_CLUBES ? 'nav-btn-activo' : ''}`}
          onClick={() => setVista(VISTA_CLUBES)}
        >
          Mostrar Clubes
        </button>
        <button
          className={`nav-btn ${vista === VISTA_USUARIOS ? 'nav-btn-activo' : ''}`}
          onClick={() => setVista(VISTA_USUARIOS)}
        >
          Mostrar Usuarios
        </button>
        <button
          className={`nav-btn ${vista === VISTA_RESENAS ? 'nav-btn-activo' : ''}`}
          onClick={() => setVista(VISTA_RESENAS)}
        >
          Reseñas
        </button>
        <button
          className={`nav-btn ${vista === VISTA_TURNOS ? 'nav-btn-activo' : ''}`}
          onClick={() => setVista(VISTA_TURNOS)}
        >
          Buscar Turno
        </button>
        <button
          className={`nav-btn ${vista === VISTA_PLANES ? 'nav-btn-activo' : ''}`}
          onClick={() => setVista(VISTA_PLANES)}
        >
          Planes
        </button>
        <button
          className={`nav-btn ${vista === VISTA_NOVEDADES ? 'nav-btn-activo' : ''}`}
          onClick={() => setVista(VISTA_NOVEDADES)}
        >
          Novedades
        </button>
        </div>
        {vista === VISTA_CLUBES && <ListaTablaAdmin onCambioEstado={dispararRefrescoResumen} />}
        {vista === VISTA_USUARIOS && <CardsUsuarios onCambioEstado={dispararRefrescoResumen} />}
        {vista === VISTA_RESENAS && <AdminResenas />}
        {vista === VISTA_TURNOS && <AdminBuscarTurnos />}
        {vista === VISTA_PLANES && <AdminPlanes />}
        {vista === VISTA_NOVEDADES && <AdminNovedades />}
        <Footer />
        <div className="contenedor-btnFlotanteWsp">
            <BtnFlotanteWp
                NroCelular={'3814653130'}
            />
        </div>
    </div>
  );
}

export default PanelAdmin;
