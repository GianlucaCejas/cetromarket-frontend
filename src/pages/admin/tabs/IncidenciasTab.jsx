import '../../../styles/Shared.css';
import { useState, useEffect } from 'react';
import axios from 'axios';
import { getOrdenes, getOrden } from '../../../services/ordenCompraService';

const API = import.meta.env.VITE_API_URL;

export default function IncidenciasTab({ onGestionar }) {
    const [subseccion, setSubseccion] = useState('pedidos');
    const [faltantes, setFaltantes] = useState([]);
    const [faltantesTodos, setFaltantesTodos] = useState([]);
    const [ordenesIncidencia, setOrdenesIncidencia] = useState([]);
    const [detalleOrden, setDetalleOrden] = useState(null);
    const [cargando, setCargando] = useState(true);
    const [cargandoDetalle, setCargandoDetalle] = useState(false);
    const [error, setError] = useState('');
    const [exito, setExito] = useState('');
    const [filtro, setFiltro] = useState('pendiente');

    useEffect(() => { cargar(); }, [subseccion, filtro]);

    const cargar = async () => {
        setCargando(true);
        setError('');
        setExito('');
        try {
            if (subseccion === 'pedidos') {
                const [resFiltrado, resTodos] = await Promise.all([
                    axios.get(`${API}/Faltantes?estado=${filtro}`),
                    axios.get(`${API}/Faltantes`),
                ]);
                setFaltantes(Array.isArray(resFiltrado.data) ? resFiltrado.data : []);
                setFaltantesTodos(Array.isArray(resTodos.data) ? resTodos.data : []);
            } else {
                const todas = await getOrdenes();
                const ordenes = Array.isArray(todas) ? todas : [];
                const incidencias = ordenes.filter(orden => {
                    const items = orden.productos || orden.items || [];
                    return Array.isArray(items) && items.some(item => {
                        const solicitado = item.cantidadSolicitada ?? item.cantidad ?? 0;
                        const recibido = item.cantidadRecibida ?? 0;
                        return typeof solicitado === 'number' && typeof recibido === 'number' && recibido < solicitado;
                    });
                });
                setOrdenesIncidencia(incidencias);
            }
        } catch (err) {
            setError('Error al cargar incidencias.');
        } finally {
            setCargando(false);
        }
    };

    const handleGestionar = async (faltante) => {
        try {
            await axios.put(`${API}/Faltantes/${faltante.idFaltante}/gestionar`);
            setExito('Incidencia gestionada. Redirigiendo a crear orden de compra...');
            setTimeout(() => {
                if (onGestionar) onGestionar(faltante.productoId, faltante.proveedorId);
            }, 1000);
            cargar();
        } catch (err) {
            setError(err.response?.data || 'Error al gestionar la incidencia.');
        }
    };

    const formatearFecha = (fecha) => {
        return new Date(fecha).toLocaleString('es-AR', {
            day: '2-digit', month: '2-digit', year: 'numeric',
            hour: '2-digit', minute: '2-digit'
        });
    };

    const getBadgeEstado = (estado) => {
        const colores = {
            'SOLICITADO': '#f0ad4e',
            'LISTO PARA RETIRAR': '#5bc0de',
            'DEPOSITO': '#5cb85c',
            'CERRADO': '#777',
        };
        return (
            <span className="badge-estado-orden" style={{ background: colores[estado] || '#999' }}>
                {estado}
            </span>
        );
    };

    const getNombreProducto = (item) => {
        return item.producto || item.nombre || item.productoNombre || 'Producto';
    };

    const getIncidenciasDeItems = (items) => {
        if (!Array.isArray(items)) return [];
        return items.filter(item => {
            const solicitado = item.cantidadSolicitada ?? item.cantidad ?? 0;
            const recibido = item.cantidadRecibida ?? 0;
            return typeof solicitado === 'number' && typeof recibido === 'number' && recibido < solicitado;
        });
    };

    const abrirDetalleOrden = async (idOrdenCompra) => {
        setCargandoDetalle(true);
        setError('');
        setDetalleOrden(null);
        try {
            const detalle = await getOrden(idOrdenCompra);
            setDetalleOrden(detalle);
        } catch (err) {
            setError('Error al cargar detalle de la orden.');
        } finally {
            setCargandoDetalle(false);
        }
    };

    const cerrarDetalleOrden = () => {
        setDetalleOrden(null);
        setError('');
    };

    // Stats calculadas para cada subsección
    const pendientesCount   = faltantesTodos.filter(f => f.estado === 'pendiente').length;
    const gestionadasCount  = faltantesTodos.filter(f => f.estado === 'gestionado').length;
    const proveedoresAfect  = [...new Set(ordenesIncidencia.map(o => o.proveedor || o.proveedorNombre))].length;

    return (
        <div className="tab-contenido">
            <div className="tab-header" style={{ gap: '16px', flexWrap: 'wrap' }}>
                <h2 className="tab-titulo">⚠️ Incidencias</h2>
                <div className="incidencias-tabs">
                    <button
                        className={`incidencias-tab-btn ${subseccion === 'pedidos' ? 'activo' : ''}`}
                        onClick={() => { setSubseccion('pedidos'); setFiltro('pendiente'); }}
                    >
                        Incidencias de Pedidos
                    </button>
                    <button
                        className={`incidencias-tab-btn ${subseccion === 'proveedores' ? 'activo' : ''}`}
                        onClick={() => setSubseccion('proveedores')}
                    >
                        Incidencias de Proveedores
                    </button>
                </div>
            </div>

            {error && <p className="tab-error">{error}</p>}
            {exito && <p className="tab-exito">{exito}</p>}

            {/* ── INCIDENCIAS DE PEDIDOS ── */}
            {subseccion === 'pedidos' && (
                <>
                    {/* Mini dashboard – Pedidos */}
                    <div className="incidencias-resumen" style={{ marginTop: '12px' }}>
                        <div className="dashboard-card dashboard-warning" style={{ display: 'inline-flex', minWidth: '200px', marginRight: '12px' }}>
                            <div className="alert-title">Pendientes</div>
                            <div className="alert-value">{pendientesCount}</div>
                            <div className="alert-text">Faltantes sin gestionar.</div>
                        </div>
                        <div className="dashboard-card dashboard-info" style={{ display: 'inline-flex', minWidth: '200px', marginRight: '12px' }}>
                            <div className="alert-title">Gestionadas</div>
                            <div className="alert-value">{gestionadasCount}</div>
                            <div className="alert-text">Faltantes ya resueltos.</div>
                        </div>
                        <div className="dashboard-card dashboard-ok" style={{ display: 'inline-flex', minWidth: '200px' }}>
                            <div className="alert-title">Total histórico</div>
                            <div className="alert-value">{pendientesCount + gestionadasCount}</div>
                            <div className="alert-text">Incidencias registradas.</div>
                        </div>
                    </div>

                    <div className="incidencias-filtros" style={{ marginTop: '16px' }}>
                        <button
                            className={`btn-filtro ${filtro === 'pendiente' ? 'activo' : ''}`}
                            onClick={() => setFiltro('pendiente')}
                        >
                            Pendientes
                        </button>
                        <button
                            className={`btn-filtro ${filtro === 'gestionado' ? 'activo' : ''}`}
                            onClick={() => setFiltro('gestionado')}
                        >
                            Gestionadas
                        </button>
                    </div>

                    {cargando ? <p>Cargando...</p> : faltantes.length === 0 ? (
                        <p style={{ color: '#888', padding: '20px 0' }}>
                            No hay incidencias {filtro === 'pendiente' ? 'pendientes' : 'gestionadas'}.
                        </p>
                    ) : (
                        <table className="admin-tabla">
                            <thead>
                                <tr>
                                    <th>ID</th>
                                    <th>Pedido</th>
                                    <th>Cliente</th>
                                    <th>Producto faltante</th>
                                    <th>Cantidad</th>
                                    <th>Armador</th>
                                    <th>Fecha</th>
                                    <th>Estado</th>
                                    <th>Acción</th>
                                </tr>
                            </thead>
                            <tbody>
                                {faltantes.map(f => (
                                    <tr key={f.idFaltante}>
                                        <td>{f.idFaltante}</td>
                                        <td>N° {f.idPedido.toString().padStart(8, '0')}</td>
                                        <td>{f.cliente}</td>
                                        <td><strong>{f.producto}</strong></td>
                                        <td>{f.cantidadSolicitada}</td>
                                        <td>{f.armador}</td>
                                        <td>{formatearFecha(f.fechaCreacion)}</td>
                                        <td>
                                            <span className={`badge-incidencia ${f.estado}`}>
                                                {f.estado === 'pendiente' ? '⚠️ Pendiente' : '✅ Gestionado'}
                                            </span>
                                        </td>
                                        <td>
                                            {f.estado === 'pendiente' ? (
                                                <button
                                                    className="btn-gestionar"
                                                    onClick={() => handleGestionar(f)}
                                                >
                                                    Gestionar
                                                </button>
                                            ) : (
                                                <span style={{ color: '#aaa', fontSize: '12px' }}>
                                                    {formatearFecha(f.fechaGestion)}
                                                </span>
                                            )}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    )}
                </>
            )}

            {/* ── INCIDENCIAS DE PROVEEDORES ── */}
            {subseccion === 'proveedores' && (
                <>
                    {/* Mini dashboard – Proveedores */}
                    <div className="incidencias-resumen" style={{ marginTop: '12px' }}>
                        <div className="dashboard-card dashboard-info" style={{ display: 'inline-flex', minWidth: '220px', marginRight: '12px' }}>
                            <div className="alert-title">Órdenes con discrepancias</div>
                            <div className="alert-value">{ordenesIncidencia.length}</div>
                            <div className="alert-text">Órdenes con recepción menor a lo solicitado.</div>
                        </div>
                        <div className="dashboard-card dashboard-warning" style={{ display: 'inline-flex', minWidth: '220px' }}>
                            <div className="alert-title">Proveedores afectados</div>
                            <div className="alert-value">{proveedoresAfect}</div>
                            <div className="alert-text">Proveedores con al menos una orden discrepante.</div>
                        </div>
                    </div>

                    {cargando ? <p>Cargando...</p> : ordenesIncidencia.length === 0 ? (
                        <p style={{ color: '#888', padding: '20px 0' }}>
                            No se encontraron órdenes de compra con diferencias entre solicitado y recibido.
                        </p>
                    ) : (
                        <table className="admin-tabla">
                            <thead>
                                <tr>
                                    <th>Orden</th>
                                    <th>Proveedor</th>
                                    <th>Fecha</th>
                                    <th>Estado</th>
                                    <th>Items con incidencia</th>
                                    <th>Acción</th>
                                </tr>
                            </thead>
                            <tbody>
                                {ordenesIncidencia.map(orden => {
                                    const items = orden.productos || orden.items || [];
                                    const incidencias = getIncidenciasDeItems(items);
                                    return (
                                        <tr key={orden.idOrdenCompra}>
                                            <td>{orden.idOrdenCompra}</td>
                                            <td>{orden.proveedor || orden.proveedorNombre || 'Proveedor desconocido'}</td>
                                            <td>{formatearFecha(orden.fechaCreacion)}</td>
                                            <td>{getBadgeEstado(orden.estado)}</td>
                                            <td>{incidencias.length}</td>
                                            <td>
                                                <button
                                                    type="button"
                                                    className="btn-detalle"
                                                    onClick={() => abrirDetalleOrden(orden.idOrdenCompra)}
                                                >
                                                    Ver detalle
                                                </button>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    )}
                </>
            )}

            {/* Modal detalle orden proveedor */}
            {detalleOrden && (
                <div className="modal-overlay" onClick={cerrarDetalleOrden}>
                    <div className="modal-card modal-grande" onClick={e => e.stopPropagation()}>
                        <div className="modal-detalle-header">
                            <h3>Orden de compra #{detalleOrden.idOrdenCompra}</h3>
                            <button type="button" className="modal-cerrar" onClick={cerrarDetalleOrden}>✕</button>
                        </div>
                        {cargandoDetalle ? (
                            <p>Cargando detalle...</p>
                        ) : (
                            <>
                                <div className="modal-detalle-grid">
                                    <div className="modal-detalle-seccion">
                                        <h4>Proveedor</h4>
                                        <p>{detalleOrden.proveedor || '—'}</p>
                                        <p><strong>Fecha:</strong> {detalleOrden.fechaCreacion ? formatearFecha(detalleOrden.fechaCreacion) : '—'}</p>
                                    </div>
                                    <div className="modal-detalle-seccion">
                                        <h4>Estado</h4>
                                        <p>{getBadgeEstado(detalleOrden.estado)}</p>
                                        <p><strong>Repositor:</strong> {detalleOrden.repositor || '—'}</p>
                                    </div>
                                    <div className="modal-detalle-seccion">
                                        <h4>Administrador</h4>
                                        <p>{detalleOrden.administrador || '—'}</p>
                                    </div>
                                </div>
                                <div className="modal-detalle-seccion" style={{ marginTop: '16px' }}>
                                    <h4>Productos con diferencia</h4>
                                    <table className="admin-tabla" style={{ marginTop: '8px' }}>
                                        <thead>
                                            <tr>
                                                <th>Producto</th>
                                                <th>Solicitado</th>
                                                <th>Recibido</th>
                                                <th>Faltante</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {getIncidenciasDeItems(detalleOrden.productos || detalleOrden.items || []).map((item, index) => {
                                                const solicitado = item.cantidadSolicitada ?? item.cantidad ?? 0;
                                                const recibido = item.cantidadRecibida ?? 0;
                                                return (
                                                    <tr key={index}>
                                                        <td>{getNombreProducto(item)}</td>
                                                        <td>{solicitado}</td>
                                                        <td>{recibido}</td>
                                                        <td style={{ color: '#c0392b', fontWeight: 'bold' }}>{Math.max(0, solicitado - recibido)}</td>
                                                    </tr>
                                                );
                                            })}
                                            {getIncidenciasDeItems(detalleOrden.productos || detalleOrden.items || []).length === 0 && (
                                                <tr>
                                                    <td colSpan="4" style={{ textAlign: 'center', color: '#666' }}>
                                                        No se encontraron diferencias registradas en esta orden.
                                                    </td>
                                                </tr>
                                            )}
                                        </tbody>
                                    </table>
                                </div>
                                <div className="modal-acciones" style={{ marginTop: '20px' }}>
                                    <button type="button" className="modal-btn-cancelar" onClick={cerrarDetalleOrden}>Cerrar</button>
                                </div>
                            </>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}