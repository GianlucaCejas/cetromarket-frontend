import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import axios from 'axios';
import './Cliente.css';

const API = import.meta.env.VITE_API_URL;

export default function MisPedidos() {
    const [pedidos, setPedidos] = useState([]);
    const [cargando, setCargando] = useState(true);
    const { usuario, cerrarSesion } = useAuth();
    const navigate = useNavigate();

    useEffect(() => { cargar(); }, []);

    const cargar = async () => {
        try {
            const res = await axios.get(`${API}/Pedidos?clienteId=${usuario.idUsuario}`);
            const misPedidos = res.data;
            setPedidos(misPedidos.sort((a, b) => new Date(b.fechaCreacion) - new Date(a.fechaCreacion)));
        } catch (err) {
            console.error(err);
        } finally {
            setCargando(false);
        }
    };

    const handleLogout = () => {
        cerrarSesion();
        navigate('/login');
    };

    const getBadgeEstado = (pedido) => {
    const config = {
        'Pendiente':            { color: '#aaa',    label: 'Pendiente' },
        'En preparacion':       { color: '#E6B800', label: 'En preparación' },
        'Listo para despacho':  { color: '#5a5aaa', label: 'Listo para despacho' },
        'En camino':            { color: '#E67E22', label: 'En camino 🚚' },
        'Entregado':            { color: '#2d8c2d', label: pedido.tieneFaltante ? 'Entregado con faltantes ⚠️' : 'Entregado ✅' },
        'Cancelado':            { color: '#c0392b', label: 'Cancelado' },
    };
    const c = config[pedido.estado] || { color: '#aaa', label: pedido.estado };
    return <span className="badge-estado-cliente" style={{ background: c.color }}>{c.label}</span>;
};

    return (
        <div className="cliente-wrapper">
            <div className="cliente-header">
                <div className="cliente-header-left">
                    <span className="cliente-logo">🦉 CeTroMarket</span>
                    <span className="cliente-bienvenido">Hola, {usuario?.nombre}</span>
                </div>
                <div className="cliente-header-right">
                    <button className="cliente-btn-pedidos activo" onClick={() => navigate('/cliente/catalogo')}>
                        🛍️ Seguir comprando
                    </button>
                    <button className="cliente-btn-logout" onClick={handleLogout}>⏻</button>
                </div>
            </div>

            <div className="mispedidos-contenido">
                <h2 className="carrito-titulo">📦 Mis pedidos</h2>

                {cargando ? (
                    <p className="cliente-cargando">Cargando pedidos...</p>
                ) : pedidos.length === 0 ? (
                    <p className="cliente-vacio">Todavía no realizaste ningún pedido.</p>
                ) : (
                    <div className="pedidos-lista">
                        {pedidos.map(pedido => (
                            <div key={pedido.idPedido} className="pedido-cliente-card">
                                <div className="pedido-cliente-header">
                                    <span className="pedido-cliente-numero">Pedido N° {pedido.idPedido.toString().padStart(8, '0')}</span>
                                    {getBadgeEstado(pedido)}
                                </div>
                                <div className="pedido-cliente-info">
                                    <span>🕐 {pedido.franjaHoraria}</span>
                                    <span>📅 {new Date(pedido.fechaCreacion).toLocaleString('es-AR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })}</span>
                                    <span>📦 {pedido.detalles?.length} producto/s</span>
                                </div>
                                {pedido.estado === 'Entregado' && (
                                    <p className="pedido-codigo">
                                        Código de entrega: <strong>{pedido.codigoConfirmacion}</strong>
                                    </p>
                                )}
                                {pedido.estado !== 'Entregado' && pedido.estado !== 'Cancelado' && (
                                    <p className="pedido-codigo">
                                        Código de entrega: <strong>{pedido.codigoConfirmacion}</strong>
                                    </p>
                                )}
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}