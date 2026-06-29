import '../../../styles/Shared.css';
import { useState, useEffect } from 'react';
import { useAuth } from '../../../context/AuthContext';
import { getUbicaciones, asignarUbicacion } from '../../../services/productoService';

const PASILLOS = [1, 2, 3, 4];
const GONDOLAS = [1, 2, 3, 4, 5, 6, 7, 8];
const ESTANTES = [1, 2, 3, 4, 5, 6, 7, 8];
const CAPACIDAD_ESTANTE = 50;

const ubicVacio = { nroPasillo: '', nroGondola: '', nroEstante: '', cantidadEnEstante: '' };

export default function UbicacionesTab() {
    const [productos, setProductos] = useState([]);
    const [ocupacion, setOcupacion] = useState([]);
    const [cargando, setCargando] = useState(true);
    const [error, setError] = useState('');
    const [exito, setExito] = useState('');
    const [editando, setEditando] = useState(null);
    const [form, setForm] = useState(ubicVacio);
    const [busqueda, setBusqueda] = useState('');
    const { usuario } = useAuth();

    useEffect(() => { cargar(); }, []);

    const mostrarMensaje = (tipo, texto) => {
        if (tipo === 'exito') setExito(texto);
        else setError(texto);
        setTimeout(() => { setExito(''); setError(''); }, 4000);
    };

    const cargar = async () => {
        try {
            const data = await getUbicaciones();
            setProductos(Array.isArray(data?.productos) ? data.productos : []);
            setOcupacion(Array.isArray(data?.ocupacion) ? data.ocupacion : []);
        } catch (err) {
            mostrarMensaje('error', 'Error al cargar ubicaciones.');
        } finally {
            setCargando(false);
        }
    };

    const getOcupacionEstante = (pasillo, gondola, estante) => {
        const est = ocupacion.find(o =>
            o.pasillo === parseInt(pasillo) &&
            o.gondola === parseInt(gondola) &&
            o.estante === parseInt(estante)
        );
        return est ? est.cantidad : 0;
    };

    const getColorOcupacion = (cantidad) => {
        if (cantidad >= CAPACIDAD_ESTANTE) return '#c0392b';
        if (cantidad >= 45) return '#E6B800';
        return '#2d8c2d';
    };

    const getEstanteLabel = (pasillo, gondola, estante, cantidadEnEstante) => {
        if (!pasillo || !gondola || !estante) return null;
        const totalEstante = getOcupacionEstante(pasillo, gondola, estante);
        const color = getColorOcupacion(totalEstante);
        return (
            <span style={{ fontSize: '11px', color, fontWeight: 'bold', marginLeft: '8px' }}>
                ({totalEstante}/{CAPACIDAD_ESTANTE} un.)
            </span>
        );
    };

    const getDisponibleEstante = (pasillo, gondola, estante) => {
        const ocupado = getOcupacionEstante(pasillo, gondola, estante);
        return CAPACIDAD_ESTANTE - ocupado;
    };

    const handleGuardar = async () => {
        if (!form.nroPasillo || !form.nroGondola || !form.nroEstante) {
            mostrarMensaje('error', 'Completá todos los campos de ubicación.');
            return;
        }

        if (!form.cantidadEnEstante || parseInt(form.cantidadEnEstante) <= 0) {
            mostrarMensaje('error', 'Ingresá la cantidad de unidades a almacenar en este estante.');
            return;
        }

        const cantidad = parseInt(form.cantidadEnEstante);
        const disponible = getDisponibleEstante(form.nroPasillo, form.nroGondola, form.nroEstante);

        if (cantidad > disponible) {
            mostrarMensaje('error', `El estante solo tiene ${disponible} unidades disponibles de ${CAPACIDAD_ESTANTE}.`);
            return;
        }

        try {
            await asignarUbicacion(editando, {
                productoId: editando,
                nroPasillo: parseInt(form.nroPasillo),
                nroGondola: parseInt(form.nroGondola),
                nroEstante: parseInt(form.nroEstante),
                cantidadEnEstante: cantidad,
                administradorId: usuario.idUsuario
            });
            mostrarMensaje('exito', 'Ubicación asignada correctamente.');
            setEditando(null);
            setForm(ubicVacio);
            cargar();
        } catch (err) {
            mostrarMensaje('error', err.response?.data || 'Error al asignar ubicación.');
        }
    };

    const productosFiltrados = productos.filter(p =>
        p.nombre.toLowerCase().includes(busqueda.toLowerCase()) ||
        p.categoria.toLowerCase().includes(busqueda.toLowerCase())
    );

    const sinUbicacion = productosFiltrados.filter(p => !p.ubicacion);
    const conUbicacion = productosFiltrados.filter(p => p.ubicacion);
    const estantesCriticos = ocupacion.filter(o => o.cantidad >= 45);

    const FormUbicacion = ({ productoId, ubicacionActual }) => (
        <tr key={`form-${productoId}`}>
            <td colSpan={6}>
                <div className="ubicacion-form-inline" style={{ flexWrap: 'wrap', gap: '8px' }}>
                    <select value={form.nroPasillo} onChange={e => setForm({ ...form, nroPasillo: e.target.value })}>
                        <option value="">Pasillo</option>
                        {PASILLOS.map(n => <option key={n} value={n}>Pasillo {n}</option>)}
                    </select>
                    <select value={form.nroGondola} onChange={e => setForm({ ...form, nroGondola: e.target.value })}>
                        <option value="">Góndola</option>
                        {GONDOLAS.map(n => <option key={n} value={n}>Góndola {n}</option>)}
                    </select>
                    <select value={form.nroEstante} onChange={e => setForm({ ...form, nroEstante: e.target.value })}>
                        <option value="">Estante</option>
                        {ESTANTES.map(n => <option key={n} value={n}>Estante {n}</option>)}
                    </select>
                    <input
                        type="number"
                        min="1"
                        max={CAPACIDAD_ESTANTE}
                        placeholder="Unidades a guardar"
                        value={form.cantidadEnEstante}
                        onChange={e => setForm({ ...form, cantidadEnEstante: e.target.value })}
                        style={{ padding: '8px 12px', border: '1px solid #ccc', borderRadius: '6px', fontSize: '14px', width: '160px' }}
                    />
                    {form.nroPasillo && form.nroGondola && form.nroEstante && (
                        <span style={{
                            fontSize: '12px', fontWeight: 'bold',
                            color: getColorOcupacion(getOcupacionEstante(form.nroPasillo, form.nroGondola, form.nroEstante))
                        }}>
                            {getOcupacionEstante(form.nroPasillo, form.nroGondola, form.nroEstante)}/{CAPACIDAD_ESTANTE} un. · Disponible: {getDisponibleEstante(form.nroPasillo, form.nroGondola, form.nroEstante)}
                        </span>
                    )}
                    <button className="btn-guardar" onClick={handleGuardar}>Guardar</button>
                    <button className="btn-cancelar" onClick={() => { setEditando(null); setForm(ubicVacio); }}>Cancelar</button>
                </div>
            </td>
        </tr>
    );

    return (
        <div className="tab-contenido">
            <div className="tab-header">
                <h2 className="tab-titulo">📍 Ubicaciones</h2>
                <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                    <span style={{ fontSize: '13px', color: '#888' }}>
                        {sinUbicacion.length} sin asignar · {conUbicacion.length} asignados
                    </span>
                    <input
                        placeholder="🔍 Buscar producto o categoría..."
                        value={busqueda}
                        onChange={e => setBusqueda(e.target.value)}
                        style={{ padding: '8px 12px', border: '1px solid #ccc', borderRadius: '6px', fontSize: '13px', width: '260px' }}
                    />
                </div>
            </div>

            {error && <p className="tab-error">{error}</p>}
            {exito && <p className="tab-exito">{exito}</p>}

            {/* Alerta de estantes críticos */}
            {estantesCriticos.length > 0 && (
                <div style={{ background: '#fff3cd', border: '1px solid #E6B800', borderRadius: '8px', padding: '12px 16px', marginBottom: '16px', fontSize: '13px', color: '#856404' }}>
                    <strong>⚠️ Estantes con alta ocupación:</strong>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginTop: '8px' }}>
                        {estantesCriticos.map((o, i) => (
                            <span key={i} style={{
                                background: o.cantidad >= CAPACIDAD_ESTANTE ? '#c0392b' : '#E6B800',
                                color: o.cantidad >= CAPACIDAD_ESTANTE ? 'white' : '#333',
                                padding: '3px 10px', borderRadius: '12px',
                                fontSize: '12px', fontWeight: 'bold'
                            }}>
                                P{o.pasillo}-G{o.gondola}-E{o.estante}: {o.cantidad}/{CAPACIDAD_ESTANTE} un.
                            </span>
                        ))}
                    </div>
                </div>
            )}

            {cargando ? <p>Cargando...</p> : (
                <>
                    {/* Leyenda */}
                    <div style={{ display: 'flex', gap: '16px', marginBottom: '16px', fontSize: '12px' }}>
                        <span style={{ color: '#2d8c2d', fontWeight: 'bold' }}>● Disponible (0-44 un.)</span>
                        <span style={{ color: '#E6B800', fontWeight: 'bold' }}>● Casi lleno (45-49 un.)</span>
                        <span style={{ color: '#c0392b', fontWeight: 'bold' }}>● Lleno (50/50 un.)</span>
                    </div>

                    {/* Productos sin ubicación */}
                    {sinUbicacion.length > 0 && (
                        <>
                            <h3 style={{ color: '#c0392b', margin: '16px 0 8px 0', fontSize: '14px' }}>
                                ⚠️ Sin ubicación asignada ({sinUbicacion.length})
                            </h3>
                            <table className="admin-tabla" style={{ marginBottom: '24px' }}>
                                <thead>
                                    <tr>
                                        <th>Producto</th>
                                        <th>Categoría</th>
                                        <th>Pasillo</th>
                                        <th>Góndola</th>
                                        <th>Estante</th>
                                        <th>Acción</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {sinUbicacion.map(p => (
                                        <>
                                            <tr key={p.idProducto}>
                                                <td>{p.nombre}</td>
                                                <td>{p.categoria}</td>
                                                <td colSpan={3}>
                                                    <span style={{ color: '#aaa', fontSize: '12px' }}>Sin asignar</span>
                                                </td>
                                                <td>
                                                    <button className="btn-ubicacion" onClick={() => {
                                                        setEditando(p.idProducto);
                                                        setForm(ubicVacio);
                                                    }}>
                                                        Asignar
                                                    </button>
                                                </td>
                                            </tr>
                                            {editando === p.idProducto && (
                                                <FormUbicacion key={`form-${p.idProducto}`} productoId={p.idProducto} />
                                            )}
                                        </>
                                    ))}
                                </tbody>
                            </table>
                        </>
                    )}

                    {/* Productos con ubicación */}
                    <h3 style={{ color: '#2d8c2d', margin: '16px 0 8px 0', fontSize: '14px' }}>
                        ✅ Con ubicación asignada ({conUbicacion.length})
                    </h3>
                    {conUbicacion.length === 0 ? (
                        <p style={{ color: '#888', fontSize: '14px' }}>Ningún producto tiene ubicación asignada todavía.</p>
                    ) : (
                        <table className="admin-tabla">
                            <thead>
                                <tr>
                                    <th>Producto</th>
                                    <th>Categoría</th>
                                    <th>Pasillo</th>
                                    <th>Góndola</th>
                                    <th>Estante</th>
                                    <th>Acción</th>
                                </tr>
                            </thead>
                            <tbody>
                                {conUbicacion.map(p => (
                                    <>
                                        <tr key={p.idProducto}>
                                            <td>{p.nombre}</td>
                                            <td>{p.categoria}</td>
                                            <td>Pasillo {p.ubicacion.pasillo}</td>
                                            <td>Góndola {p.ubicacion.gondola}</td>
                                            <td>
                                                Estante {p.ubicacion.estante}
                                                {getEstanteLabel(p.ubicacion.pasillo, p.ubicacion.gondola, p.ubicacion.estante, p.ubicacion.cantidadEnEstante)}
                                            </td>
                                            <td>
                                                <button className="btn-editar" onClick={() => {
                                                    setEditando(p.idProducto);
                                                    setForm({
                                                        nroPasillo: p.ubicacion.pasillo,
                                                        nroGondola: p.ubicacion.gondola,
                                                        nroEstante: p.ubicacion.estante,
                                                        cantidadEnEstante: p.ubicacion.cantidadEnEstante || ''
                                                    });
                                                }}>
                                                    Editar
                                                </button>
                                            </td>
                                        </tr>
                                        {editando === p.idProducto && (
                                            <FormUbicacion key={`form-${p.idProducto}`} productoId={p.idProducto} />
                                        )}
                                    </>
                                ))}
                            </tbody>
                        </table>
                    )}
                </>
            )}
        </div>
    );
}