import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { getOrden, listoParaRetirar, verificarItem, cerrarOrden } from '../../services/ordenCompraService';
import axios from 'axios';
import './Repositor.css';

const API = import.meta.env.VITE_API_URL;

export default function ChecklistOrden() {
    const [orden, setOrden]                     = useState(null);
    const [ocupacion, setOcupacion]             = useState({});
    const [cantidades, setCantidades]           = useState({});
    const [verificados, setVerificados]         = useState({});
    const [cargando, setCargando]               = useState(true);
    const [error, setError]                     = useState('');
    const [tiempoTranscurrido, setTiempoTranscurrido] = useState(0);
    const { usuario, cerrarSesion } = useAuth();
    const navigate  = useNavigate();
    const { id }    = useParams();

    useEffect(() => {
        if (!id || !usuario?.idUsuario) return;
        cargarTodo();
    }, [id, usuario?.idUsuario]);

    useEffect(() => {
        const intervalo = setInterval(() => setTiempoTranscurrido(prev => prev + 1), 1000);
        return () => clearInterval(intervalo);
    }, []);

    const cargarTodo = async () => {
        setCargando(true);
        setError('');
        try {
            const [ubicRes] = await Promise.all([
                axios.get(`${API}/Productos/ubicaciones`)
            ]);

            const ocupacionMap = {};
            if (ubicRes.data?.ocupacion) {
                ubicRes.data.ocupacion.forEach(item => {
                    const clave = `${item.pasillo}-${item.gondola}-${item.estante}`;
                    ocupacionMap[clave] = item.cantidad ?? item.ocupados ?? 0;
                });
            }
            setOcupacion(ocupacionMap);

            const data = await getOrden(id);
            if (data.estado === 'SOLICITADO') {
                try {
                    await listoParaRetirar(id, usuario.idUsuario);
                } catch (e) {
                    console.warn('listoParaRetirar no aplicada:', e.message || e);
                }
                const actualizada = await getOrden(id);
                setOrden(actualizada);
                inicializarEstados(actualizada);
            } else {
                setOrden(data);
                inicializarEstados(data);
            }
        } catch (err) {
            setError(err.message || 'Error al cargar la orden.');
        } finally {
            setCargando(false);
        }
    };

    const inicializarEstados = (data) => {
        const cantidadesIniciales  = {};
        const verificadosIniciales = {};
        (data.productos || []).forEach(p => {
            cantidadesIniciales[p.productoId]  = p.cantidadSolicitada;
            verificadosIniciales[p.productoId] = p.estadoItem !== 'pendiente';
        });
        setCantidades(cantidadesIniciales);
        setVerificados(verificadosIniciales);
    };

    const ordenFinalizada = orden?.estado ? /(cerrad|finaliz|entreg)/i.test(orden.estado) : false;

    // ── Verifica o desverifica un ítem al hacer toggle en el checkbox ──
    const handleToggleVerificado = async (productoId) => {
        if (ordenFinalizada || !usuario?.idUsuario) return;

        const yaVerificado = verificados[productoId];

        if (yaVerificado) {
            // DESTILDAR: resetear a pendiente en backend y localmente
            try {
                await axios.put(
                    `${API}/OrdenesCompra/${id}/items/${productoId}/reset`,
                    null,
                    { params: { repositorId: usuario.idUsuario } }
                );
            } catch (err) {
                // Si el endpoint no existe aún, solo actualizamos local
                console.warn('Endpoint reset no disponible — cambio solo local:', err.message);
            }
            // Resetear cantidad al valor solicitado original
            const cantidadOriginal = orden?.productos?.find(p => p.productoId === productoId)?.cantidadSolicitada ?? 0;
            setCantidades(prev => ({ ...prev, [productoId]: cantidadOriginal }));
            setVerificados(prev => ({ ...prev, [productoId]: false }));
            // Refrescar la orden para mantener sincronía
            try {
                const actualizada = await getOrden(id);
                setOrden(actualizada);
            } catch { /* silencioso */ }

        } else {
            // TILDAR: verificar en backend
            try {
                await verificarItem(id, productoId, usuario.idUsuario, cantidades[productoId]);
                setVerificados(prev => ({ ...prev, [productoId]: true }));
                const actualizada = await getOrden(id);
                setOrden(actualizada);
            } catch (err) {
                setError(err.message || 'Error al verificar el ítem.');
            }
        }
    };

    const handleConfirmar = async () => {
        if (!orden || ordenFinalizada || !usuario?.idUsuario) return;
        try {
            await cerrarOrden(id, usuario.idUsuario);
            navigate('/repositor/ordenes');
        } catch (err) {
            setError(err.message || 'Error al cerrar la orden.');
        }
    };

    const handleLogout = () => { cerrarSesion(); navigate('/login'); };

    const todosVerificados  = (orden?.productos || []).every(p => p.estadoItem !== 'pendiente');
    const totalItems        = orden?.productos?.length || 0;
    const itemsVerificados  = (orden?.productos || []).filter(p => p.estadoItem !== 'pendiente').length;
    const porcentaje        = totalItems > 0 ? Math.round((itemsVerificados / totalItems) * 100) : 0;

    const formatearTiempo = (segundos) => {
        const h  = Math.floor(segundos / 3600).toString().padStart(2, '0');
        const m  = Math.floor((segundos % 3600) / 60).toString().padStart(2, '0');
        const s  = (segundos % 60).toString().padStart(2, '0');
        return `${h}:${m}:${s}`;
    };

    const getOcupacionEstante = (ubicacion) => {
        if (!ubicacion) return null;
        const clave = `${ubicacion.pasillo}-${ubicacion.gondola}-${ubicacion.estante}`;
        return ocupacion[clave] ?? 0;
    };

    const getOcupacionBadge = (ubicacion) => {
        const cant = getOcupacionEstante(ubicacion);
        if (cant === null) return null;
        const MAX = 50;
        let color, texto, emoji;
        if (cant >= MAX)       { color = '#c0392b'; texto = `${cant}/${MAX} un. Lleno`;      emoji = '🔴'; }
        else if (cant >= 45)   { color = '#E6B800'; texto = `${cant}/${MAX} un. Casi lleno`; emoji = '🟡'; }
        else                   { color = '#2d8c2d'; texto = `${cant}/${MAX} un. Libre`;       emoji = '🟢'; }
        return (
            <span style={{
                display: 'inline-flex', alignItems: 'center', gap: '4px',
                fontSize: '11px', fontWeight: 'bold', color,
                background: `${color}18`, borderRadius: '6px',
                padding: '2px 7px', marginLeft: '6px', whiteSpace: 'nowrap'
            }}>
                {emoji} {texto}
            </span>
        );
    };

    const getUbicacionLabel = (ubicacion) => {
        if (!ubicacion) return <span style={{ color: '#aaa', fontSize: '12px' }}>Sin asignar</span>;
        return (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px' }}>
                <div className="picking-ubicacion-badge">
                    <span className="picking-ubicacion-parte">
                        <span className="picking-ubicacion-label">P</span>
                        <span className="picking-ubicacion-valor">{ubicacion.pasillo}</span>
                    </span>
                    <span className="picking-ubicacion-sep">·</span>
                    <span className="picking-ubicacion-parte">
                        <span className="picking-ubicacion-label">G</span>
                        <span className="picking-ubicacion-valor">{ubicacion.gondola}</span>
                    </span>
                    <span className="picking-ubicacion-sep">·</span>
                    <span className="picking-ubicacion-parte">
                        <span className="picking-ubicacion-label">E</span>
                        <span className="picking-ubicacion-valor">{ubicacion.estante}</span>
                    </span>
                </div>
                {getOcupacionBadge(ubicacion)}
            </div>
        );
    };

    if (cargando) return <p className="repositor-cargando">Cargando...</p>;

    return (
        <div className="repositor-wrapper">
            <div className="repositor-header">
                <div className="repositor-header-left">
                    <div className="repositor-avatar">👤</div>
                    <span className="repositor-bienvenido">
                        Bienvenido, {usuario?.nombre} {usuario?.apellido}
                    </span>
                </div>
                <button className="repositor-btn-volver" onClick={() => navigate('/repositor/ordenes')}>
                    VOLVER
                </button>
                <button className="repositor-btn-logout" onClick={handleLogout}>⏻</button>
            </div>

            {error && <p className="repositor-error">{error}</p>}

            <div className="checklist-container">

                {/* Header con cronómetro */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px', marginBottom: '16px' }}>
                    <div>
                        <div className="checklist-titulo" style={{ marginBottom: '4px' }}>
                            ORDEN N°{id?.toString().padStart(8, '0')}
                        </div>
                        <div className="checklist-detalle" style={{ margin: 0 }}>
                            <span>PROVEEDOR: {orden?.proveedor?.toUpperCase() || 'N/A'}</span>
                            <span>ESTADO: {orden?.estado || 'N/A'}</span>
                        </div>
                    </div>
                    <span className="picking-cronometro">⏱️ {formatearTiempo(tiempoTranscurrido)}</span>
                </div>

                {/* Leyenda de ocupación */}
                <div style={{ display: 'flex', gap: '12px', marginBottom: '12px', flexWrap: 'wrap' }}>
                    <span style={{ fontSize: '12px', color: '#555' }}>Ocupación del estante:</span>
                    <span style={{ fontSize: '12px', color: '#2d8c2d', fontWeight: 'bold' }}>🟢 Libre (0-44 un.)</span>
                    <span style={{ fontSize: '12px', color: '#E6B800', fontWeight: 'bold' }}>🟡 Casi lleno (45-49 un.)</span>
                    <span style={{ fontSize: '12px', color: '#c0392b', fontWeight: 'bold' }}>🔴 Lleno (50 un.)</span>
                </div>

                {/* Barra de progreso */}
                <div style={{ marginBottom: '20px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                        <span style={{ fontSize: '13px', color: '#666', fontWeight: 'bold' }}>Progreso de verificación</span>
                        <span style={{ fontSize: '13px', color: '#666', fontWeight: 'bold' }}>
                            {itemsVerificados} / {totalItems} ítems — {porcentaje}%
                        </span>
                    </div>
                    <div style={{ width: '100%', height: '10px', background: '#eee', borderRadius: '5px', overflow: 'hidden' }}>
                        <div style={{
                            height: '100%', width: `${porcentaje}%`,
                            background: porcentaje === 100 ? '#2d8c2d' : '#E6B800',
                            borderRadius: '5px', transition: 'width 0.4s ease'
                        }} />
                    </div>
                </div>

                <table className="checklist-tabla">
                    <thead>
                        <tr>
                            <th>PRODUCTO</th>
                            <th>CANT. SOLICITADA</th>
                            <th>CANT. RECIBIDA</th>
                            <th>UBICACIÓN Y OCUPACIÓN</th>
                            <th>CHECK</th>
                        </tr>
                    </thead>
                    <tbody>
                        {(orden?.productos || []).map(producto => (
                            <tr key={producto.productoId} className={verificados[producto.productoId] ? 'fila-verificada' : ''}>
                                <td style={{ textAlign: 'left', fontWeight: '500' }}>{producto.nombre}</td>
                                <td>
                                    <span style={{
                                        display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                                        background: '#2d2d2d', color: 'white', fontWeight: 'bold',
                                        fontSize: '14px', width: '32px', height: '32px', borderRadius: '50%'
                                    }}>
                                        {producto.cantidadSolicitada}
                                    </span>
                                </td>
                                <td>
                                    <input
                                        type="number"
                                        className="checklist-input"
                                        value={cantidades[producto.productoId] ?? 0}
                                        onChange={e => setCantidades(prev => ({
                                            ...prev,
                                            [producto.productoId]: parseInt(e.target.value, 10) || 0
                                        }))}
                                        // Habilitado mientras no esté verificado y la orden no esté finalizada
                                        disabled={verificados[producto.productoId] || ordenFinalizada || !usuario?.idUsuario}
                                        min="0"
                                    />
                                </td>
                                <td>{getUbicacionLabel(producto.ubicacion)}</td>
                                <td>
                                    <input
                                        type="checkbox"
                                        className="checklist-check"
                                        checked={verificados[producto.productoId] || false}
                                        onChange={() => handleToggleVerificado(producto.productoId)}
                                        // FIX: ya no se deshabilita cuando está verificado
                                        // Solo se deshabilita si la orden ya está finalizada
                                        disabled={ordenFinalizada || !usuario?.idUsuario}
                                        title={verificados[producto.productoId] ? 'Clic para desmarcar' : 'Clic para verificar'}
                                    />
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>

                <button
                    className={`checklist-btn-confirmar ${(!todosVerificados || ordenFinalizada) ? 'disabled' : ''}`}
                    onClick={handleConfirmar}
                    disabled={!todosVerificados || ordenFinalizada || !usuario?.idUsuario}
                >
                    {ordenFinalizada
                        ? 'ORDEN FINALIZADA'
                        : todosVerificados
                            ? '✅ CONFIRMAR RECEPCIÓN'
                            : `⏳ FALTAN ${totalItems - itemsVerificados} ÍTEMS`}
                </button>
            </div>
        </div>
    );
}