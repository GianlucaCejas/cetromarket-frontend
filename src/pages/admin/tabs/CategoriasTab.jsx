import '../../../styles/Shared.css';
import { useState, useEffect } from 'react';
import { getCategorias, crearCategoria, modificarCategoria, ocultarCategoria, reactivarCategoria, getProductosAdmin } from '../../../services/productoService';

const formVacio = { nombre: '' };

export default function CategoriasTab() {
    const [categorias, setCategorias] = useState([]);
    const [cargando, setCargando] = useState(true);
    const [error, setError] = useState('');
    const [exito, setExito] = useState('');
    const [mostrarForm, setMostrarForm] = useState(false);
    const [editando, setEditando] = useState(null);
    const [form, setForm] = useState(formVacio);
    const [filterMode, setFilterMode] = useState('activos');
    const [search, setSearch] = useState('');
    const [selectedIds, setSelectedIds] = useState([]);
    const [bulkLoading, setBulkLoading] = useState(false);
    const [detalleCategoria, setDetalleCategoria] = useState(null);
    const [detalleLoading, setDetalleLoading] = useState(false);

    useEffect(() => { cargar(); }, []);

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
            const data = await getCategorias(true);
            setCategorias(data);
        } catch (err) {
            setError('Error al cargar categorías.');
        } finally {
            setCargando(false);
        }
    };

    const handleGuardar = async () => {
        try {
            setError('');
            if (editando) {
                await modificarCategoria(editando, form);
                setExito('Categoría modificada correctamente.');
            } else {
                await crearCategoria(form);
                setExito('Categoría creada correctamente.');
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
        if (!window.confirm('¿Ocultar esta categoría?')) return;
        try {
            await ocultarCategoria(id);
            setCategorias(prev => Array.isArray(prev) ? prev.map(c => c.idCategoria === id ? { ...c, estado: 'inactivo' } : c) : prev);
            setExito('Categoría ocultada correctamente.');
            cargar();
        } catch (err) {
            setError(err.response?.data || 'Error al ocultar categoría.');
        }
    };

    const handleReactivar = async (id) => {
        try {
            await reactivarCategoria(id);
            setCategorias(prev => Array.isArray(prev) ? prev.map(c => c.idCategoria === id ? { ...c, estado: 'activo' } : c) : prev);
            setExito('Categoría reactivada correctamente.');
            cargar();
        } catch (err) {
            setError(err.response?.data || 'Error al reactivar categoría.');
        }
    };

    const categoriasArray = Array.isArray(categorias) ? categorias : [];
    const activosCount = categoriasArray.filter(c => c.estado?.toString().toLowerCase() === 'activo').length;
    const ocultosCount = categoriasArray.filter(c => c.estado?.toString().toLowerCase() === 'inactivo').length;

    const filtered = categoriasArray
        .filter(c => {
            if (filterMode === 'activos') return c.estado?.toString().toLowerCase() === 'activo';
            if (filterMode === 'ocultos') return c.estado?.toString().toLowerCase() === 'inactivo';
            return true;
        })
        .filter(c => !search || c.nombre?.toLowerCase().includes(search.toLowerCase()));

    const toggleSelect = (id) => {
        setSelectedIds(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
    };

    const selectAllVisible = () => {
        const ids = filtered.map(c => c.idCategoria);
        setSelectedIds(ids);
    };

    const clearSelection = () => setSelectedIds([]);

    const handleBulkOcultar = async () => {
        if (selectedIds.length === 0) return;
        if (!window.confirm(`¿Ocultar ${selectedIds.length} categoría(s)?`)) return;
        setBulkLoading(true);
        try {
            setCategorias(prev => Array.isArray(prev) ? prev.map(c => selectedIds.includes(c.idCategoria) ? { ...c, estado: 'inactivo' } : c) : prev);
            await Promise.all(selectedIds.map(id => ocultarCategoria(id).catch(e => e)));
            setExito(`${selectedIds.length} categoría(s) ocultada(s).`);
            clearSelection();
            cargar();
        } catch (err) {
            setError('Error al ocultar categorías.');
        } finally {
            setBulkLoading(false);
        }
    };

    const handleBulkReactivar = async () => {
        if (selectedIds.length === 0) return;
        if (!window.confirm(`¿Reactivar ${selectedIds.length} categoría(s)?`)) return;
        setBulkLoading(true);
        try {
            setCategorias(prev => Array.isArray(prev) ? prev.map(c => selectedIds.includes(c.idCategoria) ? { ...c, estado: 'activo' } : c) : prev);
            await Promise.all(selectedIds.map(id => reactivarCategoria(id).catch(e => e)));
            setExito(`${selectedIds.length} categoría(s) reactivada(s).`);
            clearSelection();
            cargar();
        } catch (err) {
            setError('Error al reactivar categorías.');
        } finally {
            setBulkLoading(false);
        }
    };

    const abrirDetalle = async (categoria) => {
        setDetalleCategoria({ categoria, productos: [] });
        setDetalleLoading(true);
        try {
            const productos = await getProductosAdmin(true);
            const relacionados = (Array.isArray(productos) ? productos : []).filter(p => p.idCategoria === categoria.idCategoria);
            setDetalleCategoria({ categoria, productos: relacionados });
        } catch (err) {
            setError('Error al cargar detalle de categoría.');
            setDetalleCategoria(null);
        } finally {
            setDetalleLoading(false);
        }
    };

    const cerrarDetalle = () => setDetalleCategoria(null);

    return (
        <div className="tab-contenido">
            <div className="tab-header">
                <div>
                    <h2 className="tab-titulo">🏷️ Categorías</h2>
                </div>
                <div className="tab-header-right">
                    <div className="tab-filtros">
                        <button type="button" className={`btn-filtro ${filterMode === 'activos' ? 'activo' : ''}`} onClick={() => setFilterMode('activos')}>Activos ({activosCount})</button>
                        <button type="button" className={`btn-filtro ${filterMode === 'ocultos' ? 'activo' : ''}`} onClick={() => setFilterMode('ocultos')}>Ocultos ({ocultosCount})</button>
                        <button type="button" className={`btn-filtro ${filterMode === 'todos' ? 'activo' : ''}`} onClick={() => setFilterMode('todos')}>Todos ({categoriasArray.length})</button>
                    </div>
                    <div className="tab-toolbar">
                        <input className="search-input" placeholder="Buscar categoría..." value={search} onChange={e => setSearch(e.target.value)} />
                        <button className="btn-crear" onClick={() => { setForm(formVacio); setEditando(null); setMostrarForm(true); }}>+ Nueva categoría</button>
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
                    <h3>{editando ? 'Modificar categoría' : 'Nueva categoría'}</h3>
                    <div className="form-grid">
                        <input placeholder="Nombre" value={form.nombre} onChange={e => setForm({ ...form, nombre: e.target.value })} />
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
                            <th className="table-checkbox"><input type="checkbox" checked={selectedIds.length > 0 && selectedIds.length === filtered.length && filtered.length > 0} onChange={(e) => e.target.checked ? selectAllVisible() : clearSelection()} /></th>
                            <th>ID</th>
                            <th>Nombre</th>
                            <th>Estado</th>
                            <th>Acciones</th>
                        </tr>
                    </thead>
                    <tbody>
                        {filtered.map(c => (
                            <tr key={c.idCategoria} className={c.estado?.toString().toLowerCase() === 'inactivo' ? 'fila-inactiva' : ''}>
                                <td><input type="checkbox" checked={selectedIds.includes(c.idCategoria)} onChange={() => toggleSelect(c.idCategoria)} /></td>
                                <td>{c.idCategoria}</td>
                                <td><button className="link-like" onClick={() => abrirDetalle(c)}>{c.nombre}</button></td>
                                <td><span className={`badge-estado ${c.estado?.toString().toLowerCase()}`}>{c.estado}</span></td>
                                <td>
                                    <button className="btn-editar" onClick={() => { setForm({ nombre: c.nombre }); setEditando(c.idCategoria); setMostrarForm(true); }}>Editar</button>
                                    {c.estado?.toString().toLowerCase() === 'activo' ? (
                                        <button className="btn-baja" onClick={() => handleOcultar(c.idCategoria)}>Ocultar</button>
                                    ) : (
                                        <button className="btn-activar" onClick={() => handleReactivar(c.idCategoria)}>Activar</button>
                                    )}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            )}

            {detalleCategoria && (
                <div className="modal-overlay">
                    <div className="modal-card">
                        <h3 className="modal-titulo">Categoría: {detalleCategoria.categoria.nombre}</h3>
                        {detalleLoading ? <p>Cargando productos...</p> : (
                            <>
                                <p className="modal-texto">Productos relacionados: {detalleCategoria.productos.length}</p>
                                <ul className="detalle-productos-lista">
                                    {detalleCategoria.productos.slice(0, 10).map(prod => (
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