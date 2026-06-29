import '../../../styles/Shared.css';
import { useState, useEffect } from 'react';
import { getOrdenes, getOrden, crearOrden } from '../../../services/ordenCompraService';
import { getProveedores, getProductosAdmin } from '../../../services/productoService';
import { useAuth } from '../../../context/AuthContext';

export default function OrdenesCompraTab({ ordenPreCargada, onOrdenCreada }) {
    const [ordenes, setOrdenes] = useState([]);
    const [proveedores, setProveedores] = useState([]);
    const [productos, setProductos] = useState([]);
    const [cargando, setCargando] = useState(true);
    const [error, setError] = useState('');
    const [exito, setExito] = useState('');
    const [mostrarForm, setMostrarForm] = useState(false);
    const [proveedorId, setProveedorId] = useState('');
    const [items, setItems] = useState([{ productoId: '', cantidadSolicitada: 1 }]);
    const [detalleOrden, setDetalleOrden] = useState(null);
    const [cargandoDetalle, setCargandoDetalle] = useState(false);
    const { usuario } = useAuth();

    useEffect(() => { cargar(); }, []);

    useEffect(() => {
        if (ordenPreCargada?.productoId) {
            setMostrarForm(true);
            setItems([{ productoId: ordenPreCargada.productoId.toString(), cantidadSolicitada: 1 }]);
            if (ordenPreCargada.proveedorId) {
                setProveedorId(ordenPreCargada.proveedorId.toString());
            } else {
                setProveedorId('');
            }
        }
    }, [ordenPreCargada]);

    const cargar = async () => {
        try {
            const [ords, provs, prods] = await Promise.all([getOrdenes(), getProveedores(), getProductosAdmin()]);
            setOrdenes(Array.isArray(ords) ? ords : []);
            setProveedores(Array.isArray(provs) ? provs : []);
            setProductos(Array.isArray(prods) ? prods : []);
        } catch (err) {
            setError('Error al cargar datos.');
        } finally {
            setCargando(false);
        }
    };

    const handleAgregarItem = () => {
        setItems([...items, { productoId: '', cantidadSolicitada: 1 }]);
    };

    const handleProveedorChange = (valor) => {
        setProveedorId(valor);
        setItems(items.map(item => ({ ...item, productoId: '' })));
    };

    const handleItemChange = (index, campo, valor) => {
        const nuevos = [...items];
        nuevos[index][campo] = valor;
        setItems(nuevos);
    };

    const handleEliminarItem = (index) => {
        setItems(items.filter((_, i) => i !== index));
    };

    const handleCrear = async () => {
        if (!proveedorId) {
            setError('Debe seleccionar un proveedor antes de crear la orden.');
            return;
        }
        const itemsValidos = items.every(i => i.productoId && parseInt(i.cantidadSolicitada, 10) > 0);
        if (!itemsValidos) {
            setError('Complete cada producto y cantidad solicitada antes de enviar.');
            return;
        }
        try {
            setError('');
            await crearOrden({
                proveedorId: parseInt(proveedorId, 10),
                administradorId: usuario.idUsuario,
                productos: items.map(i => ({
                    productoId: parseInt(i.productoId, 10),
                    cantidadSolicitada: parseInt(i.cantidadSolicitada, 10)
                }))
            });
            setExito('Orden de compra creada correctamente.');
            setMostrarForm(false);
            setProveedorId('');
            setItems([{ productoId: '', cantidadSolicitada: 1 }]);
            if (onOrdenCreada) onOrdenCreada();
            cargar();
        } catch (err) {
            setError(err.response?.data || 'Error al crear la orden.');
        }
    };

    const productosArray = Array.isArray(productos) ? productos : [];
    const proveedoresArray = Array.isArray(proveedores) ? proveedores : [];
    const ordenesArray = Array.isArray(ordenes) ? ordenes : [];

    const productosDisponibles = productosArray
    .filter(p => p.estado?.toString().toLowerCase() === 'activo')
    .filter(p => !proveedorId || p.proveedorId === parseInt(proveedorId, 10));

    const proveedorSeleccionado = proveedoresArray.find(p => p.idProveedor === parseInt(proveedorId, 10));

    const productosStockBajo = productosArray.filter(p => 
    p.estado?.toString().toLowerCase() === 'activo' && 
    p.stockActual <= 5
);

    const abrirDetalleOrden = async (idOrdenCompra) => {
        setError('');
        setDetalleOrden(null);
        setCargandoDetalle(true);
        try {
            const detalle = await getOrden(idOrdenCompra);
            setDetalleOrden(detalle);
        } catch (err) {
            setError('Error al cargar el detalle de la orden.');
        } finally {
            setCargandoDetalle(false);
        }
    };

    const cerrarDetalleOrden = () => setDetalleOrden(null);

    const getBadgeEstado = (estado) => {
        const colores = { 'SOLICITADO': '#aaa', 'LISTO PARA RETIRAR': '#E6B800', 'DEPOSITO': '#2d8c2d' };
        return <span className="badge-estado-pedido" style={{ background: colores[estado] || '#aaa' }}>{estado}</span>;
    };

    const puedeCrear = proveedorId && items.every(i => i.productoId && parseInt(i.cantidadSolicitada, 10) > 0);

    return (
        <div className="tab-contenido">
            <div className="tab-header">
                <h2 className="tab-titulo">📋 Órdenes de Compra</h2>
                <button type="button" className="btn-crear" onClick={() => {
                    setError('');
                    setExito('');
                    setProveedorId('');
                    setItems([{ productoId: '', cantidadSolicitada: 1 }]);
                    setMostrarForm(true);
                }}>
                    + Nueva orden
                </button>
            </div>

            {error && <p className="tab-error">{error}</p>}
            {exito && <p className="tab-exito">{exito}</p>}

            {productosStockBajo.length > 0 && (
    <div style={{ background: '#fff3cd', border: '1px solid #E6B800', borderRadius: '8px', padding: '12px 16px', marginBottom: '16px', fontSize: '13px', color: '#856404' }}>
        <strong>⚠️ {productosStockBajo.length} producto/s con stock bajo (5 o menos unidades):</strong>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginTop: '8px' }}>
            {productosStockBajo.map(p => (
                <span key={p.idProducto} style={{
                    background: p.stockActual === 0 ? '#c0392b' : '#E6B800',
                    color: p.stockActual === 0 ? 'white' : '#333',
                    padding: '3px 10px',
                    borderRadius: '12px',
                    fontSize: '12px',
                    fontWeight: 'bold'
                }}>
                    {p.nombre}: {p.stockActual === 0 ? 'Sin stock' : `${p.stockActual} ud.`}
                </span>
            ))}
        </div>
    </div>
)}

            {ordenPreCargada && mostrarForm && (
                <div style={{ background: '#fff3cd', border: '1px solid #E6B800', borderRadius: '8px', padding: '12px 16px', marginBottom: '16px', fontSize: '14px', color: '#856404' }}>
                    ⚠️ Estás creando una orden para reponer un producto con faltante. El producto ya fue precargado en el formulario. Seleccioná el proveedor y la cantidad a reponer.
                </div>
            )}

            {mostrarForm && (
                <div className="form-card">
                    <h3>Nueva orden de compra</h3>
                    <div className="form-grid">
                        <select value={proveedorId} onChange={e => handleProveedorChange(e.target.value)}>
                            <option value="">Seleccionar proveedor</option>
                            {proveedoresArray.map(p => (
                                <option key={p.idProveedor} value={p.idProveedor}>{p.nombre}</option>
                            ))}
                        </select>
                    </div>
                    {proveedorSeleccionado ? (
                        <div className="form-subtitulo">
                            Proveedor seleccionado: <strong>{proveedorSeleccionado.nombre}</strong> · {proveedorSeleccionado.contacto || 'Sin contacto registrado'}
                        </div>
                    ) : (
                        <p className="form-subtitulo" style={{ color: '#555', marginTop: '10px' }}>
                            Seleccioná un proveedor para ver los productos disponibles.
                        </p>
                    )}
                    <div className="orden-items">
                        <h4>Productos</h4>
                        {items.map((item, i) => (
                            <div key={i} className="orden-item-row">
                                <select value={item.productoId} onChange={e => handleItemChange(i, 'productoId', e.target.value)}>
                                    <option value="">Seleccionar producto</option>
                                    {productosDisponibles.map(p => (
                                        <option key={p.idProducto} value={p.idProducto}>
                                            {p.nombre} {p.stockActual != null ? `— stock: ${p.stockActual}` : ''}
                                        </option>
                                    ))}
                                </select>
                                <input
                                    type="number"
                                    placeholder="Cantidad"
                                    min="1"
                                    value={item.cantidadSolicitada}
                                    onChange={e => handleItemChange(i, 'cantidadSolicitada', e.target.value)}
                                />
                                {items.length > 1 && (
                                    <button type="button" className="btn-baja" onClick={() => handleEliminarItem(i)}>✕</button>
                                )}
                            </div>
                        ))}
                        <button type="button" className="btn-agregar-item" onClick={handleAgregarItem}>
                            + Agregar producto
                        </button>
                        {proveedorId && productosDisponibles.length === 0 && (
                            <p className="tab-error" style={{ marginTop: '12px' }}>
                                No hay productos activos disponibles para este proveedor.
                            </p>
                        )}
                    </div>
                    <div className="form-acciones">
                        <button type="button" className="btn-guardar" onClick={handleCrear} disabled={!puedeCrear}>
                            Crear orden
                        </button>
                        <button type="button" className="btn-cancelar" onClick={() => {
                            setMostrarForm(false);
                            if (onOrdenCreada) onOrdenCreada();
                        }}>
                            Cancelar
                        </button>
                    </div>
                </div>
            )}

            {cargando ? <p>Cargando...</p> : (
                <table className="admin-tabla">
                    <thead>
                        <tr>
                            <th>ID</th>
                            <th>Proveedor</th>
                            <th>Repositor</th>
                            <th>Estado</th>
                            <th>Detalle</th>
                            <th>Fecha</th>
                        </tr>
                    </thead>
                    <tbody>
                        {ordenesArray.map(o => (
                            <tr key={o.idOrdenCompra}>
                                <td>{o.idOrdenCompra}</td>
                                <td>{o.proveedor}</td>
                                <td>{o.repositor}</td>
                                <td>{getBadgeEstado(o.estado)}</td>
                                <td>
                                    <button type="button" className="btn-detalle" onClick={() => abrirDetalleOrden(o.idOrdenCompra)}>
                                        Ver productos{o.totalProductos ? ` (${o.totalProductos})` : ''}
                                    </button>
                                </td>
                                <td>{new Date(o.fechaCreacion).toLocaleString('es-AR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            )}

            {detalleOrden && (
                <div className="modal-overlay" onClick={cerrarDetalleOrden}>
                    <div className="modal-card modal-grande" onClick={e => e.stopPropagation()}>
                        <div className="modal-detalle-header">
                            <h3>Orden de compra #{detalleOrden.idOrdenCompra}</h3>
                            <button type="button" className="modal-cerrar" onClick={cerrarDetalleOrden}>✕</button>
                        </div>
                        {cargandoDetalle ? <p>Cargando detalle...</p> : (
                            <>
                                <div className="modal-detalle-grid">
                                    <div className="modal-detalle-seccion">
                                        <h4>Proveedor</h4>
                                        <p>{detalleOrden.proveedor || '—'}</p>
                                        <p><strong>Fecha:</strong> {detalleOrden.fechaCreacion ? new Date(detalleOrden.fechaCreacion).toLocaleString('es-AR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '—'}</p>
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
                                    <h4>Productos solicitados</h4>
                                    <table className="admin-tabla" style={{ marginTop: '8px' }}>
                                        <thead>
                                            <tr>
                                                <th>Producto</th>
                                                <th>Cantidad solicitada</th>
                                                <th>Cantidad recibida</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {(detalleOrden.productos || detalleOrden.items || []).map((prod, index) => (
                                                <tr key={index}>
                                                    <td>{prod.nombre || prod.producto?.nombre || '—'}</td>
                                                    <td>{prod.cantidadSolicitada ?? prod.cantidad ?? '—'}</td>
                                                    <td>{prod.cantidadRecibida ?? '—'}</td>
                                                </tr>
                                            ))}
                                            {(detalleOrden.productos || detalleOrden.items || []).length === 0 && (
                                                <tr>
                                                    <td colSpan="3" style={{ textAlign: 'center', color: '#666' }}>
                                                        No hay productos vinculados en esta orden.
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