import '../../../styles/Shared.css';
import { useState, useEffect } from 'react';
import { getProveedores, crearProveedor, modificarProveedor, bajaProveedor, ocultarProveedor, reactivarProveedor, getProductosAdmin } from '../../../services/productoService';

const formVacio = { nombre: '', contacto: '' };

export default function ProveedoresTab() {
    const [proveedores, setProveedores] = useState([]);
    const [cargando, setCargando] = useState(true);
    const [error, setError] = useState('');
    const [exito, setExito] = useState('');
    const [mostrarForm, setMostrarForm] = useState(false);
    const [editando, setEditando] = useState(null);
    const [form, setForm] = useState(formVacio);

    useEffect(() => { cargar(); }, []);
    const [filterMode, setFilterMode] = useState('activos'); // 'activos' | 'ocultos' | 'todos'
    const [search, setSearch] = useState('');
    const [selectedIds, setSelectedIds] = useState([]);
    const [bulkLoading, setBulkLoading] = useState(false);
    const [detalleProvider, setDetalleProvider] = useState(null); // { proveedor, productos: [] }
    const [detalleLoading, setDetalleLoading] = useState(false);

    useEffect(() => {
        if (!error && !exito) return;
        const timer = setTimeout(() => {
            setError('');
            setExito('');
        }, 4000);
        return () => clearTimeout(timer);
    }, [error, exito]);

    const cargar = async () => {
        try {
            const data = await getProveedores(true); // traer también inactivos para el admin
            setProveedores(data);
        } catch (err) {
            setError('Error al cargar proveedores.');
        } finally {
            setCargando(false);
        }
    };

    const handleGuardar = async () => {
        try {
            setError('');
            if (editando) {
                await modificarProveedor(editando, form);
                setExito('Proveedor modificado correctamente.');
            } else {
                await crearProveedor(form);
                setExito('Proveedor creado correctamente.');
            }
            setMostrarForm(false);
            setEditando(null);
            setForm(formVacio);
            cargar();
        } catch (err) {
            setError(err.response?.data || 'Error al guardar.');
        }
    };

    const handleOcultar = async (id) => {
        if (!window.confirm('¿Ocultar este proveedor?')) return;
        try {
            await ocultarProveedor(id);
            // actualizar estado local optimísticamente para que la vista 'Ocultos' se actualice inmediatamente
            setProveedores(prev => Array.isArray(prev) ? prev.map(p => p.idProveedor === id ? { ...p, estado: 'inactivo' } : p) : prev);
            setExito('Proveedor ocultado correctamente.');
            // refrescar en segundo plano para asegurar consistencia con el servidor
            cargar();
        } catch (err) {
            setError(err.response?.data || 'Error al ocultar proveedor.');
        }
    };

    const handleReactivar = async (id) => {
        try {
            await reactivarProveedor(id);
            // actualizar estado local optimísticamente para reflejar la reactivación
            setProveedores(prev => Array.isArray(prev) ? prev.map(p => p.idProveedor === id ? { ...p, estado: 'activo' } : p) : prev);
            setExito('Proveedor reactivado correctamente.');
            // refrescar en segundo plano
            cargar();
        } catch (err) {
            setError(err.response?.data || 'Error al reactivar proveedor.');
        }
    };

    const proveedoresArray = Array.isArray(proveedores) ? proveedores : [];
    const activosCount = proveedoresArray.filter(p => p.estado?.toString().toLowerCase() === 'activo').length;
    const ocultosCount = proveedoresArray.filter(p => p.estado?.toString().toLowerCase() === 'inactivo').length;

    const filtered = proveedoresArray
        .filter(p => {
            if (filterMode === 'activos') return p.estado?.toString().toLowerCase() === 'activo';
            if (filterMode === 'ocultos') return p.estado?.toString().toLowerCase() === 'inactivo';
            return true;
        })
        .filter(p => !search || p.nombre?.toLowerCase().includes(search.toLowerCase()) || (p.contacto || '').toLowerCase().includes(search.toLowerCase()));

    const toggleSelect = (id) => {
        setSelectedIds(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
    };

    const selectAllVisible = () => {
        const ids = filtered.map(p => p.idProveedor);
        setSelectedIds(ids);
    };

    const clearSelection = () => setSelectedIds([]);

    const handleBulkOcultar = async () => {
        if (selectedIds.length === 0) return;
        if (!window.confirm(`¿Ocultar ${selectedIds.length} proveedor(es)?`)) return;
        setBulkLoading(true);
        try {
            // optimista
            setProveedores(prev => Array.isArray(prev) ? prev.map(p => selectedIds.includes(p.idProveedor) ? { ...p, estado: 'inactivo' } : p) : prev);
            await Promise.all(selectedIds.map(id => ocultarProveedor(id).catch(e => e)));
            setExito(`${selectedIds.length} proveedor(es) ocultado(s).`);
            clearSelection();
            cargar();
        } catch (err) {
            setError('Error al ocultar proveedores.');
        } finally {
            setBulkLoading(false);
        }
    };

    const handleBulkReactivar = async () => {
        if (selectedIds.length === 0) return;
        if (!window.confirm(`¿Reactivar ${selectedIds.length} proveedor(es)?`)) return;
        setBulkLoading(true);
        try {
            setProveedores(prev => Array.isArray(prev) ? prev.map(p => selectedIds.includes(p.idProveedor) ? { ...p, estado: 'activo' } : p) : prev);
            await Promise.all(selectedIds.map(id => reactivarProveedor(id).catch(e => e)));
            setExito(`${selectedIds.length} proveedor(es) reactivado(s).`);
            clearSelection();
            cargar();
        } catch (err) {
            setError('Error al reactivar proveedores.');
        } finally {
            setBulkLoading(false);
        }
    };

    const abrirDetalle = async (proveedor) => {
        setDetalleProvider({ proveedor, productos: [] });
        setDetalleLoading(true);
        try {
            const productos = await getProductosAdmin(true);
            const relacionados = (Array.isArray(productos) ? productos : []).filter(p => p.idProveedor === proveedor.idProveedor);
            setDetalleProvider({ proveedor, productos: relacionados });
        } catch (err) {
            setError('Error al cargar detalle de proveedor.');
            setDetalleProvider(null);
        } finally {
            setDetalleLoading(false);
        }
    };

    const cerrarDetalle = () => setDetalleProvider(null);

    return (
        <div className="tab-contenido">
            <div className="tab-header">
            <div>
                <h2 className="tab-titulo">🏭 Proveedores</h2>
            </div>
            <div className="tab-header-right">
                <div className="tab-filtros">
                    <button type="button" className={`btn-filtro ${filterMode === 'activos' ? 'activo' : ''}`} onClick={() => setFilterMode('activos')}>Activos ({activosCount})</button>
                    <button type="button" className={`btn-filtro ${filterMode === 'ocultos' ? 'activo' : ''}`} onClick={() => setFilterMode('ocultos')}>Ocultos ({ocultosCount})</button>
                    <button type="button" className={`btn-filtro ${filterMode === 'todos' ? 'activo' : ''}`} onClick={() => setFilterMode('todos')}>Todos ({proveedoresArray.length})</button>
                </div>
                <div className="tab-toolbar">
                    <input className="search-input" placeholder="Buscar proveedor..." value={search} onChange={e => setSearch(e.target.value)} />
                    <button className="btn-crear" onClick={() => { setForm(formVacio); setEditando(null); setMostrarForm(true); }}>+ Nuevo proveedor</button>
                </div>
            </div>
        </div>
        <div className="bulk-actions-row">
            <div className="bulk-actions">
                <button type="button" className="btn-accion" onClick={selectAllVisible}>Seleccionar visibles</button>
                <button type="button" className="btn-accion" onClick={clearSelection}>Limpiar selección</button>
                <button type="button" className="btn-peligro" disabled={selectedIds.length===0 || bulkLoading} onClick={handleBulkOcultar}>Ocultar seleccionados</button>
                <button type="button" className="btn-primario" disabled={selectedIds.length===0 || bulkLoading} onClick={handleBulkReactivar}>Reactivar seleccionados</button>
            </div>
            {selectedIds.length > 0 && <span className="selection-summary">{selectedIds.length} seleccionado(s)</span>}
        </div>


            {error && <p className="tab-error status-message">{error}</p>}
            {exito && <p className="tab-exito status-message">{exito}</p>}

            {mostrarForm && (
                <div className="form-card">
                    <h3>{editando ? 'Modificar proveedor' : 'Nuevo proveedor'}</h3>
                    <div className="form-grid">
                        <input placeholder="Nombre" value={form.nombre} onChange={e => setForm({...form, nombre: e.target.value})} />
                        <input placeholder="Contacto" value={form.contacto} onChange={e => setForm({...form, contacto: e.target.value})} />
                    </div>
                    <div className="form-acciones">
                        <button className="btn-guardar" onClick={handleGuardar}>Guardar</button>
                        <button className="btn-cancelar" onClick={() => setMostrarForm(false)}>Cancelar</button>
                    </div>
                </div>
            )}

            {cargando ? <p>Cargando...</p> : (
                <table className="admin-tabla">
                    <thead>
                        <tr>
                            <th className="table-checkbox"><input type="checkbox" checked={selectedIds.length>0 && selectedIds.length===filtered.length && filtered.length>0} onChange={(e) => e.target.checked ? selectAllVisible() : clearSelection()} /></th>
                            <th>ID</th>
                            <th>Nombre</th>
                            <th>Contacto</th>
                            <th>Estado</th>
                            <th>Acciones</th>
                        </tr>
                    </thead>
                    <tbody>
                        {filtered.map(p => (
                            <tr key={p.idProveedor} className={p.estado?.toString().toLowerCase() === 'inactivo' ? 'fila-inactiva' : ''}>
                                <td><input type="checkbox" checked={selectedIds.includes(p.idProveedor)} onChange={() => toggleSelect(p.idProveedor)} /></td>
                                <td>{p.idProveedor}</td>
                                <td><button className="link-like" onClick={() => abrirDetalle(p)}>{p.nombre}</button></td>
                                <td>{p.contacto}</td>
                                <td><span className={`badge-estado ${p.estado?.toString().toLowerCase()}`}>{p.estado}</span></td>
                                <td>
                                    <button type="button" className="btn-editar" onClick={() => { setForm({ nombre: p.nombre, contacto: p.contacto }); setEditando(p.idProveedor); setMostrarForm(true); }}>Editar</button>
                                    {p.estado?.toString().toLowerCase() === 'activo' ? (
                                        <button type="button" className="btn-baja" onClick={() => handleOcultar(p.idProveedor)}>Ocultar</button>
                                    ) : (
                                        <button type="button" className="btn-activar" onClick={() => handleReactivar(p.idProveedor)}>Activar</button>
                                    )}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            )}

            {/* Detalle modal */}
            {detalleProvider && (
                <div className="modal-overlay">
                    <div className="modal-card">
                        <h3 className="modal-titulo">Proveedor: {detalleProvider.proveedor.nombre}</h3>
                        <p className="modal-texto">Contacto: {detalleProvider.proveedor.contacto}</p>
                        {detalleLoading ? <p>Cargando productos...</p> : (
                            <>
                                <p className="modal-texto">Productos relacionados: {detalleProvider.productos.length}</p>
                                <ul className="detalle-productos-lista">
                                    {detalleProvider.productos.slice(0,10).map(prod => (
                                        <li key={prod.idProducto}>{prod.nombre} (Stock: {prod.stock ?? '-'})</li>
                                    ))}
                                </ul>
                            </>
                        )}
                        <div className="modal-acciones">
                            <button className="modal-btn-cancelar" onClick={cerrarDetalle}>Cerrar</button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}