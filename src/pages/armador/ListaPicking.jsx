import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { getListaPicking, confirmarItem, cerrarPedido } from '../../services/pedidoService';
import axios from 'axios';
import './Armador.css';

const API = import.meta.env.VITE_API_URL;

const MOTIVOS = [
    'Sin stock en depósito',
    'Producto dañado',
    'Ubicación incorrecta',
    'Otro'
];

export default function ListaPicking() {
    const [picking, setPicking]             = useState(null);
    const [mostrarModal, setMostrarModal]   = useState(false);
    const [modalFaltante, setModalFaltante] = useState(null);
    const [motivoFaltante, setMotivoFaltante] = useState('');
    const [notaFaltante, setNotaFaltante]   = useState('');
    const [cargando, setCargando]           = useState(true);
    const [error, setError]                 = useState('');
    const [tiempoArmado, setTiempoArmado]   = useState(0);
    const { usuario, cerrarSesion } = useAuth();
    const navigate  = useNavigate();
    const { id }    = useParams();

    useEffect(() => { cargarPicking(); }, []);

    useEffect(() => {
        const intervalo = setInterval(() => setTiempoArmado(prev => prev + 1), 1000);
        return () => clearInterval(intervalo);
    }, []);

    const cargarPicking = async () => {
        try {
            const data = await getListaPicking(id);
            setPicking(data);
        } catch {
            setError('Error al cargar la lista de picking.');
        } finally {
            setCargando(false);
        }
    };

    const handleConfirmar = async (productoId) => {
        try {
            await confirmarItem(id, productoId);
            setPicking(await getListaPicking(id));
        } catch {
            setError('Error al confirmar el ítem.');
        }
    };

    const handleAbrirModalFaltante = (item) => {
        setModalFaltante(item);
        setMotivoFaltante('');
        setNotaFaltante('');
        setError('');
    };

    const handleConfirmarFaltante = async () => {
        if (!motivoFaltante) { setError('Seleccioná un motivo para el faltante.'); return; }
        try {
            const params = new URLSearchParams({
                armadorId: usuario.idUsuario,
                motivo: motivoFaltante,
                ...(notaFaltante && { nota: notaFaltante })
            });
            await axios.put(`${API}/Pedidos/${id}/items/${modalFaltante.productoId}/faltante?${params}`);
            setModalFaltante(null);
            setError('');
            setPicking(await getListaPicking(id));
        } catch (err) {
            setError(err.response?.data || 'Error al marcar faltante.');
        }
    };

    const handleIntentarCerrar = () => {
        const hayFaltantes = picking?.items.some(i => i.estadoItem === 'faltante');
        if (hayFaltantes) setMostrarModal(true);
        else handleCerrar();
    };

    const handleCerrar = async () => {
        try {
            setMostrarModal(false);
            await cerrarPedido(id);
            navigate('/armador/pedidos');
        } catch (err) {
            setError(err.response?.data || 'Error al cerrar el pedido.');
        }
    };

    const handleLogout = () => { cerrarSesion(); navigate('/login'); };

    const preparados     = picking?.items.filter(i => i.estadoItem === 'preparado').length || 0;
    const faltantesLista = picking?.items.filter(i => i.estadoItem === 'faltante') || [];
    const total          = picking?.items.length || 0;
    const todosResueltos = picking?.items.every(i => i.estadoItem === 'preparado' || i.estadoItem === 'faltante');

    const itemsOrdenados = [...(picking?.items || [])].sort((a, b) => {
        const diff = (x, key) => (x.ubicacion?.[key] ?? 99);
        return diff(a, 'pasillo') - diff(b, 'pasillo')
            || diff(a, 'gondola') - diff(b, 'gondola')
            || diff(a, 'estante') - diff(b, 'estante');
    });

    const formatearTiempo = (s) => {
        const h = Math.floor(s / 3600).toString().padStart(2, '0');
        const m = Math.floor((s % 3600) / 60).toString().padStart(2, '0');
        const ss = (s % 60).toString().padStart(2, '0');
        return `${h}:${m}:${ss}`;
    };

    const getBadgeFranja = (franja) => franja === 'Tarde'
        ? <span className="badge-tarde">🕐 Tarde</span>
        : <span className="badge-noche">🌙 Noche</span>;

    const getUbicacionLabel = (ubicacion) => {
        if (!ubicacion) return <span className="picking-sin-ubicacion">Sin ubicación</span>;
        return (
            <div className="picking-ubicacion-badge">
                <span className="picking-ubicacion-parte">
                    <span className="picking-ubicacion-label">P</span>
                    <span className="picking-ubicacion-valor">{ubicacion.pasillo}</span>
                </span>
                <span className="picking-ubicacion-sep">·</span>
                <span className="picking-ubicacion-parte">
                    <span className="picking-ubicacion-label">G</span>
                    <span className="picking-ubicacion-valor">{ubicacion.gondola}</span>
                </span>
                <span className="picking-ubicacion-sep">·</span>
                <span className="picking-ubicacion-parte">
                    <span className="picking-ubicacion-label">E</span>
                    <span className="picking-ubicacion-valor">{ubicacion.estante}</span>
                </span>
            </div>
        );
    };

    const getBgItem = (estado) => ({
        'preparado': '#f0fff4',
        'faltante':  '#fff8f8',
        'pendiente': '#ffffff',
    }[estado] ?? '#ffffff');

    const getBorderItem = (estado) => ({
        'preparado': '#2d8c2d',
        'faltante':  '#c0392b',
        'pendiente': '#e0e0e0',
    }[estado] ?? '#e0e0e0');

    if (cargando) return <p className="armador-cargando">Cargando lista de picking...</p>;

    return (
        <div className="armador-wrapper">
            <div className="armador-header">
                <div className="armador-header-left">
                    <div className="armador-avatar">👤</div>
                    <span className="armador-bienvenido">
                        Bienvenido, {usuario?.nombre} {usuario?.apellido}
                    </span>
                </div>
                <button className="armador-btn-volver" onClick={() => navigate('/armador/pedidos')}>VOLVER</button>
                <button className="armador-btn-logout" onClick={handleLogout}>⏻</button>
            </div>

            {error && <p className="armador-error">{error}</p>}

            <div className="picking-container">

                {/* Header del pedido */}
                <div className="picking-header-info">
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
                        <span className="picking-titulo">
                            PEDIDO N°{id?.toString().padStart(8, '0')}
                        </span>
                        {picking?.franjaHoraria && getBadgeFranja(picking.franjaHoraria)}
                        <span className="picking-cronometro">⏱️ {formatearTiempo(tiempoArmado)}</span>
                    </div>
                    <div className="picking-progreso">
                        <span className="picking-progreso-texto">
                            {preparados + faltantesLista.length} / {total} resueltos
                        </span>
                        <div className="picking-progreso-barra">
                            <div
                                className="picking-progreso-fill"
                                style={{ width: `${total > 0 ? ((preparados + faltantesLista.length) / total) * 100 : 0}%` }}
                            />
                        </div>
                    </div>
                </div>

                {/* ── Cards de picking (reemplaza la tabla) ── */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginTop: '12px' }}>
                    {itemsOrdenados.map((item, index) => (
                        <div
                            key={item.productoId}
                            style={{
                                background: getBgItem(item.estadoItem),
                                border: `1.5px solid ${getBorderItem(item.estadoItem)}`,
                                borderRadius: '10px',
                                padding: '12px 14px',
                                display: 'flex',
                                flexDirection: 'column',
                                gap: '8px',
                            }}
                        >
                            {/* Fila superior: número, nombre, cantidad */}
                            <div style={{ display: 'flex', alignItems: 'flex-start', gap: '10px' }}>
                                {/* Número de orden */}
                                <span style={{
                                    background: '#2d2d2d', color: 'white',
                                    borderRadius: '50%', width: '26px', height: '26px',
                                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                                    fontSize: '12px', fontWeight: 'bold', flexShrink: 0,
                                }}>
                                    {index + 1}
                                </span>

                                {/* Nombre del producto */}
                                <span style={{
                                    flex: 1, fontSize: '14px', fontWeight: '600',
                                    color: '#222', lineHeight: '1.4',
                                    wordBreak: 'break-word',
                                }}>
                                    {item.nombre}
                                </span>

                                {/* Cantidad */}
                                <span className="picking-cantidad-badge" style={{ flexShrink: 0 }}>
                                    ×{item.cantidadSolicitada}
                                </span>
                            </div>

                            {/* Fila inferior: ubicación + estado + acciones */}
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                                {/* Ubicación */}
                                {getUbicacionLabel(item.ubicacion)}

                                {/* Estado badge */}
                                {item.estadoItem === 'preparado' && <span className="badge-preparado">✅ Listo</span>}
                                {item.estadoItem === 'faltante'  && <span className="badge-faltante">⚠️ Faltante</span>}
                                {item.estadoItem === 'pendiente' && <span className="badge-pendiente-item">⏳ Pendiente</span>}

                                {/* Acciones — solo si está pendiente */}
                                {item.estadoItem === 'pendiente' && (
                                    <div style={{ display: 'flex', gap: '6px', marginLeft: 'auto' }}>
                                        <button
                                            className="picking-btn-confirmar-item"
                                            onClick={() => handleConfirmar(item.productoId)}
                                        >
                                            ✓ Listo
                                        </button>
                                        <button
                                            className="picking-btn-faltante"
                                            onClick={() => handleAbrirModalFaltante(item)}
                                        >
                                            ✕ Falta
                                        </button>
                                    </div>
                                )}
                            </div>
                        </div>
                    ))}
                </div>

                {/* Botón cerrar pedido */}
                <button
                    className={`picking-btn-cerrar ${!todosResueltos ? 'disabled' : ''}`}
                    onClick={handleIntentarCerrar}
                    disabled={!todosResueltos}
                    style={{ marginTop: '16px' }}
                >
                    {todosResueltos
                        ? '✅ LISTO PARA DESPACHO'
                        : `⏳ FALTAN ${total - preparados - faltantesLista.length} ÍTEMS`}
                </button>
            </div>

            {/* Modal: confirmación de faltantes al cerrar */}
            {mostrarModal && (
                <div className="modal-overlay">
                    <div className="modal-card">
                        <h3 className="modal-titulo">⚠️ Atención — Productos faltantes</h3>
                        <p className="modal-texto">El siguiente pedido se cerrará con estos productos faltantes:</p>
                        <ul className="modal-lista">
                            {faltantesLista.map(item => (
                                <li key={item.productoId}>
                                    <strong>{item.nombre}</strong> — {item.cantidadSolicitada} unidades
                                </li>
                            ))}
                        </ul>
                        <p className="modal-aviso">El administrador será notificado para gestionar los faltantes.</p>
                        <div className="modal-acciones">
                            <button className="modal-btn-confirmar" onClick={handleCerrar}>
                                Confirmar y cerrar pedido
                            </button>
                            <button className="modal-btn-cancelar" onClick={() => setMostrarModal(false)}>
                                Volver
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Modal: motivo de faltante */}
            {modalFaltante && (
                <div className="modal-overlay" onClick={() => setModalFaltante(null)}>
                    <div className="modal-card" onClick={e => e.stopPropagation()}>
                        <h3 className="modal-titulo">⚠️ Marcar producto faltante</h3>
                        <p className="modal-texto">
                            <strong>{modalFaltante.nombre}</strong> — {modalFaltante.cantidadSolicitada} unidades
                        </p>
                        <div className="modal-field">
                            <label>Motivo del faltante *</label>
                            <select
                                value={motivoFaltante}
                                onChange={e => setMotivoFaltante(e.target.value)}
                                style={{ width: '100%', padding: '10px 12px', border: '1px solid #ccc', borderRadius: '8px', fontSize: '14px' }}
                            >
                                <option value="">Seleccioná un motivo...</option>
                                {MOTIVOS.map(m => <option key={m} value={m}>{m}</option>)}
                            </select>
                        </div>
                        {motivoFaltante === 'Otro' && (
                            <div className="modal-field">
                                <label>Detalle adicional (opcional)</label>
                                <textarea
                                    rows="3"
                                    value={notaFaltante}
                                    onChange={e => setNotaFaltante(e.target.value)}
                                    placeholder="Describí el problema..."
                                    style={{ width: '100%', padding: '10px 12px', border: '1px solid #ccc', borderRadius: '8px', fontSize: '14px', resize: 'vertical', boxSizing: 'border-box' }}
                                />
                            </div>
                        )}
                        {error && <p style={{ color: '#c0392b', fontSize: '13px', marginBottom: '8px' }}>{error}</p>}
                        <div className="modal-acciones">
                            <button className="modal-btn-cancelar" onClick={() => setModalFaltante(null)}>Cancelar</button>
                            <button
                                className="modal-btn-confirmar"
                                onClick={handleConfirmarFaltante}
                                disabled={!motivoFaltante}
                            >
                                Confirmar faltante
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}