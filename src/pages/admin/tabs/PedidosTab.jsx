import '../../../styles/Shared.css';
import { useState, useEffect } from 'react';
import axios from 'axios';

const API = import.meta.env.VITE_API_URL;
const ZONAS = ['San Telmo', 'Constitucion', 'Monserrat'];
const FRANJAS = ['Tarde', 'Noche'];

export default function PedidosTab({ adminId }) {
    const [pedidos, setPedidos] = useState([]);
    const [armadores, setArmadores] = useState([]);
    const [cargando, setCargando] = useState(true);
    const [error, setError] = useState('');
    const [exito, setExito] = useState('');
    const [filtroFranja, setFiltroFranja] = useState('');
    const [filtroZona, setFiltroZona] = useState('');
    const [filtroFecha, setFiltroFecha] = useState('');
    const [filtroEstado, setFiltroEstado] = useState('');
    const [modalDetalle, setModalDetalle] = useState(null);
    const [modalReprogramar, setModalReprogramar] = useState(null);
    const [modalAsignar, setModalAsignar] = useState(null);
    const [nuevaFranja, setNuevaFranja] = useState('');
    const [nuevaFecha, setNuevaFecha] = useState('');
    const [armadorSeleccionado, setArmadorSeleccionado] = useState('');
    const [cargandoDetalle, setCargandoDetalle] = useState(false);

    useEffect(() => { cargar(); }, []);

    const mostrarMensaje = (tipo, texto) => {
        if (tipo === 'exito') setExito(texto);
        else setError(texto);
        setTimeout(() => { setExito(''); setError(''); }, 3000);
    };

    const cargar = async () => {
        try {
            const [pedRes, armRes] = await Promise.all([
                axios.get(`${API}/Pedidos`),
                axios.get(`${API}/Usuarios?rol=Armador`)
            ]);
            setPedidos(pedRes.data);
            setArmadores(armRes.data);
        } catch (err) {
            mostrarMensaje('error', 'Error al cargar pedidos.');
        } finally {
            setCargando(false);
        }
    };

    const handleVerDetalle = async (id) => {
        setCargandoDetalle(true);
        try {
            const res = await axios.get(`${API}/Pedidos/${id}/detalle`);
            setModalDetalle(res.data);
        } catch (err) {
            mostrarMensaje('error', 'Error al cargar el detalle.');
        } finally {
            setCargandoDetalle(false);
        }
    };

    const handleReprogramar = async () => {
        if (!nuevaFranja || !nuevaFecha) return;
        try {
            await axios.put(`${API}/Pedidos/${modalReprogramar.idPedido}/reprogramar?franjaHoraria=${encodeURIComponent(nuevaFranja)}&fecha=${nuevaFecha}`);
            mostrarMensaje('exito', `Pedido N° ${modalReprogramar.idPedido.toString().padStart(8, '0')} reprogramado para el ${new Date(nuevaFecha + 'T00:00:00').toLocaleDateString('es-AR')} — ${nuevaFranja}.`);
            setModalReprogramar(null);
            setNuevaFranja('');
            setNuevaFecha('');
            cargar();
        } catch (err) {
            mostrarMensaje('error', err.response?.data || 'Error al reprogramar.');
        }
    };

    const handleAsignar = async () => {
        if (!armadorSeleccionado) return;
        try {
            const adminIdLocal = adminId || 5;
            await axios.put(`${API}/Pedidos/${modalAsignar.idPedido}/asignar-armador?armadorId=${armadorSeleccionado}&administradorId=${adminIdLocal}`);
            const armador = armadores.find(a => a.idUsuario === parseInt(armadorSeleccionado));
            mostrarMensaje('exito', `Pedido N° ${modalAsignar.idPedido.toString().padStart(8, '0')} asignado a ${armador?.nombre} ${armador?.apellido}.`);
            setModalAsignar(null);
            setArmadorSeleccionado('');
            cargar();
        } catch (err) {
            mostrarMensaje('error', err.response?.data || 'Error al asignar el pedido.');
        }
    };

    const getBadgeEstado = (estado) => {
        const colores = {
            'Pendiente':            '#aaa',
            'En preparacion':       '#E6B800',
            'Listo para despacho':  '#5a5aaa',
            'En camino':            '#E67E22',
            'Entregado':            '#2d8c2d',
            'Cancelado':            '#c0392b',
            'Intento fallido':      '#c0392b',
        };
        return <span className="badge-estado-pedido" style={{ background: colores[estado] || '#aaa' }}>{estado}</span>;
    };

    const getEstadoItemBadge = (estado) => {
        const config = {
            'pendiente': { bg: '#aaa',    label: 'Pendiente' },
            'preparado': { bg: '#2d8c2d', label: 'Preparado' },
            'faltante':  { bg: '#c0392b', label: 'Faltante' },
        };
        const c = config[estado] || { bg: '#aaa', label: estado };
        return <span className="badge-estado-pedido" style={{ background: c.bg, fontSize: '11px' }}>{c.label}</span>;
    };

    const pedidosFiltrados = pedidos.filter(p => {
        if (filtroFranja && p.franjaHoraria !== filtroFranja) return false;
        if (filtroZona && p.zona !== filtroZona) return false;
        if (filtroEstado && p.estado !== filtroEstado) return false;
        if (filtroFecha) {
            const fechaPedido = new Date(p.fechaCreacion).toISOString().split('T')[0];
            if (fechaPedido !== filtroFecha) return false;
        }
        return true;
    });

    const intentosFallidos = pedidos.filter(p => p.estado === 'Intento fallido').length;

    return (
        <div className="tab-contenido">
            <div className="tab-header">
                <h2 className="tab-titulo">🛒 Pedidos</h2>
            </div>

            {intentosFallidos > 0 && (
                <div className="alerta-banner alerta-banner-danger" style={{ marginBottom: '16px' }}>
                    <span>⚠️ Hay {intentosFallidos} pedido/s con intento fallido que necesitan reprogramación.</span>
                    <button className="btn-filtro" style={{ borderColor: '#c0392b', color: '#c0392b' }}
                        onClick={() => setFiltroEstado('Intento fallido')}>
                        Ver pedidos
                    </button>
                </div>
            )}

            {error && <p className="tab-error">{error}</p>}
            {exito && <p className="tab-exito">{exito}</p>}

            {/* Filtros */}
            <div className="pedidos-filtros">
                <select value={filtroFranja} onChange={e => setFiltroFranja(e.target.value)}>
                    <option value="">Todas las franjas</option>
                    {FRANJAS.map(f => <option key={f} value={f}>{f}</option>)}
                </select>
                <select value={filtroZona} onChange={e => setFiltroZona(e.target.value)}>
                    <option value="">Todas las zonas</option>
                    {ZONAS.map(z => <option key={z} value={z}>{z}</option>)}
                </select>
                <select value={filtroEstado} onChange={e => setFiltroEstado(e.target.value)}>
                    <option value="">Todos los estados</option>
                    <option value="Pendiente">Pendiente</option>
                    <option value="En preparacion">En preparación</option>
                    <option value="Listo para despacho">Listo para despacho</option>
                    <option value="En camino">En camino</option>
                    <option value="Intento fallido">Intento fallido</option>
                    <option value="Entregado">Entregado</option>
                    <option value="Cancelado">Cancelado</option>
                </select>
                <input type="date" value={filtroFecha} onChange={e => setFiltroFecha(e.target.value)} />
                {(filtroFranja || filtroZona || filtroFecha || filtroEstado) && (
                    <button className="btn-limpiar-filtros" onClick={() => { setFiltroFranja(''); setFiltroZona(''); setFiltroFecha(''); setFiltroEstado(''); }}>
                        ✕ Limpiar filtros
                    </button>
                )}
                <span className="filtros-contador">{pedidosFiltrados.length} pedido/s</span>
            </div>

            {cargando ? <p>Cargando...</p> : (
                <table className="admin-tabla">
                    <thead>
                        <tr>
                            <th>N° Pedido</th>
                            <th>Franja</th>
                            <th>Zona</th>
                            <th>Estado</th>
                            <th>Fecha</th>
                            <th>Acciones</th>
                        </tr>
                    </thead>
                    <tbody>
                        {pedidosFiltrados.map(p => (
                            <tr key={p.idPedido} style={p.estado === 'Intento fallido' ? { background: '#fff8f8' } : {}}>
                                <td>N° {p.idPedido.toString().padStart(8, '0')}</td>
                                <td>{p.franjaHoraria || '-'}</td>
                                <td>{p.zona || '-'}</td>
                                <td>{getBadgeEstado(p.estado)}</td>
                                <td>{new Date(p.fechaCreacion).toLocaleString('es-AR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}</td>
                                <td>
                                    <div style={{ display: 'flex', gap: '6px' }}>
                                        <button className="btn-detalle" onClick={() => handleVerDetalle(p.idPedido)}>
                                            Ver detalle
                                        </button>
                                        {p.estado === 'Pendiente' && (
                                            <button className="btn-gestionar"
                                                onClick={() => { setModalAsignar(p); setArmadorSeleccionado(''); }}>
                                                👤 Asignar
                                            </button>
                                        )}
                                        {p.estado === 'Intento fallido' && (
                                            <button className="btn-gestionar"
                                                onClick={() => { setModalReprogramar(p); setNuevaFranja(''); setNuevaFecha(''); }}>
                                                🔄 Reprogramar
                                            </button>
                                        )}
                                    </div>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            )}

            {/* ── Modal de detalle ── */}
            {modalDetalle && (
                <div className="modal-overlay" onClick={() => setModalDetalle(null)}>
                    <div
                        className="modal-card modal-grande"
                        onClick={e => e.stopPropagation()}
                        style={{
                            maxHeight: '90vh',
                            overflowY: 'auto',
                            display: 'flex',
                            flexDirection: 'column',
                        }}
                    >
                        {/* Header fijo */}
                        <div className="modal-detalle-header" style={{ position: 'sticky', top: 0, background: 'white', zIndex: 1, paddingBottom: '12px', borderBottom: '1px solid #eee' }}>
                            <h3>Pedido N° {modalDetalle.idPedido.toString().padStart(8, '0')}</h3>
                            <button className="modal-cerrar" onClick={() => setModalDetalle(null)}>✕</button>
                        </div>

                        {/* Contenido scrolleable */}
                        <div style={{ overflowY: 'auto', flex: 1 }}>
                            <div className="modal-detalle-grid" style={{ marginTop: '16px' }}>
                                <div className="modal-detalle-seccion">
                                    <h4>👤 Cliente</h4>
                                    <p><strong>Nombre:</strong> {modalDetalle.cliente?.nombre}</p>
                                    <p><strong>Dirección:</strong> {modalDetalle.cliente?.direccion}</p>
                                    <p><strong>Usuario:</strong> {modalDetalle.cliente?.username}</p>
                                </div>
                                <div className="modal-detalle-seccion">
                                    <h4>📋 Pedido</h4>
                                    <p><strong>Estado:</strong> {getBadgeEstado(modalDetalle.estado)}</p>
                                    <p><strong>Franja:</strong> {modalDetalle.franjaHoraria || '-'}</p>
                                    <p><strong>Zona:</strong> {modalDetalle.zona || '-'}</p>
                                    <p><strong>Fecha:</strong> {new Date(modalDetalle.fechaCreacion).toLocaleString('es-AR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })}</p>
                                    {modalDetalle.tieneFaltante && <p style={{ color: '#c0392b', fontWeight: 'bold' }}>⚠️ Este pedido tuvo faltantes</p>}
                                </div>
                                <div className="modal-detalle-seccion">
                                    <h4>👥 Responsables</h4>
                                    <p><strong>Armador:</strong> {modalDetalle.armador}</p>
                                    <p><strong>Repartidor:</strong> {modalDetalle.repartidor}</p>
                                </div>
                            </div>

                            <div className="modal-detalle-seccion" style={{ marginTop: '16px' }}>
                                <h4>📦 Productos del pedido</h4>
                                <table className="admin-tabla" style={{ marginTop: '8px' }}>
                                    <thead>
                                        <tr>
                                            <th>Producto</th>
                                            <th>Cantidad solicitada</th>
                                            <th>Cantidad preparada</th>
                                            <th>Estado</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {modalDetalle.productos?.map((prod, i) => (
                                            <tr key={i}>
                                                <td>{prod.nombre}</td>
                                                <td>{prod.cantidadSolicitada}</td>
                                                <td>{prod.cantidadPreparada}</td>
                                                <td>{getEstadoItemBadge(prod.estadoItem)}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>

                        {/* Footer fijo */}
                        <div className="modal-acciones" style={{ position: 'sticky', bottom: 0, background: 'white', paddingTop: '16px', marginTop: '8px', borderTop: '1px solid #eee' }}>
                            <button className="modal-btn-cancelar" onClick={() => setModalDetalle(null)}>Cerrar</button>
                        </div>
                    </div>
                </div>
            )}

            {/* Modal de asignar armador */}
            {modalAsignar && (
                <div className="modal-overlay" onClick={() => setModalAsignar(null)}>
                    <div className="modal-card" onClick={e => e.stopPropagation()}>
                        <h3 className="modal-titulo" style={{ color: '#2d8c2d' }}>👤 Asignar armador</h3>
                        <p className="modal-texto">
                            Vas a asignar manualmente el pedido <strong>N° {modalAsignar.idPedido.toString().padStart(8, '0')}</strong> a un armador. El pedido pasará directamente a estado <strong>En preparación</strong>.
                        </p>
                        <div className="modal-field">
                            <label>Seleccioná el armador *</label>
                            <select value={armadorSeleccionado} onChange={e => setArmadorSeleccionado(e.target.value)}
                                style={{ width: '100%', padding: '10px 12px', border: '1px solid #ccc', borderRadius: '8px', fontSize: '14px' }}>
                                <option value="">Seleccionar armador...</option>
                                {armadores.map(a => (
                                    <option key={a.idUsuario} value={a.idUsuario}>
                                        {a.nombre} {a.apellido}
                                    </option>
                                ))}
                            </select>
                        </div>
                        <div className="modal-acciones">
                            <button className="modal-btn-cancelar" onClick={() => setModalAsignar(null)}>Cancelar</button>
                            <button className="modal-btn-confirmar" onClick={handleAsignar} disabled={!armadorSeleccionado}>
                                Asignar pedido
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Modal de reprogramar */}
            {modalReprogramar && (
                <div className="modal-overlay" onClick={() => { setModalReprogramar(null); setNuevaFranja(''); setNuevaFecha(''); }}>
                    <div className="modal-card" onClick={e => e.stopPropagation()}>
                        <h3 className="modal-titulo" style={{ color: '#E67E22' }}>🔄 Reprogramar pedido</h3>
                        <p className="modal-texto">
                            Pedido <strong>N° {modalReprogramar.idPedido.toString().padStart(8, '0')}</strong> — Zona: {modalReprogramar.zona}
                        </p>
                        <p style={{ fontSize: '13px', color: '#888', marginBottom: '16px' }}>
                            El pedido volverá al estado <strong>Listo para despacho</strong> con la nueva fecha y franja seleccionadas.
                        </p>
                        <div className="modal-field">
                            <label>Nueva fecha de entrega *</label>
                            <input type="date" value={nuevaFecha} min={new Date().toISOString().split('T')[0]}
                                onChange={e => setNuevaFecha(e.target.value)}
                                style={{ width: '100%', padding: '10px 12px', border: '1px solid #ccc', borderRadius: '8px', fontSize: '14px', boxSizing: 'border-box' }} />
                        </div>
                        <div className="modal-field">
                            <label>Nueva franja horaria *</label>
                            <select value={nuevaFranja} onChange={e => setNuevaFranja(e.target.value)}
                                style={{ width: '100%', padding: '10px 12px', border: '1px solid #ccc', borderRadius: '8px', fontSize: '14px' }}>
                                <option value="">Seleccioná una franja...</option>
                                {FRANJAS.map(f => <option key={f} value={f}>{f}</option>)}
                            </select>
                        </div>
                        <div className="modal-acciones">
                            <button className="modal-btn-cancelar" onClick={() => { setModalReprogramar(null); setNuevaFranja(''); setNuevaFecha(''); }}>Cancelar</button>
                            <button className="modal-btn-confirmar" style={{ background: '#E67E22' }}
                                onClick={handleReprogramar} disabled={!nuevaFranja || !nuevaFecha}>
                                Reprogramar
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {cargandoDetalle && (
                <div className="modal-overlay">
                    <div className="modal-card"><p style={{ textAlign: 'center' }}>Cargando detalle...</p></div>
                </div>
            )}
        </div>
    );
}