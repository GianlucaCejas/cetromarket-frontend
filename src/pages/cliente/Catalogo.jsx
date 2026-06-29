import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { getCatalogo, getCategorias } from '../../services/productoService';
import './Cliente.css';

export default function Catalogo() {
    const [productos, setProductos] = useState([]);
    const [categorias, setCategorias] = useState([]);
    const [categoriaActiva, setCategoriaActiva] = useState('todas');
    const [carrito, setCarrito] = useState({});
    const [cargando, setCargando] = useState(true);
    const { usuario, cerrarSesion } = useAuth();
    const navigate = useNavigate();

    useEffect(() => { cargar(); }, []);

    const cargar = async () => {
        try {
            const [prods, cats] = await Promise.all([getCatalogo(), getCategorias()]);
            setProductos(Array.isArray(prods) ? prods : []);
            setCategorias(Array.isArray(cats) ? cats : []);
        } catch (err) {
            console.error(err);
        } finally {
            setCargando(false);
        }
    };

    const productosFiltrados = Array.isArray(productos)
    ? (categoriaActiva === 'todas'
        ? productos
        : productos.filter(p => p.categoriaId === parseInt(categoriaActiva)))
    : [];

    const handleAgregar = (productoId) => {
        setCarrito(prev => ({
            ...prev,
            [productoId]: (prev[productoId] || 0) + 1
        }));
    };

    const handleReducir = (productoId) => {
        setCarrito(prev => {
            const nueva = { ...prev };
            if (nueva[productoId] > 1) {
                nueva[productoId]--;
            } else {
                delete nueva[productoId];
            }
            return nueva;
        });
    };

    const totalCarrito = Object.values(carrito).reduce((a, b) => a + b, 0);

    const handleLogout = () => {
        cerrarSesion();
        navigate('/login');
    };

    return (
        <div className="cliente-wrapper">
            <div className="cliente-header">
                <div className="cliente-header-left">
                    <span className="cliente-logo">🦉 CeTroMarket</span>
                    <span className="cliente-bienvenido">Hola, {usuario?.nombre}</span>
                </div>
                <div className="cliente-header-right">
                    <button
                        className="cliente-btn-carrito"
                        onClick={() => navigate('/cliente/carrito', { state: { carrito, productos } })}
                        disabled={totalCarrito === 0}
                    >
                        🛒 Carrito {totalCarrito > 0 && <span className="carrito-badge">{totalCarrito}</span>}
                    </button>
                    <button className="cliente-btn-pedidos" onClick={() => navigate('/cliente/pedidos')}>
                        📦 Mis pedidos
                    </button>
                    <button className="cliente-btn-logout" onClick={handleLogout}>⏻</button>
                </div>
            </div>

            {/* Filtro por categoría */}
            <div className="cliente-categorias">
                <button
                    className={`cat-btn ${categoriaActiva === 'todas' ? 'activo' : ''}`}
                    onClick={() => setCategoriaActiva('todas')}
                >
                    Todas
                </button>
                {categorias.map(c => (
                    <button
                        key={c.idCategoria}
                        className={`cat-btn ${categoriaActiva === c.idCategoria.toString() ? 'activo' : ''}`}
                        onClick={() => setCategoriaActiva(c.idCategoria.toString())}
                    >
                        {c.nombre}
                    </button>
                ))}
            </div>

            {/* Grilla de productos */}
            {cargando ? (
                <p className="cliente-cargando">Cargando productos...</p>
            ) : (
                <div className="productos-grid">
                    {productosFiltrados.map(producto => (
                        <div key={producto.idProducto} className="producto-card">
                            <div className="producto-categoria">{producto.categoria}</div>
                            <div className="producto-nombre">{producto.nombre}</div>
                            <div className="producto-marca">{producto.marca}</div>
                            <div className="producto-precio">${producto.precio.toLocaleString('es-AR')}</div>
                            <div className="producto-acciones">
                                {carrito[producto.idProducto] ? (
                                    <div className="cantidad-control">
                                        <button onClick={() => handleReducir(producto.idProducto)}>−</button>
                                        <span>{carrito[producto.idProducto]}</span>
                                        <button onClick={() => handleAgregar(producto.idProducto)}>+</button>
                                    </div>
                                ) : (
                                    <button
                                        className="btn-agregar"
                                        onClick={() => handleAgregar(producto.idProducto)}
                                    >
                                        Agregar
                                    </button>
                                )}
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}