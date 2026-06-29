import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import {
    getPedidosPendientes, getMisPedidosEnPreparacion, tomarPedido,
    getHistorialArmador, getEstadisticasArmador,
    solicitarTransferencia, getTransferenciasPendientes,
    aceptarTransferencia, rechazarTransferencia
} from '../../services/pedidoService';
import { getArmadores } from '../../services/usuarioService';
import './Armador.css';

// Estilos compartidos para los títulos de cards que tienen texto largo
const CARD_TITULO_STYLE = {
    fontSize: '12px',
    lineHeight: '1.3',
    wordBreak: 'break-word',
    overflowWrap: 'break-word',
    whiteSpace: 'normal',
};

export default function PanelPedidos() {
    const [seccion, setSeccion] = useState('pedidos');
    const [pedidosPendientes, setPedidosPendientes] = useState([]);
    const [pedidosEnPreparacion, setPedidosEnPreparacion] = useState([]);
    const [historial, setHistorial] = useState([]);
    const [estadisticas, setEstadisticas] = useState(null);
    const [transferenciasPendientes, setTransferenciasPendientes] = useState([]);
    const [armadores, setArmadores] = useState([]);
    const [cargando, setCargando] = useState(true);
    const [error, setError] = useState('');
    const [exito, setExito] = useState('');
    const [modalTransferencia, setModalTransferencia] = useState(null);
    const [armadorDestinoId, setArmadorDestinoId] = useState('');
    const { usuario, cerrarSesion } = useAuth();
    const navigate = useNavigate();

    useEffect(() => { cargarTodo(); }, []);

    const mostrarMensaje = (tipo, texto) => {
        if (tipo === 'exito') setExito(texto);
        else setError(texto);
        setTimeout(() => { setExito(''); setError(''); }, 3000);
    };

    const cargarTodo = async () => {
        try {
            const [pendientes, enPreparacion, hist, stats, transferencias, armsData] = await Promise.all([
                getPedidosPendientes(),
                getMisPedidosEnPreparacion(usuario.idUsuario),
                getHistorialArmador(usuario.idUsuario),
                getEstadisticasArmador(usuario.idUsuario),
                getTransferenciasPendientes(usuario.idUsuario),
                getArmadores()
            ]);
            setPedidosPendientes(pendientes);
            setPedidosEnPreparacion(enPreparacion);
            setHistorial(hist);
            setEstadisticas(stats);
            setTransferenciasPendientes(Array.isArray(transferencias) ? transferencias : []);
            setArmadores(Array.isArray(armsData) ? armsData.filter(a => a.idUsuario !== usuario.idUsuario) : []);
        } catch (err) {
            setError('Error al cargar los pedidos.');
        } finally {
            setCargando(false);
        }
    };

    const handleTomarPedido = async (idPedido) => {
        try {
            await tomarPedido(idPedido, usuario.idUsuario);
            navigate(`/armador/pedidos/${idPedido}/picking`);
        } catch (err) {
            setError('Error al tomar el pedido.');
        }
    };

    const handleAbrirTransferencia = (pedido) => {
        setModalTransferencia(pedido);
        setArmadorDestinoId('');
    };

    const handleEnviarTransferencia = async () => {
        if (!armadorDestinoId) {
            mostrarMensaje('error', 'Seleccioná un armador destino.');
            return;
        }
        try {
            await solicitarTransferencia(modalTransferencia.idPedido, usuario.idUsuario, parseInt(armadorDestinoId));
            mostrarMensaje('exito', 'Solicitud de transferencia enviada correctamente.');
            setModalTransferencia(null);
            cargarTodo();
        } catch (err) {
            mostrarMensaje('error', err.response?.data || 'Error al solicitar la transferencia.');
        }
    };

    const handleAceptarTransferencia = async (idTransferencia) => {
        try {
            await aceptarTransferencia(idTransferencia, usuario.idUsuario);
            mostrarMensaje('exito', 'Transferencia aceptada. El pedido ya está en tu lista.');
            cargarTodo();
        } catch (err) {
            mostrarMensaje('error', err.response?.data || 'Error al aceptar la transferencia.');
        }
    };

    const handleRechazarTransferencia = async (idTransferencia) => {
        try {
            await rechazarTransferencia(idTransferencia, usuario.idUsuario);
            mostrarMensaje('exito', 'Transferencia rechazada.');
            cargarTodo();
        } catch (err) {
            mostrarMensaje('error', err.response?.data || 'Error al rechazar la transferencia.');
        }
    };

    const handleLogout = () => { cerrarSesion(); navigate('/login'); };

    const pedidosUrgentes = pedidosPendientes.filter(pedido => {
        const fecha = new Date(pedido.fechaCreacion);
        return !Number.isNaN(fecha.getTime()) && (Date.now() - fecha.getTime()) > 3 * 60 * 60 * 1000;
    });

    const formatearFecha = (fecha) => {
        if (!fecha) return '-';
        return new Date(fecha).toLocaleString('es-AR', {
            day: '2-digit', month: '2-digit', year: 'numeric',
            hour: '2-digit', minute: '2-digit'
        });
    };

    const formatearPrecio = (precio) => {
        if (!precio && precio !== 0) return '-';
        return `$${precio.toLocaleString('es-AR')}`;
    };

    const getBadgeFranja = (franja) => {
        if (!franja) return null;
        return franja === 'Tarde'
            ? <span className="badge-tarde">🕐 Tarde</span>
            : <span className="badge-noche">🌙 Noche</span>;
    };

    const getBadgeEstadoHistorial = (estado) => {
        const config = {
            'Listo para despacho': { bg: '#5a5aaa', label: 'Listo para despacho' },
            'En camino':           { bg: '#E67E22', label: 'En camino' },
            'Entregado':           { bg: '#2d8c2d', label: 'Entregado' },
            'Cancelado':           { bg: '#c0392b', label: 'Cancelado' },
        };
        const c = config[estado] || { bg: '#aaa', label: estado };
        return <span className="badge-estado-pedido" style={{ background: c.bg, fontSize: '11px' }}>{c.label}</span>;
    };

    return (
        <div className="armador-wrapper">
            <div className="armador-header">
                <div className="armador-header-left">
                    <div className="armador-avatar">👤</div>
                    <span className="armador-bienvenido">
                        Bienvenido, {usuario?.nombre} {usuario?.apellido}
                    </span>
                </div>
                <button className="armador-btn-logout" onClick={handleLogout}>⏻</button>
            </div>

            {error && <p className="armador-error">{error}</p>}
            {exito && <p style={{ background: '#dfd', color: '#2d8c2d', padding: '10px 24px', margin: '8px 24px', borderRadius: '6px', fontSize: '14px' }}>{exito}</p>}

            {/* Alerta de transferencias pendientes */}
            {transferenciasPendientes.length > 0 && (
                <div style={{ background: '#fff3cd', border: '1px solid #E6B800', borderRadius: '8px', padding: '12px 24px', margin: '12px 24px', fontSize: '14px', color: '#856404' }}>
                    <strong>🔄 Tenés {transferenciasPendientes.length} solicitud/es de transferencia pendiente/s.</strong>
                    <button
                        style={{ marginLeft: '12px', background: '#E6B800', border: 'none', padding: '4px 12px', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold', fontSize: '13px' }}
                        onClick={() => setSeccion('transferencias')}
                    >
                        Ver solicitudes
                    </button>
                </div>
            )}

            {/* Dashboard cards */}
            <div className="armador-alertas">
                <div className="dashboard-card dashboard-warning">
                    <div className="alert-title" style={CARD_TITULO_STYLE}>Pedidos pendientes</div>
                    <div className="alert-value">{pedidosPendientes.length}</div>
                    <div className="alert-text">Pedidos nuevos listos para tomar.</div>
                </div>
                <div className={`dashboard-card ${pedidosUrgentes.length > 0 ? 'dashboard-critical' : 'dashboard-ok'}`}>
                    <div className="alert-title" style={CARD_TITULO_STYLE}>Pedidos urgentes</div>
                    <div className="alert-value">{pedidosUrgentes.length}</div>
                    <div className="alert-text">
                        {pedidosUrgentes.length > 0 ? 'Pedidos antiguos que necesitan prioridad.' : 'No hay pedidos urgentes.'}
                    </div>
                </div>
                <div className="dashboard-card dashboard-info">
                    <div className="alert-title" style={CARD_TITULO_STYLE}>En preparación</div>
                    <div className="alert-value">{pedidosEnPreparacion.length}</div>
                    <div className="alert-text">Continuá con los pedidos que ya abriste.</div>
                </div>
                <div className={`dashboard-card ${transferenciasPendientes.length > 0 ? 'dashboard-warning' : 'dashboard-ok'}`}>
                    <div className="alert-title" style={CARD_TITULO_STYLE}>Transferencias</div>
                    <div className="alert-value">{transferenciasPendientes.length}</div>
                    <div className="alert-text">Solicitudes de transferencia pendientes.</div>
                </div>
            </div>

            {/* Tabs */}
            <div className="repartidor-tabs-nav">
                <button className={`repartidor-tab-btn ${seccion === 'pedidos' ? 'activo' : ''}`} onClick={() => setSeccion('pedidos')}>
                    📦 Pedidos
                </button>
                <button className={`repartidor-tab-btn ${seccion === 'transferencias' ? 'activo' : ''}`} onClick={() => setSeccion('transferencias')}>
                    🔄 Transferencias {transferenciasPendientes.length > 0 && `(${transferenciasPendientes.length})`}
                </button>
                <button className={`repartidor-tab-btn ${seccion === 'historial' ? 'activo' : ''}`} onClick={() => setSeccion('historial')}>
                    📋 Historial
                </button>
                <button className={`repartidor-tab-btn ${seccion === 'estadisticas' ? 'activo' : ''}`} onClick={() => setSeccion('estadisticas')}>
                    📊 Estadísticas
                </button>
            </div>

            {cargando ? (
                <p className="armador-cargando">Cargando pedidos...</p>
            ) : (
                <div className="armador-contenido">

                    {/* SECCIÓN: Pedidos */}
                    {seccion === 'pedidos' && (
                        <>
                            {pedidosEnPreparacion.length > 0 && (
                                <div className="armador-seccion">
                                    <h2 className="armador-seccion-titulo">📋 Mis pedidos en preparación</h2>
                                    <div className="pedidos-grid">
                                        {pedidosEnPreparacion.map(pedido => (
                                            <div key={pedido.idPedido} className="pedido-card en-preparacion">
                                                <div className="pedido-card-header">
                                                    <span className="pedido-numero">N° {pedido.idPedido.toString().padStart(8, '0')}</span>
                                                    {getBadgeFranja(pedido.franjaHoraria)}
                                                </div>
                                                <p className="pedido-fecha">{formatearFecha(pedido.fechaCreacion)}</p>
                                                <p className="pedido-items">{pedido.detalles?.length} producto/s</p>
                                                <p className="pedido-precio">{formatearPrecio(pedido.precioTotal)}</p>
                                                <div style={{ display: 'flex', gap: '6px', marginTop: '8px' }}>
                                                    <button
                                                        className="pedido-btn-continuar"
                                                        style={{ flex: 1 }}
                                                        onClick={() => navigate(`/armador/pedidos/${pedido.idPedido}/picking`)}
                                                    >
                                                        CONTINUAR
                                                    </button>
                                                    <button
                                                        className="pedido-btn-transferir"
                                                        onClick={() => handleAbrirTransferencia(pedido)}
                                                        title="Transferir a otro armador"
                                                    >
                                                        🔄
                                                    </button>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}

                            <div className="armador-seccion">
                                <h2 className="armador-seccion-titulo">🟡 Pedidos listos para tomar</h2>
                                {pedidosPendientes.length === 0 ? (
                                    <p className="armador-vacio">No hay pedidos pendientes en este momento.</p>
                                ) : (
                                    <div className="pedidos-grid">
                                        {pedidosPendientes.map(pedido => (
                                            <div key={pedido.idPedido} className={`pedido-card ${pedidosUrgentes.find(u => u.idPedido === pedido.idPedido) ? 'pedido-urgente' : ''}`}>
                                                <div className="pedido-card-header">
                                                    <span className="pedido-numero">N° {pedido.idPedido.toString().padStart(8, '0')}</span>
                                                    {getBadgeFranja(pedido.franjaHoraria)}
                                                </div>
                                                {pedidosUrgentes.find(u => u.idPedido === pedido.idPedido) && (
                                                    <span className="pedido-urgente-badge">🔴 URGENTE</span>
                                                )}
                                                <p className="pedido-fecha">{formatearFecha(pedido.fechaCreacion)}</p>
                                                <p className="pedido-items">{pedido.detalles?.length} producto/s</p>
                                                <p className="pedido-precio">{formatearPrecio(pedido.precioTotal)}</p>
                                                <button className="pedido-btn-aceptar" onClick={() => handleTomarPedido(pedido.idPedido)}>
                                                    TOMAR PEDIDO
                                                </button>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </>
                    )}

                    {/* SECCIÓN: Transferencias */}
                    {seccion === 'transferencias' && (
                        <div className="armador-seccion">
                            <h2 className="armador-seccion-titulo">🔄 Solicitudes de transferencia entrantes</h2>
                            {transferenciasPendientes.length === 0 ? (
                                <p className="armador-vacio">No tenés solicitudes de transferencia pendientes.</p>
                            ) : (
                                <div className="pedidos-grid">
                                    {transferenciasPendientes.map(t => (
                                        <div key={t.idTransferencia} className="pedido-card" style={{ borderColor: '#3a7bd5' }}>
                                            <div className="pedido-card-header">
                                                <span className="pedido-numero">N° {t.numeroPedido}</span>
                                                {getBadgeFranja(t.franjaHoraria)}
                                            </div>
                                            <p className="pedido-fecha" style={{ color: '#3a7bd5', fontWeight: 'bold' }}>
                                                De: {t.armadorOrigen}
                                            </p>
                                            <p className="pedido-items">{t.cantidadItems} producto/s</p>
                                            <p className="pedido-fecha">{t.zona || '-'}</p>
                                            <p style={{ fontSize: '12px', color: '#888', margin: '4px 0 8px' }}>
                                                Solicitado: {formatearFecha(t.fechaSolicitud)}
                                            </p>
                                            <div style={{ display: 'flex', gap: '6px' }}>
                                                <button
                                                    className="pedido-btn-continuar"
                                                    style={{ flex: 1, background: '#2d8c2d' }}
                                                    onClick={() => handleAceptarTransferencia(t.idTransferencia)}
                                                >
                                                    ✓ Aceptar
                                                </button>
                                                <button
                                                    className="pedido-btn-continuar"
                                                    style={{ flex: 1, background: '#c0392b' }}
                                                    onClick={() => handleRechazarTransferencia(t.idTransferencia)}
                                                >
                                                    ✕ Rechazar
                                                </button>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    )}

                    {/* SECCIÓN: Historial */}
                    {seccion === 'historial' && (
                        <div className="armador-seccion">
                            <h2 className="armador-seccion-titulo">📋 Historial de pedidos armados</h2>
                            {historial.length === 0 ? (
                                <p className="armador-vacio">Todavía no armaste ningún pedido.</p>
                            ) : (
                                <table className="historial-tabla">
                                    <thead>
                                        <tr>
                                            <th>N° Pedido</th>
                                            <th>Cliente</th>
                                            <th>Franja</th>
                                            <th>Zona</th>
                                            <th>Productos</th>
                                            <th>💰 Total</th>
                                            <th>Estado</th>
                                            <th>Fecha armado</th>
                                            <th>Faltante</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {historial.map(p => (
                                            <tr key={p.idPedido}>
                                                <td>N° {p.idPedido.toString().padStart(8, '0')}</td>
                                                <td>{p.cliente}</td>
                                                <td>{getBadgeFranja(p.franjaHoraria)}</td>
                                                <td>{p.zona || '-'}</td>
                                                <td>{p.cantidadItems} ítem/s</td>
                                                <td style={{ fontWeight: 'bold', color: '#2d8c2d' }}>{formatearPrecio(p.precioTotal)}</td>
                                                <td>{getBadgeEstadoHistorial(p.estado)}</td>
                                                <td>{formatearFecha(p.fechaModificacion)}</td>
                                                <td>{p.tieneFaltante ? <span style={{ color: '#c0392b', fontWeight: 'bold' }}>⚠️ Sí</span> : <span style={{ color: '#2d8c2d' }}>✅ No</span>}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            )}
                        </div>
                    )}

                    {/* SECCIÓN: Estadísticas */}
                    {seccion === 'estadisticas' && (
                        <div className="armador-seccion">
                            <h2 className="armador-seccion-titulo">📊 Estadísticas del mes — {estadisticas?.mes}</h2>
                            <div className="estadisticas-grid">
                                <div className="estadistica-card">
                                    <div className="estadistica-icono">📦</div>
                                    <div className="estadistica-valor">{estadisticas?.totalMes ?? 0}</div>
                                    <div className="estadistica-label">Pedidos armados este mes</div>
                                </div>
                                <div className="estadistica-card">
                                    <div className="estadistica-icono">⏱️</div>
                                    <div className="estadistica-valor">
                                        {estadisticas?.tiempoPromedioMinutos ?? 0}
                                        <span className="estadistica-unidad">min</span>
                                    </div>
                                    <div className="estadistica-label">Tiempo promedio de armado</div>
                                </div>
                                <div className="estadistica-card">
                                    <div className="estadistica-icono">✅</div>
                                    <div className="estadistica-valor">
                                        {estadisticas?.porcentajeSinFaltantes ?? 0}
                                        <span className="estadistica-unidad">%</span>
                                    </div>
                                    <div className="estadistica-label">Pedidos sin faltantes</div>
                                </div>
                                <div className="estadistica-card">
                                    <div className="estadistica-icono">🏆</div>
                                    <div className="estadistica-valor">{estadisticas?.totalHistorico ?? 0}</div>
                                    <div className="estadistica-label">Total histórico armado</div>
                                </div>
                            </div>
                            {estadisticas?.totalMes === 0 && (
                                <p className="armador-vacio" style={{ marginTop: '20px' }}>
                                    Todavía no armaste pedidos este mes. ¡Las estadísticas aparecerán cuando cierres tu primer pedido del mes!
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
                        <h3 className="modal-titulo" style={{ color: '#3a7bd5' }}>🔄 Transferir pedido</h3>
                        <p className="modal-texto">
                            Vas a transferir el pedido <strong>N° {modalTransferencia.idPedido.toString().padStart(8, '0')}</strong> a otro armador. El otro armador deberá aceptar la transferencia para que sea efectiva.
                        </p>
                        <div className="modal-field">
                            <label>Seleccioná el armador destino</label>
                            <select
                                value={armadorDestinoId}
                                onChange={e => setArmadorDestinoId(e.target.value)}
                                style={{ width: '100%', padding: '10px 12px', border: '1px solid #ccc', borderRadius: '8px', fontSize: '14px' }}
                            >
                                <option value="">Seleccionar armador...</option>
                                {armadores.map(a => (
                                    <option key={a.idUsuario} value={a.idUsuario}>
                                        {a.nombre} {a.apellido}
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
                                disabled={!armadorDestinoId}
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