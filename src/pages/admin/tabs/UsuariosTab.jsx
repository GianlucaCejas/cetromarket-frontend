import '../../../styles/Shared.css';
import { useState, useEffect } from 'react';
import { getUsuarios, crearUsuario, modificarUsuario, ocultarUsuario, reactivarUsuario } from '../../../services/usuarioService';

const ROLES = ['Administrador', 'Repositor', 'Armador', 'Repartidor', 'Cliente'];
const ROLES_ALTA = ['Administrador', 'Repositor', 'Armador', 'Repartidor'];

const formVacio = {
    nombre: '', apellido: '', dni: '', direccion: '',
    username: '', rol: 'Repartidor'
};

export default function UsuariosTab() {
    const [usuarios, setUsuarios]             = useState([]);
    const [cargando, setCargando]             = useState(true);
    const [error, setError]                   = useState('');
    const [exito, setExito]                   = useState('');
    const [mostrarForm, setMostrarForm]       = useState(false);
    const [editando, setEditando]             = useState(null);
    const [form, setForm]                     = useState(formVacio);
    const [filterMode, setFilterMode]         = useState('activos');
    const [filterRole, setFilterRole]         = useState('');
    const [search, setSearch]                 = useState('');
    const [selectedIds, setSelectedIds]       = useState([]);
    const [bulkLoading, setBulkLoading]       = useState(false);
    const [passwordVisible, setPasswordVisible] = useState(null); // { username, password }

    useEffect(() => { cargar(); }, []);

    useEffect(() => {
        if (!error && !exito) return;
        const timer = setTimeout(() => { setError(''); setExito(''); }, 4000);
        return () => clearTimeout(timer);
    }, [error, exito]);

    const cargar = async () => {
        try {
            const data = await getUsuarios(true);
            setUsuarios(data);
        } catch (err) {
            setError('Error al cargar usuarios.');
        } finally {
            setCargando(false);
        }
    };

    const cerrarForm = () => {
        setMostrarForm(false);
        setEditando(null);
        setForm(formVacio);
    };

    const handleGuardar = async () => {
        try {
            setError('');
            if (editando) {
                await modificarUsuario(editando, form);
                setExito('Usuario modificado correctamente.');
                cerrarForm();
                cargar();
            } else {
                // Alta: el backend genera la contraseña temporal y la devuelve
                const res = await crearUsuario(form);
                cerrarForm();
                cargar();
                // Mostrar modal con credenciales generadas (igual que Recuperación)
                if (res?.username && res?.passwordTemporal) {
                    setPasswordVisible({
                        username: res.username,
                        password: res.passwordTemporal,
                    });
                } else {
                    setExito('Usuario creado correctamente.');
                }
            }
        } catch (err) {
            setError(err.response?.data || 'Error al guardar.');
        }
    };

    const handleEditar = (u) => {
        setForm({
            nombre: u.nombre, apellido: u.apellido,
            dni: u.dni, direccion: u.direccion || '',
            username: u.username, rol: u.rol
        });
        setEditando(u.idUsuario);
        setMostrarForm(true);
    };

    const handleOcultar = async (id) => {
        if (!window.confirm('¿Ocultar este usuario?')) return;
        try {
            await ocultarUsuario(id);
            setUsuarios(prev => Array.isArray(prev) ? prev.map(u => u.idUsuario === id ? { ...u, estado: 'inactivo' } : u) : prev);
            setExito('Usuario ocultado correctamente.');
            cargar();
        } catch (err) {
            setError(err.response?.data || 'Error al ocultar usuario.');
        }
    };

    const handleReactivar = async (id) => {
        try {
            await reactivarUsuario(id);
            setUsuarios(prev => Array.isArray(prev) ? prev.map(u => u.idUsuario === id ? { ...u, estado: 'activo' } : u) : prev);
            setExito('Usuario reactivado correctamente.');
            cargar();
        } catch (err) {
            setError(err.response?.data || 'Error al reactivar usuario.');
        }
    };

    const usuariosArray = Array.isArray(usuarios) ? usuarios : [];
    const activosCount  = usuariosArray.filter(u => u.estado?.toString().toLowerCase() === 'activo').length;
    const ocultosCount  = usuariosArray.filter(u => u.estado?.toString().toLowerCase() === 'inactivo').length;

    const filtered = usuariosArray
        .filter(u => {
            if (filterMode === 'activos') return u.estado?.toString().toLowerCase() === 'activo';
            if (filterMode === 'ocultos') return u.estado?.toString().toLowerCase() === 'inactivo';
            return true;
        })
        .filter(u => !filterRole || u.rol === filterRole)
        .filter(u => !search || (
            `${u.nombre} ${u.apellido}`.toLowerCase().includes(search.toLowerCase()) ||
            u.username?.toLowerCase().includes(search.toLowerCase()) ||
            u.rol?.toLowerCase().includes(search.toLowerCase())
        ));

    const toggleSelect    = (id) => setSelectedIds(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
    const selectAllVisible = () => setSelectedIds(filtered.map(u => u.idUsuario));
    const clearSelection  = () => setSelectedIds([]);

    const handleBulkOcultar = async () => {
        if (selectedIds.length === 0) return;
        if (!window.confirm(`¿Ocultar ${selectedIds.length} usuario(s)?`)) return;
        setBulkLoading(true);
        try {
            setUsuarios(prev => Array.isArray(prev) ? prev.map(u => selectedIds.includes(u.idUsuario) ? { ...u, estado: 'inactivo' } : u) : prev);
            await Promise.all(selectedIds.map(id => ocultarUsuario(id).catch(e => e)));
            setExito(`${selectedIds.length} usuario(s) ocultado(s).`);
            clearSelection();
            cargar();
        } catch { setError('Error al ocultar usuarios.'); }
        finally { setBulkLoading(false); }
    };

    const handleBulkReactivar = async () => {
        if (selectedIds.length === 0) return;
        if (!window.confirm(`¿Reactivar ${selectedIds.length} usuario(s)?`)) return;
        setBulkLoading(true);
        try {
            setUsuarios(prev => Array.isArray(prev) ? prev.map(u => selectedIds.includes(u.idUsuario) ? { ...u, estado: 'activo' } : u) : prev);
            await Promise.all(selectedIds.map(id => reactivarUsuario(id).catch(e => e)));
            setExito(`${selectedIds.length} usuario(s) reactivado(s).`);
            clearSelection();
            cargar();
        } catch { setError('Error al reactivar usuarios.'); }
        finally { setBulkLoading(false); }
    };

    return (
        <div className="tab-contenido">
            <div className="tab-header">
                <div>
                    <h2 className="tab-titulo">👥 Usuarios</h2>
                </div>
                <div className="tab-header-right">
                    <div className="tab-filtros">
                        <button type="button" className={`btn-filtro ${filterMode === 'activos' ? 'activo' : ''}`} onClick={() => setFilterMode('activos')}>
                            Activos ({activosCount})
                        </button>
                        <button type="button" className={`btn-filtro ${filterMode === 'ocultos' ? 'activo' : ''}`} onClick={() => setFilterMode('ocultos')}>
                            Ocultos ({ocultosCount})
                        </button>
                        <button type="button" className={`btn-filtro ${filterMode === 'todos' ? 'activo' : ''}`} onClick={() => setFilterMode('todos')}>
                            Todos ({usuariosArray.length})
                        </button>
                    </div>
                    <div className="tab-toolbar">
                        <select className="search-input" value={filterRole} onChange={e => setFilterRole(e.target.value)}>
                            <option value="">Todos los roles</option>
                            {ROLES.map(r => <option key={r} value={r}>{r}</option>)}
                        </select>
                        <input
                            className="search-input"
                            placeholder="Buscar usuario..."
                            value={search}
                            onChange={e => setSearch(e.target.value)}
                        />
                        <button className="btn-crear" onClick={() => { setForm(formVacio); setEditando(null); setMostrarForm(true); }}>
                            + Nuevo usuario
                        </button>
                    </div>
                </div>
            </div>

            <div className="bulk-actions-row">
                <div className="bulk-actions">
                    <button type="button" className="btn-accion" onClick={selectAllVisible}>Seleccionar visibles</button>
                    <button type="button" className="btn-accion" onClick={clearSelection}>Limpiar selección</button>
                    <button type="button" className="btn-peligro" disabled={selectedIds.length === 0 || bulkLoading} onClick={handleBulkOcultar}>Ocultar seleccionados</button>
                    <button type="button" className="btn-primario" disabled={selectedIds.length === 0 || bulkLoading} onClick={handleBulkReactivar}>Reactivar seleccionados</button>
                </div>
                {selectedIds.length > 0 && <span className="selection-summary">{selectedIds.length} seleccionado(s)</span>}
            </div>

            {error && <p className="tab-error status-message">{error}</p>}
            {exito && <p className="tab-exito status-message">{exito}</p>}

            {/* ── Formulario alta / edición ── */}
            {mostrarForm && (
                <div className="form-card" style={{ position: 'relative' }}>
                    <button
                        onClick={cerrarForm}
                        title="Cerrar"
                        style={{ position: 'absolute', top: '14px', right: '14px', background: 'none', border: 'none', fontSize: '20px', color: '#888', cursor: 'pointer', padding: '2px 6px', borderRadius: '4px' }}
                    >
                        ✕
                    </button>
                    <h3 style={{ marginRight: '32px' }}>
                        {editando ? 'Modificar usuario' : 'Nuevo usuario'}
                    </h3>
                    {!editando && (
                        <p style={{ fontSize: '13px', color: '#666', margin: '0 0 14px', lineHeight: '1.5' }}>
                            🔑 Se generará una contraseña temporal automáticamente que deberás comunicarle al usuario.
                        </p>
                    )}
                    <div className="form-grid">
                        <input placeholder="Nombre"   value={form.nombre}    onChange={e => setForm({ ...form, nombre: e.target.value })} />
                        <input placeholder="Apellido" value={form.apellido}  onChange={e => setForm({ ...form, apellido: e.target.value })} />
                        <input placeholder="DNI"      value={form.dni}       onChange={e => setForm({ ...form, dni: e.target.value })} />
                        <input placeholder="Dirección" value={form.direccion} onChange={e => setForm({ ...form, direccion: e.target.value })} />
                        <input placeholder="Username" value={form.username}  onChange={e => setForm({ ...form, username: e.target.value })} />
                        <select value={form.rol} onChange={e => setForm({ ...form, rol: e.target.value })}>
                            {(editando ? ROLES : ROLES_ALTA).map(r => <option key={r} value={r}>{r}</option>)}
                        </select>
                    </div>
                    <div className="form-acciones">
                        <button className="btn-guardar" onClick={handleGuardar}>
                            {editando ? 'Guardar cambios' : 'Crear usuario'}
                        </button>
                        <button className="btn-cancelar" onClick={cerrarForm}>Cancelar</button>
                    </div>
                </div>
            )}

            {/* ── Modal de credenciales generadas (igual que Recuperación) ── */}
            {passwordVisible && (
                <div className="modal-overlay" onClick={() => setPasswordVisible(null)}>
                    <div className="modal-card" onClick={e => e.stopPropagation()}>
                        <h3 className="modal-titulo" style={{ color: '#2d8c2d' }}>✅ Usuario creado</h3>
                        <p className="modal-texto">
                            Comunicale estas credenciales al usuario <strong>{passwordVisible.username}</strong>:
                        </p>
                        <div style={{ background: '#f5f5f5', border: '1px solid #ddd', borderRadius: '8px', padding: '16px', marginBottom: '12px' }}>
                            <p style={{ margin: '0 0 8px', fontSize: '13px', color: '#666' }}>Usuario</p>
                            <p style={{ margin: '0 0 16px', fontSize: '18px', fontWeight: 'bold', fontFamily: 'monospace', color: '#2d2d2d' }}>
                                {passwordVisible.username}
                            </p>
                            <p style={{ margin: '0 0 8px', fontSize: '13px', color: '#666' }}>Contraseña temporal</p>
                            <span style={{ fontSize: '26px', fontWeight: 'bold', letterSpacing: '4px', color: '#2d2d2d', fontFamily: 'monospace' }}>
                                {passwordVisible.password}
                            </span>
                        </div>
                        <p style={{ fontSize: '12px', color: '#c0392b', marginBottom: '20px', lineHeight: '1.5' }}>
                            ⚠️ Esta contraseña solo se muestra una vez. Anotala antes de cerrar.<br />
                            El usuario deberá cambiarla al iniciar sesión por primera vez.
                        </p>
                        <div className="modal-acciones">
                            <button className="modal-btn-confirmar" style={{ background: '#2d2d2d' }} onClick={() => setPasswordVisible(null)}>
                                Entendido, cerrar
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {cargando ? <p>Cargando...</p> : (
                <table className="admin-tabla">
                    <thead>
                        <tr>
                            <th className="table-checkbox">
                                <input
                                    type="checkbox"
                                    checked={selectedIds.length > 0 && selectedIds.length === filtered.length && filtered.length > 0}
                                    onChange={e => e.target.checked ? selectAllVisible() : clearSelection()}
                                />
                            </th>
                            <th>ID</th>
                            <th>Nombre</th>
                            <th>Username</th>
                            <th>Rol</th>
                            <th>Estado</th>
                            <th>Acciones</th>
                        </tr>
                    </thead>
                    <tbody>
                        {filtered.map(u => (
                            <tr key={u.idUsuario} className={u.estado?.toString().toLowerCase() === 'inactivo' ? 'fila-inactiva' : ''}>
                                <td>
                                    <input
                                        type="checkbox"
                                        checked={selectedIds.includes(u.idUsuario)}
                                        onChange={() => toggleSelect(u.idUsuario)}
                                    />
                                </td>
                                <td>{u.idUsuario}</td>
                                <td>{u.nombre} {u.apellido}</td>
                                <td>{u.username}</td>
                                <td><span className="badge-rol">{u.rol}</span></td>
                                <td><span className={`badge-estado ${u.estado?.toString().toLowerCase()}`}>{u.estado}</span></td>
                                <td>
                                    <button className="btn-editar" onClick={() => handleEditar(u)}>Editar</button>
                                    {u.estado?.toString().toLowerCase() === 'activo' ? (
                                        <button className="btn-baja" onClick={() => handleOcultar(u.idUsuario)}>Ocultar</button>
                                    ) : (
                                        <button className="btn-activar" onClick={() => handleReactivar(u.idUsuario)}>Activar</button>
                                    )}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            )}
        </div>
    );
}