import '../../../styles/Shared.css';
import { useState, useEffect } from "react";
import { useAuth } from "../../../context/AuthContext";
import {
    getProductosAdmin,
    getCategorias,
    getProveedores,
    crearProducto,
    modificarProducto,
    bajaProducto,
    asignarUbicacion,
    reactivarProducto,
    getProducto,
} from "../../../services/productoService";

const PASILLOS = [1, 2, 3, 4];
const GONDOLAS = [1, 2, 3, 4, 5, 6, 7, 8];
const ESTANTES = [1, 2, 3, 4, 5, 6, 7, 8];

const formVacio = {
    nombre: "", marca: "", categoriaId: "", codigoEan: "",
    peso: "", unidadMedida: "", precio: "", proveedorId: "", stockActual: 0,
};
const ubicVacio = { nroPasillo: "", nroGondola: "", nroEstante: "" };

export default function ProductosTab() {
    const [productos, setProductos]                         = useState([]);
    const [categorias, setCategorias]                       = useState([]);
    const [proveedores, setProveedores]                     = useState([]);
    const [cargando, setCargando]                           = useState(true);
    const [error, setError]                                 = useState("");
    const [exito, setExito]                                 = useState("");
    const [mostrarForm, setMostrarForm]                     = useState(false);
    const [mostrarUbicForm, setMostrarUbicForm]             = useState(false);
    const [mostrarModalBaja, setMostrarModalBaja]           = useState(false);
    const [mostrarModalReactivacion, setMostrarModalReactivacion] = useState(false);
    const [productoABajar, setProductoABajar]               = useState(null);
    const [productoAReactivar, setProductoAReactivar]       = useState(null);
    const [editando, setEditando]                           = useState(null);
    const [productoUbic, setProductoUbic]                   = useState(null);
    const [nombreProductoUbic, setNombreProductoUbic]       = useState("");
    const [pantalla, setPantalla]                           = useState("visibles");
    const [form, setForm]                                   = useState(formVacio);
    const [ubicForm, setUbicForm]                           = useState(ubicVacio);
    const { usuario } = useAuth();

    useEffect(() => { cargar(); }, []);

    const mostrarMensaje = (tipo, texto) => {
        if (tipo === "exito") setExito(texto);
        else setError(texto);
        setTimeout(() => { setExito(""); setError(""); }, 3000);
    };

    const cargar = async () => {
        try {
            const [prods, cats, provs] = await Promise.all([
                getProductosAdmin(), getCategorias(), getProveedores(),
            ]);
            setProductos(Array.isArray(prods) ? prods : []);
            setCategorias(Array.isArray(cats) ? cats : []);
            setProveedores(Array.isArray(provs) ? provs : []);
        } catch (err) {
            console.error("Error al cargar datos:", err);
            mostrarMensaje("error", "Error al cargar datos.");
        } finally {
            setCargando(false);
        }
    };

    const productosVisibles  = productos.filter(p => p.estado === "activo");
    const productosOcultos   = productos.filter(p => p.estado === "inactivo");
    const productosMostrados = pantalla === "ocultos" ? productosOcultos : productosVisibles;

    const cerrarForm = () => {
        setMostrarForm(false);
        setEditando(null);
        setForm(formVacio);
    };

    const cerrarUbicForm = () => {
        setMostrarUbicForm(false);
        setProductoUbic(null);
        setNombreProductoUbic("");
        setUbicForm(ubicVacio);
    };

    const handleGuardar = async () => {
        try {
            const datos = {
                ...form,
                categoriaId: parseInt(form.categoriaId),
                proveedorId: parseInt(form.proveedorId),
                precio:      parseFloat(form.precio),
                peso:        parseFloat(form.peso) || null,
                stockActual: editando ? parseInt(form.stockActual) : 0,
            };
            if (editando) {
                await modificarProducto(editando, datos);
                mostrarMensaje("exito", "Producto modificado correctamente.");
            } else {
                await crearProducto(datos);
                mostrarMensaje("exito", "Producto creado correctamente.");
            }
            cerrarForm();
            cargar();
        } catch (err) {
            mostrarMensaje("error", err.response?.data || "Error al guardar.");
        }
    };

    const handleGuardarUbicacion = async () => {
        if (!ubicForm.nroPasillo || !ubicForm.nroGondola || !ubicForm.nroEstante) {
            mostrarMensaje("error", "Completá todos los campos de ubicación.");
            return;
        }
        try {
            await asignarUbicacion(productoUbic, {
                productoId:      productoUbic,
                nroPasillo:      parseInt(ubicForm.nroPasillo),
                nroGondola:      parseInt(ubicForm.nroGondola),
                nroEstante:      parseInt(ubicForm.nroEstante),
                administradorId: usuario.idUsuario,
            });
            mostrarMensaje("exito", "Ubicación asignada correctamente.");
            const actualizado = await getProducto(productoUbic);
            setProductos(prev =>
                prev.map(p => p.idProducto === actualizado.idProducto
                    ? { ...p, ubicaciones: actualizado.ubicaciones || [] }
                    : p)
            );
            cerrarUbicForm();
        } catch (err) {
            mostrarMensaje("error", err.response?.data || "Error al asignar ubicación.");
        }
    };

    const handleConfirmarBaja = async () => {
        try {
            await bajaProducto(productoABajar);
            mostrarMensaje("exito", "Producto ocultado correctamente.");
            setMostrarModalBaja(false);
            setProductoABajar(null);
            cargar();
        } catch (err) {
            mostrarMensaje("error", err.response?.data?.mensaje || "Error al ocultar.");
            setMostrarModalBaja(false);
        }
    };

    const handleConfirmarReactivacion = async () => {
        try {
            await reactivarProducto(productoAReactivar);
            mostrarMensaje("exito", "Producto reactivado correctamente.");
            setMostrarModalReactivacion(false);
            setProductoAReactivar(null);
            cargar();
        } catch (err) {
            mostrarMensaje("error", err.response?.data?.mensaje || "Error al reactivar.");
            setMostrarModalReactivacion(false);
        }
    };

    const getStockClass = (stock) => {
        if (stock === 0)   return "stock-agotado";
        if (stock <= 10)   return "stock-bajo";
        if (stock <= 30)   return "stock-medio";
        return "stock-ok";
    };

    // Estilo reutilizable para el botón ✕ de cierre en form-card
    const estiloBotonCerrar = {
        position: 'absolute', top: '14px', right: '14px',
        background: 'none', border: 'none',
        fontSize: '20px', color: '#888', cursor: 'pointer',
        lineHeight: 1, padding: '2px 6px', borderRadius: '4px',
    };

    return (
        <div className="tab-contenido">
            <div className="tab-header">
                <h2 className="tab-titulo">
                    {pantalla === "ocultos" ? "📦 Productos ocultos" : "📦 Productos"}
                </h2>
                <div style={{ display: "flex", gap: "10px", alignItems: "center", flexWrap: "wrap" }}>
                    <button
                        className={`btn-filtro ${pantalla === "visibles" ? "activo" : ""}`}
                        onClick={() => setPantalla("visibles")}
                        style={{ minWidth: "160px" }}
                    >
                        Productos visibles
                    </button>
                    <button
                        className={`btn-filtro ${pantalla === "ocultos" ? "activo" : ""}`}
                        onClick={() => setPantalla("ocultos")}
                        style={{ minWidth: "160px" }}
                    >
                        Productos ocultos ({productosOcultos.length})
                    </button>
                    {pantalla === "visibles" && (
                        <button
                            className="btn-crear"
                            onClick={() => { setForm(formVacio); setEditando(null); setMostrarForm(true); }}
                        >
                            + Nuevo producto
                        </button>
                    )}
                </div>
            </div>

            {error && <p className="tab-error">{error}</p>}
            {exito && <p className="tab-exito">{exito}</p>}

            {/* ── Formulario crear / editar ── */}
            {mostrarForm && (
                <div className="form-card" style={{ position: 'relative' }}>
                    {/* Botón ✕ de cierre */}
                    <button
                        style={estiloBotonCerrar}
                        onClick={cerrarForm}
                        title="Cerrar"
                        aria-label="Cerrar formulario"
                    >
                        ✕
                    </button>

                    <h3 style={{ marginRight: '32px' }}>
                        {editando ? "Modificar producto" : "Nuevo producto"}
                    </h3>

                    <div className="form-grid">
                        <input placeholder="Nombre"          value={form.nombre}        onChange={e => setForm({ ...form, nombre: e.target.value })} />
                        <input placeholder="Marca"           value={form.marca}         onChange={e => setForm({ ...form, marca: e.target.value })} />
                        <input placeholder="Código EAN"      value={form.codigoEan}     onChange={e => setForm({ ...form, codigoEan: e.target.value })} />
                        <input placeholder="Precio" type="number" value={form.precio}   onChange={e => setForm({ ...form, precio: e.target.value })} />
                        <input placeholder="Peso" type="number"   value={form.peso}     onChange={e => setForm({ ...form, peso: e.target.value })} />
                        <input placeholder="Unidad de medida" value={form.unidadMedida} onChange={e => setForm({ ...form, unidadMedida: e.target.value })} />

                        {editando && (
                            <div style={{ display: "flex", flexDirection: "column", gap: "8px", gridColumn: "span 2", padding: "12px", backgroundColor: "#f5f5f5", borderRadius: "6px", border: "2px solid #e0e0e0" }}>
                                <label style={{ fontWeight: "bold", fontSize: "14px", color: "#333" }}>📊 Editar Stock</label>
                                <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
                                    <button type="button"
                                        onClick={() => setForm({ ...form, stockActual: Math.max(0, form.stockActual - 1) })}
                                        style={{ padding: "8px 12px", fontSize: "18px", backgroundColor: "#ff6b6b", color: "white", border: "none", borderRadius: "4px", cursor: "pointer", fontWeight: "bold" }}>
                                        −
                                    </button>
                                    <input
                                        type="number"
                                        value={form.stockActual}
                                        onChange={e => { const v = parseInt(e.target.value); if (!isNaN(v) && v >= 0) setForm({ ...form, stockActual: v }); }}
                                        style={{ flex: 1, padding: "10px", textAlign: "center", fontSize: "18px", fontWeight: "bold", border: "2px solid #ddd", borderRadius: "4px" }}
                                    />
                                    <button type="button"
                                        onClick={() => setForm({ ...form, stockActual: form.stockActual + 1 })}
                                        style={{ padding: "8px 12px", fontSize: "18px", backgroundColor: "#51cf66", color: "white", border: "none", borderRadius: "4px", cursor: "pointer", fontWeight: "bold" }}>
                                        +
                                    </button>
                                </div>
                                <span style={{ fontSize: "12px", color: "#666", textAlign: "center", fontStyle: "italic" }}>
                                    Stock actual: {form.stockActual} unidades
                                </span>
                            </div>
                        )}

                        <select value={form.categoriaId} onChange={e => setForm({ ...form, categoriaId: e.target.value })}>
                            <option value="">Seleccionar categoría</option>
                            {categorias.map(c => <option key={c.idCategoria} value={c.idCategoria}>{c.nombre}</option>)}
                        </select>
                        <select value={form.proveedorId} onChange={e => setForm({ ...form, proveedorId: e.target.value })}>
                            <option value="">Seleccionar proveedor</option>
                            {proveedores.map(p => <option key={p.idProveedor} value={p.idProveedor}>{p.nombre}</option>)}
                        </select>
                    </div>

                    <div className="form-acciones">
                        <button className="btn-guardar" onClick={handleGuardar}>Guardar</button>
                        <button className="btn-cancelar" onClick={cerrarForm}>Cancelar</button>
                    </div>
                </div>
            )}

            {/* ── Formulario ubicación ── */}
            {mostrarUbicForm && (
                <div className="form-card" style={{ position: 'relative' }}>
                    {/* Botón ✕ de cierre */}
                    <button
                        style={estiloBotonCerrar}
                        onClick={cerrarUbicForm}
                        title="Cerrar"
                        aria-label="Cerrar formulario de ubicación"
                    >
                        ✕
                    </button>

                    <h3 style={{ marginRight: '32px' }}>
                        Asignar ubicación — {nombreProductoUbic}
                    </h3>

                    <div className="form-grid">
                        <select value={ubicForm.nroPasillo} onChange={e => setUbicForm({ ...ubicForm, nroPasillo: e.target.value })}>
                            <option value="">Seleccionar pasillo</option>
                            {PASILLOS.map(n => <option key={n} value={n}>Pasillo {n}</option>)}
                        </select>
                        <select value={ubicForm.nroGondola} onChange={e => setUbicForm({ ...ubicForm, nroGondola: e.target.value })}>
                            <option value="">Seleccionar góndola</option>
                            {GONDOLAS.map(n => <option key={n} value={n}>Góndola {n}</option>)}
                        </select>
                        <select value={ubicForm.nroEstante} onChange={e => setUbicForm({ ...ubicForm, nroEstante: e.target.value })}>
                            <option value="">Seleccionar estante</option>
                            {ESTANTES.map(n => <option key={n} value={n}>Estante {n}</option>)}
                        </select>
                    </div>

                    <div className="form-acciones">
                        <button className="btn-guardar" onClick={handleGuardarUbicacion}>Guardar</button>
                        <button className="btn-cancelar" onClick={cerrarUbicForm}>Cancelar</button>
                    </div>
                </div>
            )}

            {cargando ? <p>Cargando...</p> : (
                <table className="admin-tabla">
                    <thead>
                        <tr>
                            <th>Nombre</th><th>Marca</th><th>Categoría</th>
                            <th>Precio</th><th>Stock</th><th>Ubicación</th>
                            <th>Estado</th><th>Acciones</th>
                        </tr>
                    </thead>
                    <tbody>
                        {productosMostrados.map(p => (
                            <tr key={p.idProducto} className={p.estado === "inactivo" ? "fila-inactiva" : ""}>
                                <td>{p.nombre}</td>
                                <td>{p.marca}</td>
                                <td>{p.categoriaNombre}</td>
                                <td>${p.precio.toLocaleString("es-AR")}</td>
                                <td><span className={getStockClass(p.stockActual)}>{p.stockActual}</span></td>
                                <td>
                                    {p.ubicaciones?.length > 0
                                        ? `P${p.ubicaciones[0].nroPasillo} G${p.ubicaciones[0].nroGondola} E${p.ubicaciones[0].nroEstante}`
                                        : <span style={{ color: "#aaa", fontSize: "12px" }}>Sin asignar</span>
                                    }
                                </td>
                                <td>
                                    <span className={`badge-estado ${p.estado}`}>
                                        {p.estado === "activo" ? "Visible" : "Oculto"}
                                    </span>
                                </td>
                                <td>
                                    <button className="btn-editar" onClick={() => {
                                        setForm({
                                            nombre: p.nombre, marca: p.marca,
                                            categoriaId: p.categoriaId, codigoEan: p.codigoEan,
                                            peso: p.peso || "", unidadMedida: p.unidadMedida || "",
                                            precio: p.precio, proveedorId: p.proveedorId,
                                            stockActual: p.stockActual,
                                        });
                                        setEditando(p.idProducto);
                                        setMostrarForm(true);
                                    }}>
                                        Editar
                                    </button>
                                    <button className="btn-ubicacion" onClick={() => {
                                        setProductoUbic(p.idProducto);
                                        setNombreProductoUbic(p.nombre);
                                        setUbicForm({
                                            nroPasillo: p.ubicaciones?.[0]?.nroPasillo || "",
                                            nroGondola: p.ubicaciones?.[0]?.nroGondola || "",
                                            nroEstante: p.ubicaciones?.[0]?.nroEstante || "",
                                        });
                                        setMostrarUbicForm(true);
                                    }}>
                                        Ubicación
                                    </button>
                                    {p.estado === "activo" && (
                                        <button className="btn-baja" onClick={() => { setProductoABajar(p.idProducto); setMostrarModalBaja(true); }}>
                                            Ocultar
                                        </button>
                                    )}
                                    {p.estado === "inactivo" && (
                                        <button className="btn-activar" onClick={() => { setProductoAReactivar(p.idProducto); setMostrarModalReactivacion(true); }}>
                                            Activar
                                        </button>
                                    )}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            )}

            {/* Modal baja */}
            {mostrarModalBaja && (
                <div className="modal-overlay" onClick={() => setMostrarModalBaja(false)}>
                    <div className="modal-card" onClick={e => e.stopPropagation()}>
                        <div className="modal-detalle-header">
                            <h3 className="modal-titulo">¿Ocultar producto?</h3>
                            <button className="modal-cerrar" onClick={() => setMostrarModalBaja(false)}>✕</button>
                        </div>
                        <p className="modal-texto">
                            El producto dejará de aparecer en el catálogo y no podrá ser pedido por los clientes.
                            Podés volver a activarlo desde el botón "Activar" en cualquier momento.
                        </p>
                        <div className="modal-acciones">
                            <button className="modal-btn-confirmar" onClick={handleConfirmarBaja}>Sí, ocultar</button>
                            <button className="modal-btn-cancelar" onClick={() => setMostrarModalBaja(false)}>Cancelar</button>
                        </div>
                    </div>
                </div>
            )}

            {/* Modal reactivación */}
            {mostrarModalReactivacion && (
                <div className="modal-overlay" onClick={() => setMostrarModalReactivacion(false)}>
                    <div className="modal-card" onClick={e => e.stopPropagation()}>
                        <div className="modal-detalle-header">
                            <h3 className="modal-titulo">¿Activar producto?</h3>
                            <button className="modal-cerrar" onClick={() => setMostrarModalReactivacion(false)}>✕</button>
                        </div>
                        <p className="modal-texto">
                            El producto volverá a aparecer en el catálogo y podrá ser pedido por los clientes.
                        </p>
                        <div className="modal-acciones">
                            <button className="modal-btn-confirmar" onClick={handleConfirmarReactivacion}>Sí, activar</button>
                            <button className="modal-btn-cancelar" onClick={() => setMostrarModalReactivacion(false)}>Cancelar</button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}