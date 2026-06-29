import '../../styles/Shared.css';
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { getMisRutas, getListosDespacho, generarHojaRutaRepartidor } from '../../services/hojaRutaService';
import { getEstadisticasRepartidor } from '../../services/pedidoService';
import './Repartidor.css';

const StatCard = ({ icono, valor, label, colorValor }) => (
    <div style={{
        background: 'white', borderRadius: '12px', padding: '20px 24px',
        display: 'flex', alignItems: 'center', gap: '18px',
        boxShadow: '0 2px 8px rgba(0,0,0,0.06)', border: '1px solid rgba(0,0,0,0.06)',
    }}>
        <span style={{ fontSize: '2.2rem', minWidth: '44px', textAlign: 'center' }}>{icono}</span>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
            <span style={{ fontSize: '2rem', fontWeight: 'bold', color: colorValor || '#0d3b66', lineHeight: 1 }}>{valor}</span>
            <span style={{ fontSize: '11px', fontWeight: '700', color: '#555', textTransform: 'uppercase', letterSpacing: '0.04em' }}>{label}</span>
        </div>
    </div>
);

export default function MisRutas() {
    const [seccion, setSeccion] = useState('despacho');
    const [rutas, setRutas] = useState([]);
    const [pedidosDespacho, setPedidosDespacho] = useState([]);
    const [seleccionados, setSeleccionados] = useState([]);
    const [estadisticas, setEstadisticas] = useState(null);
    const [cargando, setCargando] = useState(true);
    const [error, setError] = useState('');
    const [exito, setExito] = useState('');
    const { usuario, cerrarSesion } = useAuth();
    const navigate = useNavigate();

    useEffect(() => { cargarDatos(); }, [usuario]);

    const cargarDatos = async () => {
        setCargando(true);
        setError('');
        try {
            const [despacho, rutasData, stats] = await Promise.all([
                getListosDespacho(),
                getMisRutas(usuario.idUsuario),
                getEstadisticasRepartidor(usuario.idUsuario)
            ]);
            setPedidosDespacho(despacho);
            setRutas(rutasData);
            setEstadisticas(stats);
        } catch (err) {
            setError('Error al cargar datos.');
        } finally {
            setCargando(false);
        }
    };

    const handleSeleccionar = (idPedido) => {
        setSeleccionados(prev =>
            prev.includes(idPedido) ? prev.filter(id => id !== idPedido) : [...prev, idPedido]
        );
    };

    const handleSeleccionarTodos = () => {
        if (seleccionados.length === pedidosDespacho.length) setSeleccionados([]);
        else setSeleccionados(pedidosDespacho.map(p => p.idPedido));
    };

    const handleGenerarRuta = async () => {
        if (seleccionados.length === 0) { setError('Seleccioná al menos un pedido.'); return; }
        try {
            setError('');
            const res = await generarHojaRutaRepartidor(usuario.idUsuario, seleccionados);
            setExito(`Hoja de ruta N° ${res.idHojaRuta} generada con ${res.totalPedidos} pedido/s.`);
            setSeleccionados([]);
            setSeccion('rutas');
            await cargarDatos();
        } catch (err) {
            setError(err.response?.data || 'Error al generar la hoja de ruta.');
        }
    };

    const handleLogout = () => { cerrarSesion(); navigate('/login'); };

    const getBadgeFranja = (franja) => {
        if (!franja) return null;
        return franja === 'Tarde'
            ? <span className="badge-tarde">🕐 Tarde</span>
            : <span className="badge-noche">🌙 Noche</span>;
    };

    const getBadgeEstado = (estado) => {
        switch (estado) {
            case 'pendiente':  return <span className="badge-pendiente">Pendiente</span>;
            case 'en_ruta':    return <span className="badge-en-ruta">En ruta</span>;
            case 'finalizada': return <span className="badge-finalizada">Finalizada</span>;
            default:           return <span>{estado}</span>;
        }
    };

    const rutasActivas = rutas.filter(r => r.estado !== 'finalizada');
    const rutasFinalizadas = rutas.filter(r => r.estado === 'finalizada');
    const rutasPendientes = rutasActivas.filter(r => r.estado === 'pendiente').length;
    const rutasEnCamino = rutasActivas.filter(r => r.estado === 'en_ruta').length;
    const pedidosSinRuta = pedidosDespacho.length;

    const hoy = new Date().toDateString();
    const rutasHoy = rutasFinalizadas.filter(r => new Date(r.fechaGeneracion).toDateString() === hoy);
    const totalPedidosHoy = rutasHoy.reduce((acc, r) => acc + r.totalPedidos, 0);

    return (
        <div className="repartidor-wrapper">
            <div className="repartidor-header">
                <div className="repartidor-header-left">
                    <div className="repartidor-avatar">👤</div>
                    <span className="repartidor-bienvenido">Bienvenido, {usuario?.nombre} {usuario?.apellido}</span>
                </div>
                <button className="repartidor-btn-logout" onClick={handleLogout}>⏻</button>
            </div>

            {/* Dashboard cards */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '12px', padding: '20px 24px 0' }}>
                <StatCard icono="📦" valor={pedidosSinRuta} label="Listos para despacho"
                    colorValor={pedidosSinRuta > 0 ? '#E6B800' : '#0d3b66'} />
                <StatCard icono="⏳" valor={rutasPendientes} label="Rutas pendientes"
                    colorValor={rutasPendientes > 0 ? '#c0392b' : '#0d3b66'} />
                <StatCard icono="🚚" valor={rutasEnCamino} label="Rutas en camino"
                    colorValor={rutasEnCamino > 0 ? '#E67E22' : '#0d3b66'} />
            </div>

            {/* Tabs */}
            <div className="repartidor-tabs-nav">
                <button className={`repartidor-tab-btn ${seccion === 'despacho' ? 'activo' : ''}`}
                    onClick={() => { setSeccion('despacho'); setSeleccionados([]); }}>
                    📦 Listos para despacho
                </button>
                <button className={`repartidor-tab-btn ${seccion === 'rutas' ? 'activo' : ''}`}
                    onClick={() => setSeccion('rutas')}>
                    🚚 Mis rutas
                </button>
                <button className={`repartidor-tab-btn ${seccion === 'finalizados' ? 'activo' : ''}`}
                    onClick={() => setSeccion('finalizados')}>
                    ✅ Finalizados
                </button>
                <button className={`repartidor-tab-btn ${seccion === 'estadisticas' ? 'activo' : ''}`}
                    onClick={() => setSeccion('estadisticas')}>
                    📊 Estadísticas
                </button>
            </div>

            {error && <p className="repartidor-error">{error}</p>}
            {exito && <p className="repartidor-exito">{exito}</p>}

            {cargando ? (
                <p className="repartidor-cargando">Cargando...</p>
            ) : (
                <div className="repartidor-contenido">

                    {/* Listos para despacho */}
                    {seccion === 'despacho' && (
                        <>
                            <div className="despacho-header">
                                <h2 className="repartidor-titulo">📦 Pedidos listos para despacho</h2>
                                {pedidosDespacho.length > 0 && (
                                    <div className="despacho-acciones">
                                        <button className="btn-seleccionar-todos" onClick={handleSeleccionarTodos}>
                                            {seleccionados.length === pedidosDespacho.length ? 'Deseleccionar todos' : 'Seleccionar todos'}
                                        </button>
                                        <button className={`btn-generar-ruta ${seleccionados.length === 0 ? 'disabled' : ''}`}
                                            onClick={handleGenerarRuta} disabled={seleccionados.length === 0}>
                                            🗺️ Generar hoja de ruta ({seleccionados.length})
                                        </button>
                                    </div>
                                )}
                            </div>
                            {pedidosDespacho.length === 0 ? (
                                <p className="repartidor-vacio">No hay pedidos listos para despacho.</p>
                            ) : (
                                <table className="entregas-tabla">
                                    <thead>
                                        <tr>
                                            <th><input type="checkbox"
                                                checked={seleccionados.length === pedidosDespacho.length && pedidosDespacho.length > 0}
                                                onChange={handleSeleccionarTodos} /></th>
                                            <th>N° Pedido</th><th>Cliente</th><th>Domicilio</th>
                                            <th>Zona</th><th>Franja</th><th>Productos</th><th>💰 Total</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {pedidosDespacho.map(pedido => (
                                            <tr key={pedido.idPedido}
                                                className={seleccionados.includes(pedido.idPedido) ? 'fila-seleccionada' : ''}
                                                onClick={() => handleSeleccionar(pedido.idPedido)} style={{ cursor: 'pointer' }}>
                                                <td onClick={e => e.stopPropagation()}>
                                                    <input type="checkbox" checked={seleccionados.includes(pedido.idPedido)}
                                                        onChange={() => handleSeleccionar(pedido.idPedido)} />
                                                </td>
                                                <td>N° {pedido.idPedido.toString().padStart(8, '0')}</td>
                                                <td>{pedido.cliente}</td>
                                                <td>{pedido.direccionEntrega}</td>
                                                <td>{pedido.zona || '-'}</td>
                                                <td>{getBadgeFranja(pedido.franjaHoraria)}</td>
                                                <td>{pedido.cantidadItems} ítem/s</td>
                                                <td style={{ fontWeight: 'bold', color: '#2d8c2d' }}>
                                                    ${pedido.precioTotal?.toLocaleString('es-AR') || '-'}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            )}
                        </>
                    )}

                    {/* Mis rutas activas */}
                    {seccion === 'rutas' && (
                        <>
                            <h2 className="repartidor-titulo">🚚 Mis rutas activas</h2>
                            {rutasActivas.length === 0 ? (
                                <p className="repartidor-vacio">No tenés rutas activas.</p>
                            ) : (
                                <div className="rutas-grid">
                                    {rutasActivas.map(ruta => (
                                        <div key={ruta.idHojaRuta} className={`ruta-card ${ruta.estado === 'en_ruta' ? 'en-ruta' : ''}`}>
                                            <div className="ruta-card-header">
                                                <span className="ruta-numero">Ruta N° {ruta.idHojaRuta.toString().padStart(6, '0')}</span>
                                                {getBadgeFranja(ruta.franjaHoraria)}
                                            </div>
                                            <p className="ruta-zona">📍 {ruta.zona}</p>
                                            <p className="ruta-pedidos">📦 {ruta.totalPedidos} pedido/s</p>
                                            <div className="ruta-estado">{getBadgeEstado(ruta.estado)}</div>
                                            <button className={ruta.estado === 'pendiente' ? 'ruta-btn-iniciar' : 'ruta-btn-ver'}
                                                onClick={() => navigate(`/repartidor/rutas/${ruta.idHojaRuta}`)}>
                                                {ruta.estado === 'pendiente' ? 'VER RUTA' : 'VER ENTREGAS'}
                                            </button>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </>
                    )}

                    {/* Finalizados */}
                    {seccion === 'finalizados' && (
                        <>
                            <h2 className="repartidor-titulo">✅ Rutas finalizadas</h2>

                            {/* Resumen del día con StatCard */}
                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '12px', marginBottom: '24px' }}>
                                <StatCard icono="🗺️" valor={rutasHoy.length}      label="Rutas completadas hoy" />
                                <StatCard icono="📦" valor={totalPedidosHoy}       label="Pedidos entregados hoy" />
                                <StatCard icono="🏆" valor={rutasFinalizadas.length} label="Total histórico de rutas" />
                            </div>

                            {rutasFinalizadas.length === 0 ? (
                                <p className="repartidor-vacio">No tenés rutas finalizadas.</p>
                            ) : (
                                <div className="rutas-grid">
                                    {rutasFinalizadas.map(ruta => (
                                        <div key={ruta.idHojaRuta} className="ruta-card finalizada">
                                            <div className="ruta-card-header">
                                                <span className="ruta-numero">Ruta N° {ruta.idHojaRuta.toString().padStart(6, '0')}</span>
                                                {getBadgeFranja(ruta.franjaHoraria)}
                                            </div>
                                            <p className="ruta-zona">📍 {ruta.zona}</p>
                                            <p className="ruta-pedidos">📦 {ruta.totalPedidos} pedido/s</p>
                                            <div className="ruta-estado">{getBadgeEstado(ruta.estado)}</div>
                                            <button className="ruta-btn-ver"
                                                onClick={() => navigate(`/repartidor/rutas/${ruta.idHojaRuta}`)}>
                                                VER DETALLE
                                            </button>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </>
                    )}

                    {/* Estadísticas */}
                    {seccion === 'estadisticas' && (
                        <div>
                            <h2 className="repartidor-titulo">📊 Estadísticas del mes — {estadisticas?.mes}</h2>
                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '12px' }}>
                                <StatCard icono="📦" valor={estadisticas?.totalMes ?? 0}                      label="Entregas exitosas este mes" />
                                <StatCard icono="📅" valor={`${estadisticas?.promedioPorDia ?? 0}/día`}       label="Promedio por día" />
                                <StatCard icono="✅" valor={`${estadisticas?.porcentajeATiempo ?? 0}%`}       label="Entregas a tiempo" />
                                <StatCard icono="🏆" valor={estadisticas?.totalHistorico ?? 0}                label="Total histórico" />
                            </div>
                            {estadisticas?.totalMes === 0 && (
                                <p className="repartidor-vacio" style={{ marginTop: '20px' }}>
                                    Todavía no realizaste entregas este mes. ¡Las estadísticas aparecerán cuando completes tu primera entrega del mes!
                                </p>
                            )}
                        </div>
                    )}

                </div>
            )}
        </div>
    );
}