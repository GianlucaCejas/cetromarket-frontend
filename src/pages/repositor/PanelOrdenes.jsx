import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import {
    getOrdenes, tomarOrden, getEstadisticasRepositor,
    solicitarTransferenciaOrden, getTransferenciasPendientesOrden,
    aceptarTransferenciaOrden, rechazarTransferenciaOrden,
    getRepositores
} from '../../services/ordenCompraService';
import './Repositor.css';

// Estilos compartidos para títulos de cards con texto largo
const CARD_TITULO_STYLE = {
    fontSize: '12px',
    lineHeight: '1.3',
    wordBreak: 'break-word',
    overflowWrap: 'break-word',
    whiteSpace: 'normal',
};

export default function PanelOrdenes() {
    const [ordenes, setOrdenes] = useState([]);
    const [estadisticas, setEstadisticas] = useState(null);
    const [transferenciasPendientes, setTransferenciasPendientes] = useState([]);
    const [repositores, setRepositores] = useState([]);
    const [cargando, setCargando] = useState(true);
    const [error, setError] = useState('');
    const [exito, setExito] = useState('');
    const [seccion, setSeccion] = useState('dashboard');
    const [modalTransferencia, setModalTransferencia] = useState(null);
    const [repositorDestinoId, setRepositorDestinoId] = useState('');
    const { usuario, cerrarSesion } = useAuth();
    const navigate = useNavigate();

    useEffect(() => {
        if (!usuario?.idUsuario) return;
        cargarTodo();
    }, [usuario?.idUsuario]);

    const mostrarMensaje = (tipo, texto) => {
        if (tipo === 'exito') setExito(texto);
        else setError(texto);
        setTimeout(() => { setExito(''); setError(''); }, 3000);
    };

    const cargarTodo = async () => {
        setCargando(true);
        setError('');
        try {
            const [data, stats, transferencias, repos] = await Promise.all([
                getOrdenes(),
                getEstadisticasRepositor(usuario.idUsuario),
                getTransferenciasPendientesOrden(usuario.idUsuario),
                getRepositores()
            ]);
            setOrdenes(Array.isArray(data) ? data : []);
            setEstadisticas(stats);
            setTransferenciasPendientes(Array.isArray(transferencias) ? transferencias : []);
            setRepositores(Array.isArray(repos)
                ? repos.filter(r => r.idUsuario !== usuario.idUsuario)
                : []);
        } catch (err) {
            setError(err.message || 'Error al cargar las órdenes.');
        } finally {
            setCargando(false);
        }
    };

    const esMiOrden = (orden) => {
        if (!orden.repositor || orden.repositor === 'Sin asignar') return false;
        if (orden.repositorId && orden.repositorId === usuario?.idUsuario) return true;
        const nombre = usuario?.nombre?.toLowerCase() || '';
        const apellido = usuario?.apellido?.toLowerCase() || '';
        const repositor = orden.repositor.toLowerCase();
        return repositor.includes(nombre) || repositor.includes(apellido);
    };

    const handleLogout = () => { cerrarSesion(); navigate('/login'); };

    const handleAceptar = async (idOrden) => {
        if (!usuario?.idUsuario) { setError('Usuario no autenticado.'); return; }
        try {
            await tomarOrden(idOrden, usuario.idUsuario);
            await cargarTodo();
            navigate(`/repositor/ordenes/${idOrden}/checklist`);
        } catch (err) {
            setError(err.message || 'Error al tomar la orden.');
        }
    };

    const handleEnviarTransferencia = async () => {
        if (!repositorDestinoId) {
            mostrarMensaje('error', 'Seleccioná un repositor destino.');
            return;
        }
        try {
            await solicitarTransferenciaOrden(modalTransferencia.idOrdenCompra, usuario.idUsuario, parseInt(repositorDestinoId));
            mostrarMensaje('exito', 'Solicitud de transferencia enviada correctamente.');
            setModalTransferencia(null);
            setRepositorDestinoId('');
            cargarTodo();
        } catch (err) {
            mostrarMensaje('error', err.response?.data || 'Error al solicitar la transferencia.');
        }
    };

    const handleAceptarTransferencia = async (idTransferencia) => {
        try {
            await aceptarTransferenciaOrden(idTransferencia, usuario.idUsuario);
            mostrarMensaje('exito', 'Transferencia aceptada. La orden ya está en tu lista.');
            cargarTodo();
        } catch (err) {
            mostrarMensaje('error', err.response?.data || 'Error al aceptar la transferencia.');
        }
    };

    const handleRechazarTransferencia = async (idTransferencia) => {
        try {
            await rechazarTransferenciaOrden(idTransferencia, usuario.idUsuario);
            mostrarMensaje('exito', 'Transferencia rechazada.');
            cargarTodo();
        } catch (err) {
            mostrarMensaje('error', err.response?.data || 'Error al rechazar la transferencia.');
        }
    };

    const ordenesDisponibles = ordenes.filter(o => o.estado === 'SOLICITADO' && o.repositor === 'Sin asignar');
    const misOrdenesActivas  = ordenes.filter(o => esMiOrden(o) && o.estado !== 'DEPOSITO');
    const historialOrdenes   = ordenes.filter(o => esMiOrden(o) && o.estado === 'DEPOSITO');

    const getBadgeEstado = (estado) => {
        const config = {
            'SOLICITADO':         { bg: '#aaa',    label: 'Solicitado' },
            'LISTO PARA RETIRAR': { bg: '#E6B800', label: 'Listo para retirar' },
            'DEPOSITO':           { bg: '#2d8c2d', label: 'En depósito' },
        };
        const c = config[estado] || { bg: '#aaa', label: estado };
        return <span className="badge-estado-pedido" style={{ background: c.bg }}>{c.label}</span>;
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
                <button className="repositor-btn-logout" onClick={handleLogout}>⏻</button>
            </div>

            {error && <p className="repositor-error">{error}</p>}
            {exito && <p className="repositor-success">{exito}</p>}

            {/* Alerta de transferencias pendientes */}
            {transferenciasPendientes.length > 0 && (
                <div style={{ background: '#fff3cd', border: '1px solid #E6B800', borderRadius: '8px', padding: '12px 24px', margin: '12px 24px', fontSize: '14px', color: '#856404', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <strong>🔄 Tenés {transferenciasPendientes.length} solicitud/es de transferencia pendiente/s.</strong>
                    <button
                        style={{ background: '#E6B800', border: 'none', padding: '4px 12px', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold', fontSize: '13px' }}
                        onClick={() => setSeccion('transferencias')}
                    >
                        Ver solicitudes
                    </button>
                </div>
            )}

            {/* Dashboard cards */}
            <div className="dashboard-cards">
                <div className={`dashboard-card ${ordenesDisponibles.length > 0 ? 'dashboard-warning' : 'dashboard-ok'}`}>
                    <div className="dashboard-card-title" style={CARD_TITULO_STYLE}>Órdenes disponibles</div>
                    <strong>{ordenesDisponibles.length}</strong>
                    <p>{ordenesDisponibles.length > 0 ? 'Hay órdenes sin repositor asignado.' : 'No hay órdenes disponibles.'}</p>
                </div>
                <div className={`dashboard-card ${misOrdenesActivas.length > 0 ? 'dashboard-info' : 'dashboard-ok'}`}>
                    <div className="dashboard-card-title" style={CARD_TITULO_STYLE}>Mis órdenes activas</div>
                    <strong>{misOrdenesActivas.length}</strong>
                    <p>{misOrdenesActivas.length > 0 ? 'Tenés órdenes en curso.' : 'No tenés órdenes activas.'}</p>
                </div>
                <div className={`dashboard-card ${transferenciasPendientes.length > 0 ? 'dashboard-warning' : 'dashboard-ok'}`}>
                    <div className="dashboard-card-title" style={CARD_TITULO_STYLE}>Transferencias</div>
                    <strong>{transferenciasPendientes.length}</strong>
                    <p>Solicitudes de transferencia pendientes.</p>
                </div>
            </div>

            {/* Tabs */}
            <div className="repositor-tabs" style={{ marginTop: '20px', flexWrap: 'wrap' }}>
                <button className={`repositor-tab ${seccion === 'dashboard' ? 'activo' : ''}`} onClick={() => setSeccion('dashboard')} style={{ flexGrow: 1, minWidth: '140px' }}>
                    📦 Disponibles
                </button>
                <button className={`repositor-tab ${seccion === 'activas' ? 'activo' : ''}`} onClick={() => setSeccion('activas')} style={{ flexGrow: 1, minWidth: '140px' }}>
                    🔄 Mis órdenes
                </button>
                <button className={`repositor-tab ${seccion === 'transferencias' ? 'activo' : ''}`} onClick={() => setSeccion('transferencias')} style={{ flexGrow: 1, minWidth: '140px' }}>
                    📨 Transferencias {transferenciasPendientes.length > 0 && `(${transferenciasPendientes.length})`}
                </button>
                <button className={`repositor-tab ${seccion === 'historial' ? 'activo' : ''}`} onClick={() => setSeccion('historial')} style={{ flexGrow: 1, minWidth: '140px' }}>
                    ✅ Historial
                </button>
                <button className={`repositor-tab ${seccion === 'estadisticas' ? 'activo' : ''}`} onClick={() => setSeccion('estadisticas')} style={{ flexGrow: 1, minWidth: '140px' }}>
                    📊 Estadísticas
                </button>
            </div>

            {cargando ? (
                <p className="repositor-cargando">Cargando...</p>
            ) : (
                <div style={{ padding: '24px' }}>

                    {/* Órdenes disponibles */}
                    {seccion === 'dashboard' && (
                        ordenesDisponibles.length === 0 ? (
                            <p className="repositor-vacio">No hay órdenes disponibles para tomar.</p>
                        ) : (
                            <div className="ordenes-grid">
                                {ordenesDisponibles.map(orden => (
                                    <div key={orden.idOrdenCompra} className="orden-card">
                                        <div className="orden-numero">N° {orden.idOrdenCompra.toString().padStart(8, '0')}</div>
                                        <div className="orden-proveedor">🏭 {orden.proveedor}</div>
                                        <div style={{ marginBottom: '14px' }}>{getBadgeEstado(orden.estado)}</div>
                                        <button className="orden-btn-aceptar" onClick={() => handleAceptar(orden.idOrdenCompra)}>
                                            TOMAR ORDEN
                                        </button>
                                    </div>
                                ))}
                            </div>
                        )
                    )}

                    {/* Mis órdenes activas */}
                    {seccion === 'activas' && (
                        misOrdenesActivas.length === 0 ? (
                            <p className="repositor-vacio">No tenés órdenes activas en este momento.</p>
                        ) : (
                            <div className="ordenes-grid">
                                {misOrdenesActivas.map(orden => (
                                    <div key={orden.idOrdenCompra} className="orden-card">
                                        <div className="orden-numero">N° {orden.idOrdenCompra.toString().padStart(8, '0')}</div>
                                        <div className="orden-proveedor">🏭 {orden.proveedor}</div>
                                        <div style={{ marginBottom: '10px' }}>{getBadgeEstado(orden.estado)}</div>
                                        <div style={{ display: 'flex', gap: '6px' }}>
                                            <button
                                                className="orden-btn-ver"
                                                style={{ flex: 1 }}
                                                onClick={() => navigate(`/repositor/ordenes/${orden.idOrdenCompra}/checklist`)}
                                            >
                                                CONTINUAR
                                            </button>
                                            <button
                                                style={{ background: '#3a7bd5', color: 'white', border: 'none', padding: '8px 12px', borderRadius: '6px', cursor: 'pointer', fontSize: '14px' }}
                                                onClick={() => { setModalTransferencia(orden); setRepositorDestinoId(''); }}
                                                title="Transferir a otro repositor"
                                            >
                                                🔄
                                            </button>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )
                    )}

                    {/* Transferencias entrantes */}
                    {seccion === 'transferencias' && (
                        transferenciasPendientes.length === 0 ? (
                            <p className="repositor-vacio">No tenés solicitudes de transferencia pendientes.</p>
                        ) : (
                            <div className="ordenes-grid">
                                {transferenciasPendientes.map(t => (
                                    <div key={t.idTransferencia} className="orden-card" style={{ borderColor: '#3a7bd5' }}>
                                        <div className="orden-numero">N° {t.numeroOrden}</div>
                                        <div className="orden-proveedor">🏭 {t.proveedor}</div>
                                        <p style={{ fontSize: '13px', color: '#3a7bd5', fontWeight: 'bold', margin: '4px 0' }}>
                                            De: {t.repositorOrigen}
                                        </p>
                                        <p style={{ fontSize: '12px', color: '#888', margin: '4px 0 10px' }}>
                                            {t.cantidadItems} ítem/s
                                        </p>
                                        <div style={{ display: 'flex', gap: '6px' }}>
                                            <button
                                                style={{ flex: 1, background: '#2d8c2d', color: 'white', border: 'none', padding: '8px', borderRadius: '6px', cursor: 'pointer', fontWeight: 'bold', fontSize: '13px' }}
                                                onClick={() => handleAceptarTransferencia(t.idTransferencia)}
                                            >
                                                ✓ Aceptar
                                            </button>
                                            <button
                                                style={{ flex: 1, background: '#c0392b', color: 'white', border: 'none', padding: '8px', borderRadius: '6px', cursor: 'pointer', fontWeight: 'bold', fontSize: '13px' }}
                                                onClick={() => handleRechazarTransferencia(t.idTransferencia)}
                                            >
                                                ✕ Rechazar
                                            </button>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )
                    )}

                    {/* Historial */}
                    {seccion === 'historial' && (
                        historialOrdenes.length === 0 ? (
                            <p className="repositor-vacio">Todavía no completaste ninguna orden.</p>
                        ) : (
                            <table className="panel-tabla">
                                <thead>
                                    <tr>
                                        <th>N° Orden</th>
                                        <th>Proveedor</th>
                                        <th>Estado</th>
                                        <th>Acción</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {historialOrdenes.map(orden => (
                                        <tr key={orden.idOrdenCompra}>
                                            <td>N° {orden.idOrdenCompra.toString().padStart(8, '0')}</td>
                                            <td>{orden.proveedor}</td>
                                            <td>{getBadgeEstado(orden.estado)}</td>
                                            <td>
                                                <button
                                                    className="orden-btn-ver small"
                                                    onClick={() => navigate(`/repositor/ordenes/${orden.idOrdenCompra}/checklist`)}
                                                >
                                                    VER
                                                </button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        )
                    )}

                    {/* Estadísticas */}
                    {seccion === 'estadisticas' && (
                        <div>
                            <h2 style={{ fontSize: '18px', color: '#333', marginBottom: '20px' }}>
                                📊 Estadísticas del mes — {estadisticas?.mes}
                            </h2>
                            <div className="estadisticas-grid">
                                <div className="estadistica-card">
                                    <div className="estadistica-icono">📋</div>
                                    <div className="estadistica-valor">{estadisticas?.totalMes ?? 0}</div>
                                    <div className="estadistica-label">Órdenes procesadas este mes</div>
                                </div>
                                <div className="estadistica-card">
                                    <div className="estadistica-icono">⏱️</div>
                                    <div className="estadistica-valor">
                                        {estadisticas?.tiempoPromedioMinutos ?? 0}
                                        <span className="estadistica-unidad">min</span>
                                    </div>
                                    <div className="estadistica-label">Tiempo promedio por orden</div>
                                </div>
                                <div className="estadistica-card">
                                    <div className="estadistica-icono">✅</div>
                                    <div className="estadistica-valor">
                                        {estadisticas?.porcentajeSinDiferencias ?? 0}
                                        <span className="estadistica-unidad">%</span>
                                    </div>
                                    <div className="estadistica-label">Órdenes sin diferencias</div>
                                </div>
                                <div className="estadistica-card">
                                    <div className="estadistica-icono">🏆</div>
                                    <div className="estadistica-valor">{estadisticas?.totalHistorico ?? 0}</div>
                                    <div className="estadistica-label">Total histórico de órdenes</div>
                                </div>
                            </div>
                            {estadisticas?.totalMes === 0 && (
                                <p className="repositor-vacio" style={{ marginTop: '20px' }}>
                                    Todavía no procesaste órdenes este mes. ¡Las estadísticas aparecerán cuando completes tu primera orden del mes!
                                </p>
                            )}
                        </div>
                    )}

                </div>
            )}

            {/* Modal de transferencia */}
            {modalTransferencia && (
                <div className="modal-overlay" onClick={() => setModalTransferencia(null)}>
                    <div className="modal-card" onClick={e => e.stopPropagation()}>
                        <h3 className="modal-titulo" style={{ color: '#3a7bd5' }}>🔄 Transferir orden</h3>
                        <p className="modal-texto">
                            Vas a transferir la orden <strong>N° {modalTransferencia.idOrdenCompra.toString().padStart(8, '0')}</strong> de <strong>{modalTransferencia.proveedor}</strong>. El otro repositor deberá aceptar para que sea efectiva.
                        </p>
                        <div className="modal-field">
                            <label>Seleccioná el repositor destino</label>
                            <select
                                value={repositorDestinoId}
                                onChange={e => setRepositorDestinoId(e.target.value)}
                                style={{ width: '100%', padding: '10px 12px', border: '1px solid #ccc', borderRadius: '8px', fontSize: '14px' }}
                            >
                                <option value="">Seleccionar repositor...</option>
                                {repositores.map(r => (
                                    <option key={r.idUsuario} value={r.idUsuario}>
                                        {r.nombre} {r.apellido}
                                    </option>
                                ))}
                            </select>
                        </div>
                        <div className="modal-acciones">
                            <button className="modal-btn-cancelar" onClick={() => setModalTransferencia(null)}>
                                Cancelar
                            </button>
                            <button
                                className="modal-btn-confirmar"
                                style={{ background: '#3a7bd5' }}
                                onClick={handleEnviarTransferencia}
                                disabled={!repositorDestinoId}
                            >
                                Enviar solicitud
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}