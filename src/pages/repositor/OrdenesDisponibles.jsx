import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { getOrdenes, tomarOrden } from '../../services/ordenCompraService';
import './Repositor.css';

export default function OrdenesDisponibles() {
    const [ordenesDisponibles, setOrdenesDisponibles] = useState([]);
    const [misOrdenes, setMisOrdenes] = useState([]);
    const [historialOrdenes, setHistorialOrdenes] = useState([]);
    const [seccion, setSeccion] = useState('DISPONIBLES');
    const [cargando, setCargando] = useState(true);
    const [error, setError] = useState('');
    const { usuario, cerrarSesion } = useAuth();
    const navigate = useNavigate();

    useEffect(() => {
        if (!usuario?.idUsuario) return;
        cargarOrdenes();
    }, [usuario?.idUsuario]);

    const esMiOrden = (orden) => {
        if (!orden.repositor || orden.repositor === 'Sin asignar') return false;
        if (orden.repositorId && orden.repositorId === usuario?.idUsuario) return true;
        const repositor = orden.repositor.toLowerCase();
        const nombre = usuario?.nombre?.toLowerCase() || '';
        const apellido = usuario?.apellido?.toLowerCase() || '';
        return repositor.includes(nombre) || repositor.includes(apellido);
    };

    const cargarOrdenes = async () => {
        setCargando(true);
        setError('');
        try {
            const data = await getOrdenes(); // trae todas las órdenes
            const disponibles = data.filter(o => o.estado === 'SOLICITADO' && o.repositor === 'Sin asignar');
            const mis = data.filter(o => esMiOrden(o) && o.estado !== 'DEPOSITO');
            const historial = data.filter(o => esMiOrden(o) && o.estado === 'DEPOSITO');

            setOrdenesDisponibles(disponibles);
            setMisOrdenes(mis);
            setHistorialOrdenes(historial);
        } catch (err) {
            console.error('Error al cargar las órdenes:', err);
            setError(err.message || 'Error al cargar las órdenes.');
        } finally {
            setCargando(false);
        }
    };

    const handleAceptar = async (idOrden) => {
        if (!usuario?.idUsuario) {
            setError('Usuario no autenticado.');
            return;
        }
        try {
            await tomarOrden(idOrden, usuario.idUsuario);
            navigate(`/repositor/ordenes/${idOrden}/checklist`);
        } catch (err) {
            console.error('Error al tomar la orden:', err);
            setError(err.message || 'Error al tomar la orden.');
        }
    };

    const handleVerOrden = (idOrden) => {
        navigate(`/repositor/ordenes/${idOrden}/checklist`);
    };

    const handleLogout = () => {
        cerrarSesion();
        navigate('/login');
    };

    // Botón VOLVER que siempre lleva al panel principal
    const handleVolverAlPanel = () => {
        navigate('/repositor/panel');
    };

    return (
      <div className="repositor-wrapper">
        <div className="repositor-header">
          <div className="repositor-header-left">
            <div className="repositor-avatar">👤</div>
            <span className="repositor-bienvenido">
              Bienvenido, {usuario?.nombre} {usuario?.apellido}
            </span>
          </div>

          <button
            className="repositor-btn-volver"
            onClick={handleVolverAlPanel}
          >
            VOLVER
          </button>

          <button className="repositor-btn-logout" onClick={handleLogout}>
            ⏻
          </button>
        </div>

        <div className="ordenes-secciones">
          <button
            className={`ordenes-seccion ${seccion === "DISPONIBLES" ? "activo" : ""}`}
            onClick={() => setSeccion("DISPONIBLES")}
          >
            ÓRDENES DISPONIBLES
          </button>
          <button
            className={`ordenes-seccion ${seccion === "MIS" ? "activo" : ""}`}
            onClick={() => setSeccion("MIS")}
          >
            MIS ÓRDENES
          </button>
          <button
            className={`ordenes-seccion ${seccion === "HISTORIAL" ? "activo" : ""}`}
            onClick={() => setSeccion("HISTORIAL")}
          >
            HISTORIAL
          </button>
        </div>

        {error && <p className={String(error).toLowerCase().includes('ya ten') ? 'repositor-warning' : 'repositor-error'}>{error}</p>}

        {cargando ? (
          <p className="repositor-cargando">Cargando órdenes...</p>
        ) : seccion === "DISPONIBLES" ? (
          ordenesDisponibles.length === 0 ? (
            <p className="repositor-vacio">
              No hay órdenes disponibles para tomar.
            </p>
          ) : (
            <div className="ordenes-grid">
              {ordenesDisponibles.map((orden) => (
                <div key={orden.idOrdenCompra} className="orden-card">
                  <p className="orden-numero">
                    N° {orden.idOrdenCompra.toString().padStart(8, "0")}
                  </p>
                  <p className="orden-proveedor">
                    PROVEEDOR: {orden.proveedor.toUpperCase()}
                  </p>
                  <button
                    className="orden-btn-aceptar"
                    onClick={() => handleAceptar(orden.idOrdenCompra)}
                    disabled={!usuario?.idUsuario}
                  >
                    ACEPTAR
                  </button>
                </div>
              ))}
            </div>
          )
        ) : seccion === "MIS" ? (
          misOrdenes.length === 0 ? (
            <p className="repositor-vacio">
              No tienes órdenes activas asignadas en este momento.
            </p>
          ) : (
            <div className="ordenes-grid">
              {misOrdenes.map((orden) => (
                <div
                  key={orden.idOrdenCompra}
                  className="orden-card orden-card-assign"
                >
                  <p className="orden-numero">
                    N° {orden.idOrdenCompra.toString().padStart(8, "0")}
                  </p>
                  <p className="orden-proveedor">ESTADO: {orden.estado}</p>
                  <button
                    className="orden-btn-ver"
                    onClick={() => handleVerOrden(orden.idOrdenCompra)}
                  >
                    VER ORDEN
                  </button>
                </div>
              ))}
            </div>
          )
        ) : historialOrdenes.length === 0 ? (
          <p className="repositor-vacio">No tenés órdenes finalizadas aún.</p>
        ) : (
          <div className="ordenes-grid">
            {historialOrdenes.map((orden) => (
              <div
                key={orden.idOrdenCompra}
                className="orden-card orden-card-assign"
              >
                <p className="orden-numero">
                  N° {orden.idOrdenCompra.toString().padStart(8, "0")}
                </p>
                <p className="orden-proveedor">ESTADO: {orden.estado}</p>
                <p className="orden-proveedor">
                  PROVEEDOR: {orden.proveedor.toUpperCase()}
                </p>
                <button
                  className="orden-btn-ver"
                  onClick={() => handleVerOrden(orden.idOrdenCompra)}
                >
                  VER ORDEN
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    );
}
