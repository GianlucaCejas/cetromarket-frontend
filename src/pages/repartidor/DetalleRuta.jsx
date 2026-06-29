import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { getHojaRuta, iniciarRuta } from '../../services/hojaRutaService';
import { registrarIntentoFallido } from '../../services/pedidoService';
import './Repartidor.css';

export default function DetalleRuta() {
    const [hojaRuta, setHojaRuta]       = useState(null);
    const [cargando, setCargando]       = useState(true);
    const [error, setError]             = useState('');
    const [exito, setExito]             = useState('');
    const [expandido, setExpandido]     = useState(null); // idPedido del card abierto
    const [modalIntento, setModalIntento]   = useState(null);
    const [motivoIntento, setMotivoIntento] = useState('');
    const { usuario, cerrarSesion } = useAuth();
    const navigate = useNavigate();
    const { id } = useParams();

    useEffect(() => { cargarHojaRuta(); }, []);

    const cargarHojaRuta = async () => {
        try {
            const data = await getHojaRuta(id);
            setHojaRuta(data);
        } catch (err) {
            setError('Error al cargar la hoja de ruta.');
        } finally {
            setCargando(false);
        }
    };

    const handleIniciarRuta = async () => {
        try {
            await iniciarRuta(id);
            const actualizada = await getHojaRuta(id);
            setHojaRuta(actualizada);
        } catch (err) {
            setError(err.response?.data || 'Error al iniciar la ruta.');
        }
    };

    const handleIntentoFallido = async () => {
        if (!motivoIntento) return;
        try {
            await registrarIntentoFallido(modalIntento.idPedido, usuario.idUsuario, motivoIntento);
            setExito('Intento fallido registrado. El administrador será notificado.');
            setModalIntento(null);
            setMotivoIntento('');
            setTimeout(() => setExito(''), 3000);
            await cargarHojaRuta();
        } catch (err) {
            setError(err.response?.data || 'Error al registrar el intento.');
        }
    };

    const toggleExpandido = (idPedido) =>
        setExpandido(prev => prev === idPedido ? null : idPedido);

    const handleLogout = () => { cerrarSesion(); navigate('/login'); };

    const getBadgeFranja = (franja) =>
        franja === 'Tarde'
            ? <span className="badge-tarde">🕐 Tarde</span>
            : <span className="badge-noche">🌙 Noche</span>;

    const getEstadoBadge = (estado) => {
        const map = {
            'Listo para despacho': <span className="badge-despacho">Listo para despacho</span>,
            'En camino':           <span className="badge-en-camino">En camino</span>,
            'Entregado':           <span className="badge-entregado">✅ Entregado</span>,
            'Intento fallido':     <span style={{ background: '#c0392b', color: 'white', padding: '3px 10px', borderRadius: '12px', fontSize: '11px', fontWeight: 'bold' }}>⚠️ Intento fallido</span>,
        };
        return map[estado] ?? <span>{estado}</span>;
    };

    const getBgCard = (estado) => {
        if (estado === 'Entregado')       return '#f0fff4';
        if (estado === 'Intento fallido') return '#fff8f8';
        return '#ffffff';
    };

    const getBorderCard = (estado) => {
        if (estado === 'Entregado')       return '#2d8c2d';
        if (estado === 'Intento fallido') return '#c0392b';
        if (estado === 'En camino')       return '#E67E22';
        return '#ddd';
    };

    if (cargando) return <p className="repartidor-cargando">Cargando hoja de ruta...</p>;

    return (
        <div className="repartidor-wrapper">
            <div className="repartidor-header">
                <div className="repartidor-header-left">
                    <div className="repartidor-avatar">👤</div>
                    <span className="repartidor-bienvenido">
                        Bienvenido, {usuario?.nombre} {usuario?.apellido}
                    </span>
                </div>
                <button className="repartidor-btn-volver" onClick={() => navigate('/repartidor/rutas')}>
                    VOLVER
                </button>
                <button className="repartidor-btn-logout" onClick={handleLogout}>⏻</button>
            </div>

            {error && <p className="repartidor-error">{error}</p>}
            {exito && <p className="repartidor-exito">{exito}</p>}

            <div className="repartidor-contenido">
                {/* Cabecera de la ruta */}
                <div className="detalle-ruta-header">
                    <span className="detalle-ruta-titulo">
                        Ruta N° {hojaRuta?.idHojaRuta.toString().padStart(6, '0')}
                    </span>
                    {hojaRuta && getBadgeFranja(hojaRuta.franjaHoraria)}
                    <span className="detalle-ruta-zona">📍 {hojaRuta?.zona}</span>
                    {hojaRuta?.estado === 'pendiente' && (
                        <button className="ruta-btn-iniciar" onClick={handleIniciarRuta}>
                            INICIAR RUTA
                        </button>
                    )}
                </div>

                {/* Cards acordeón */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginTop: '16px' }}>
                    {hojaRuta?.pedidos.map(pedido => {
                        const abierto = expandido === pedido.idPedido;
                        return (
                            <div
                                key={pedido.idPedido}
                                style={{
                                    background: getBgCard(pedido.estado),
                                    border: `1.5px solid ${getBorderCard(pedido.estado)}`,
                                    borderRadius: '10px',
                                    overflow: 'hidden',
                                    boxShadow: '0 1px 4px rgba(0,0,0,0.06)',
                                    transition: 'box-shadow 0.2s',
                                }}
                            >
                                {/* ── Fila resumen (siempre visible) ── */}
                                <button
                                    onClick={() => toggleExpandido(pedido.idPedido)}
                                    style={{
                                        width: '100%',
                                        background: 'none',
                                        border: 'none',
                                        padding: '14px 16px',
                                        display: 'flex',
                                        alignItems: 'center',
                                        gap: '12px',
                                        cursor: 'pointer',
                                        textAlign: 'left',
                                        flexWrap: 'wrap',
                                    }}
                                >
                                    {/* Número de orden */}
                                    <span style={{
                                        background: '#2d2d2d', color: 'white',
                                        borderRadius: '50%', width: '28px', height: '28px',
                                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                                        fontSize: '13px', fontWeight: 'bold', flexShrink: 0,
                                    }}>
                                        {pedido.orden}
                                    </span>

                                    {/* N° pedido */}
                                    <span style={{ fontWeight: 'bold', fontSize: '14px', color: '#333', flexShrink: 0 }}>
                                        N° {pedido.idPedido.toString().padStart(8, '0')}
                                    </span>

                                    {/* Cliente */}
                                    <span style={{ fontSize: '14px', color: '#555', flex: 1, minWidth: '120px' }}>
                                        👤 {pedido.cliente}
                                    </span>

                                    {/* Estado badge */}
                                    {getEstadoBadge(pedido.estado)}

                                    {/* Chevron */}
                                    <span style={{
                                        marginLeft: 'auto', fontSize: '18px', color: '#aaa',
                                        transform: abierto ? 'rotate(180deg)' : 'rotate(0deg)',
                                        transition: 'transform 0.2s', flexShrink: 0,
                                    }}>
                                        ▾
                                    </span>
                                </button>

                                {/* ── Detalle expandido ── */}
                                {abierto && (
                                    <div style={{
                                        padding: '0 16px 16px',
                                        borderTop: '1px solid #eee',
                                        display: 'flex',
                                        flexDirection: 'column',
                                        gap: '10px',
                                    }}>
                                        {/* Dirección */}
                                        <div style={{ paddingTop: '12px' }}>
                                            <span style={{ fontSize: '12px', color: '#888', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Domicilio</span>
                                            <p style={{ margin: '4px 0 0', fontSize: '14px', color: '#333' }}>
                                                📍 {pedido.direccionEntrega}
                                            </p>
                                        </div>

                                        {/* Código de confirmación (solo si está en camino) */}
                                        {pedido.estado === 'En camino' && (
                                            <div>
                                                <span style={{ fontSize: '12px', color: '#888', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Código de confirmación</span>
                                                <p style={{ margin: '4px 0 0' }}>
                                                    <span style={{
                                                        fontFamily: 'monospace', fontWeight: 'bold',
                                                        fontSize: '18px', background: '#f5f5f5',
                                                        padding: '4px 12px', borderRadius: '6px',
                                                        letterSpacing: '4px', color: '#333',
                                                    }}>
                                                        {pedido.codigoConfirmacion}
                                                    </span>
                                                </p>
                                            </div>
                                        )}

                                        {/* Acciones */}
                                        {pedido.estado === 'En camino' && (
                                            <div style={{ display: 'flex', gap: '10px', marginTop: '4px', flexWrap: 'wrap' }}>
                                                <button
                                                    className="entrega-btn-entregar"
                                                    style={{ flex: 1, minWidth: '140px' }}
                                                    onClick={() => navigate(`/repartidor/rutas/${id}/entregar/${pedido.idPedido}`)}
                                                >
                                                    ✅ ENTREGAR
                                                </button>
                                                <button
                                                    className="entrega-btn-fallido"
                                                    style={{ flex: 1, minWidth: '140px' }}
                                                    onClick={() => { setModalIntento(pedido); setMotivoIntento(''); }}
                                                >
                                                    ✕ No entregado
                                                </button>
                                            </div>
                                        )}

                                        {pedido.estado === 'Entregado' && (
                                            <span className="entrega-confirmada">✅ Entregado correctamente</span>
                                        )}

                                        {pedido.estado === 'Intento fallido' && (
                                            <span className="entrega-fallida">⚠️ Intento fallido registrado</span>
                                        )}

                                        {pedido.estado === 'Listo para despacho' && (
                                            <span className="entrega-pendiente">⏳ Pendiente de inicio de ruta</span>
                                        )}
                                    </div>
                                )}
                            </div>
                        );
                    })}
                </div>
            </div>

            {/* Modal de intento fallido */}
            {modalIntento && (
                <div className="modal-overlay" onClick={() => setModalIntento(null)}>
                    <div className="modal-card" onClick={e => e.stopPropagation()}>
                        <h3 className="modal-titulo" style={{ color: '#c0392b' }}>⚠️ Registrar intento fallido</h3>
                        <p className="modal-texto">
                            Pedido <strong>N° {modalIntento.idPedido.toString().padStart(8, '0')}</strong> — {modalIntento.cliente}
                        </p>
                        <div className="modal-field">
                            <label>Motivo *</label>
                            <select
                                value={motivoIntento}
                                onChange={e => setMotivoIntento(e.target.value)}
                                style={{ width: '100%', padding: '10px 12px', border: '1px solid #ccc', borderRadius: '8px', fontSize: '14px' }}
                            >
                                <option value="">Seleccioná un motivo...</option>
                                <option value="Cliente ausente">Cliente ausente</option>
                                <option value="Dirección incorrecta">Dirección incorrecta</option>
                                <option value="Acceso denegado">Acceso denegado</option>
                                <option value="Cliente rechazó el pedido">Cliente rechazó el pedido</option>
                                <option value="Otro">Otro</option>
                            </select>
                        </div>
                        <div className="modal-acciones">
                            <button className="modal-btn-cancelar" onClick={() => setModalIntento(null)}>
                                Cancelar
                            </button>
                            <button
                                className="modal-btn-confirmar"
                                onClick={handleIntentoFallido}
                                disabled={!motivoIntento}
                            >
                                Confirmar
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}