import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import axios from 'axios';
import UsuariosTab from './tabs/UsuariosTab';
import ProductosTab from './tabs/ProductosTab';
import CategoriasTab from './tabs/CategoriasTab';
import ProveedoresTab from './tabs/ProveedoresTab';
import PedidosTab from './tabs/PedidosTab';
import OrdenesCompraTab from './tabs/OrdenesCompraTab';
import IncidenciasTab from './tabs/IncidenciasTab';
import UbicacionesTab from './tabs/UbicacionesTab';
import RecuperacionTab from './tabs/RecuperacionTab';
import EstadisticasTab from './tabs/EstadisticasTab';
import './Admin.css';

const API = import.meta.env.VITE_API_URL;

export default function AdminPanel() {
    const [tabActiva, setTabActiva]                     = useState('estadisticas');
    const [pedidosPendientes, setPedidosPendientes]     = useState(0);
    const [ordenesPendientes, setOrdenesPendientes]     = useState(0);
    const [incidenciasPendientes, setIncidenciasPendientes] = useState(0);
    const [recuperacionesPendientes, setRecuperacionesPendientes] = useState(0);
    const [ordenPreCargada, setOrdenPreCargada]         = useState(null);
    const [sidebarAbierta, setSidebarAbierta]           = useState(false);
    const { usuario, cerrarSesion } = useAuth();
    const navigate = useNavigate();

    useEffect(() => {
        const cargarContadores = async () => {
            try {
                const [resPed, resOrd, resInc, resRec] = await Promise.allSettled([
                    axios.get(`${API}/Pedidos?estado=Pendiente`),
                    axios.get(`${API}/OrdenesCompra?estado=SOLICITADO`),
                    axios.get(`${API}/Faltantes?estado=pendiente`),
                    axios.get(`${API}/Usuarios/recuperaciones-pendientes`),
                ]);

                if (resPed.status === 'fulfilled')
                    setPedidosPendientes(resPed.value.data.length ?? 0);

                if (resOrd.status === 'fulfilled')
                    setOrdenesPendientes(resOrd.value.data.length ?? 0);

                if (resInc.status === 'fulfilled')
                    setIncidenciasPendientes(resInc.value.data.length ?? 0);

                if (resRec.status === 'fulfilled') {
                    const d = resRec.value.data;
                    setRecuperacionesPendientes(Array.isArray(d) ? d.length : (d ?? 0));
                }
            } catch (err) {}
        };
        cargarContadores();
    }, []);

    const handleLogout = () => {
        cerrarSesion();
        navigate('/login');
    };

    const handleGestionarIncidencia = (productoId, proveedorId) => {
        setOrdenPreCargada({ productoId, proveedorId });
        setTabActiva('ordenescompra');
        setSidebarAbierta(false);
    };

    const handleTabClick = (id) => {
        setTabActiva(id);
        setSidebarAbierta(false);
    };

    // Helper: arma el label con el badge si hay pendientes
    const conBadge = (label, count) =>
        count > 0 ? `${label} (${count})` : label;

    const tabs = [
        { id: 'estadisticas',  label: '📊 Dashboard' },
        { id: 'usuarios',      label: '👥 Usuarios' },
        { id: 'productos',     label: '📦 Productos' },
        { id: 'categorias',    label: '🏷️ Categorías' },
        { id: 'proveedores',   label: '🏭 Proveedores' },
        { id: 'pedidos',       label: conBadge('🛒 Pedidos',          pedidosPendientes) },
        { id: 'ordenescompra', label: conBadge('📋 Órdenes de Compra', ordenesPendientes) },
        { id: 'incidencias',   label: conBadge('⚠️ Incidencias',       incidenciasPendientes) },
        { id: 'ubicaciones',   label: '📍 Ubicaciones' },
        { id: 'recuperacion',  label: conBadge('🔑 Recuperación',      recuperacionesPendientes) },
    ];

    const renderTab = () => {
        switch (tabActiva) {
            case 'estadisticas':  return <EstadisticasTab />;
            case 'usuarios':      return <UsuariosTab />;
            case 'productos':     return <ProductosTab />;
            case 'categorias':    return <CategoriasTab />;
            case 'proveedores':   return <ProveedoresTab />;
            case 'pedidos':       return <PedidosTab />;
            case 'ordenescompra': return <OrdenesCompraTab ordenPreCargada={ordenPreCargada} onOrdenCreada={() => setOrdenPreCargada(null)} />;
            case 'incidencias':   return <IncidenciasTab onGestionar={handleGestionarIncidencia} />;
            case 'ubicaciones':   return <UbicacionesTab />;
            case 'recuperacion':  return <RecuperacionTab />;
            default:              return null;
        }
    };

    return (
        <div className="admin-wrapper">

            {/* Topbar solo visible en celular */}
            <div className="admin-topbar">
                <span className="admin-topbar-logo">🦉 CeTroMarket</span>
                <button
                    className="admin-hamburger"
                    onClick={() => setSidebarAbierta(!sidebarAbierta)}
                >
                    {sidebarAbierta ? '✕' : '☰'}
                </button>
            </div>

            {/* Overlay oscuro al abrir el menú en celular */}
            <div
                className={`admin-sidebar-overlay ${sidebarAbierta ? 'visible' : ''}`}
                onClick={() => setSidebarAbierta(false)}
            />

            {/* Sidebar */}
            <div className={`admin-sidebar ${sidebarAbierta ? 'abierta' : ''}`}>
                <div className="admin-sidebar-header">
                    <span className="admin-logo">🦉 CeTroMarket</span>
                    <div className="admin-user-info">
                        <span className="admin-user-name">{usuario?.nombre} {usuario?.apellido}</span>
                        <span className="admin-user-rol">Administrador</span>
                        <span className="admin-fecha">
                            {new Date().toLocaleDateString('es-AR', { weekday: 'long', day: '2-digit', month: 'long' })}
                        </span>
                    </div>
                </div>

                <nav className="admin-nav">
                    {tabs.map(tab => (
                        <button
                            key={tab.id}
                            className={`admin-nav-item ${tabActiva === tab.id ? 'activo' : ''}`}
                            onClick={() => handleTabClick(tab.id)}
                        >
                            {tab.label}
                        </button>
                    ))}
                </nav>

                <button className="admin-btn-logout" onClick={handleLogout}>
                    ⏻ Cerrar sesión
                </button>
            </div>

            {/* Contenido principal */}
            <div className="admin-contenido">
                {renderTab()}
            </div>
        </div>
    );
}