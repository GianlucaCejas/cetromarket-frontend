import '../../../styles/Shared.css';
import { useState, useEffect } from 'react';
import axios from 'axios';

const API = import.meta.env.VITE_API_URL;

export default function RecuperacionTab() {
    const [solicitudes, setSolicitudes] = useState([]);
    const [cargando, setCargando] = useState(true);
    const [error, setError] = useState('');
    const [exito, setExito] = useState('');
    const [filtro, setFiltro] = useState('pendiente');
    const [passwordVisible, setPasswordVisible] = useState(null);
    const [blanqueando, setBlanqueando] = useState(null);

    useEffect(() => { cargar(); }, [filtro]);

    const mostrarMensaje = (tipo, texto) => {
        if (tipo === 'exito') setExito(texto);
        else setError(texto);
        setTimeout(() => { setExito(''); setError(''); }, 5000);
    };

    const cargar = async () => {
        setCargando(true);
        try {
            const res = await axios.get(`${API}/Recuperacion/solicitudes?estado=${filtro}`);
            setSolicitudes(res.data);
        } catch (err) {
            mostrarMensaje('error', 'Error al cargar solicitudes.');
        } finally {
            setCargando(false);
        }
    };

    const handleBlanquear = async (id) => {
        setBlanqueando(id);
        try {
            const res = await axios.put(`${API}/Recuperacion/${id}/blanquear`);
            setPasswordVisible({
                username: res.data.username,
                password: res.data.passwordTemporal
            });
            cargar();
        } catch (err) {
            mostrarMensaje('error', err.response?.data || 'Error al blanquear la contraseña.');
        } finally {
            setBlanqueando(null);
        }
    };

    const formatearFecha = (fecha) => {
        return new Date(fecha).toLocaleString('es-AR', {
            day: '2-digit', month: '2-digit', year: 'numeric',
            hour: '2-digit', minute: '2-digit'
        });
    };

    return (
        <div className="tab-contenido">
            <div className="tab-header">
                <h2 className="tab-titulo">🔑 Recuperación de Contraseñas</h2>
                <div className="incidencias-filtros">
                    <button className={`btn-filtro ${filtro === 'pendiente' ? 'activo' : ''}`} onClick={() => setFiltro('pendiente')}>
                        Pendientes
                    </button>
                    <button className={`btn-filtro ${filtro === 'resuelta' ? 'activo' : ''}`} onClick={() => setFiltro('resuelta')}>
                        Resueltas
                    </button>
                </div>
            </div>

            {error && <p className="tab-error">{error}</p>}
            {exito && <p className="tab-exito">{exito}</p>}

            {/* Modal contraseña generada */}
            {passwordVisible && (
                <div className="modal-overlay" onClick={() => setPasswordVisible(null)}>
                    <div className="modal-card" onClick={e => e.stopPropagation()}>
                        <h3 className="modal-titulo" style={{ color: '#2d8c2d' }}>✅ Contraseña blanqueada</h3>
                        <p className="modal-texto">
                            Comunicale esta contraseña temporal al usuario <strong>{passwordVisible.username}</strong>:
                        </p>
                        <div style={{ background: '#f5f5f5', border: '2px solid #2d2d2d', borderRadius: '8px', padding: '20px', textAlign: 'center', marginBottom: '16px' }}>
                            <span style={{ fontSize: '26px', fontWeight: 'bold', letterSpacing: '4px', color: '#2d2d2d', fontFamily: 'monospace' }}>
                                {passwordVisible.password}
                            </span>
                        </div>
                        <p style={{ fontSize: '12px', color: '#c0392b', marginBottom: '20px', lineHeight: '1.5' }}>
                            ⚠️ Esta contraseña solo se muestra una vez. Anotala antes de cerrar.<br/>
                            El usuario deberá cambiarla al iniciar sesión.
                        </p>
                        <div className="modal-acciones">
                            <button className="modal-btn-confirmar" style={{ background: '#2d2d2d' }} onClick={() => setPasswordVisible(null)}>
                                Entendido, cerrar
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {cargando ? <p>Cargando...</p> : solicitudes.length === 0 ? (
                <p style={{ color: '#888', padding: '20px 0' }}>
                    No hay solicitudes {filtro === 'pendiente' ? 'pendientes' : 'resueltas'}.
                </p>
            ) : (
                <table className="admin-tabla">
                    <thead>
                        <tr>
                            <th>ID</th>
                            <th>Usuario</th>
                            <th>Nombre</th>
                            <th>Rol</th>
                            <th>Fecha solicitud</th>
                            <th>Estado</th>
                            <th>Acción</th>
                        </tr>
                    </thead>
                    <tbody>
                        {solicitudes.map(s => (
                            <tr key={s.idSolicitud}>
                                <td>{s.idSolicitud}</td>
                                <td><strong>{s.username}</strong></td>
                                <td>{s.nombre}</td>
                                <td><span className="badge-rol">{s.rol}</span></td>
                                <td>{formatearFecha(s.fechaSolicitud)}</td>
                                <td>
                                    <span className={`badge-incidencia ${s.estado === 'pendiente' ? 'pendiente' : 'gestionado'}`}>
                                        {s.estado === 'pendiente' ? '⏳ Pendiente' : '✅ Resuelta'}
                                    </span>
                                </td>
                                <td>
                                    {s.estado === 'pendiente' ? (
                                        <button
                                            className="btn-gestionar"
                                            onClick={() => handleBlanquear(s.idSolicitud)}
                                            disabled={blanqueando === s.idSolicitud}
                                        >
                                            {blanqueando === s.idSolicitud ? 'Procesando...' : 'Blanquear contraseña'}
                                        </button>
                                    ) : (
                                        <span style={{ color: '#aaa', fontSize: '12px' }}>
                                            {formatearFecha(s.fechaResolucion)}
                                        </span>
                                    )}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            )}
        </div>
    );
}