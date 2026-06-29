import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { confirmarEntrega } from '../../services/hojaRutaService';
import './Repartidor.css';

export default function ConfirmarEntrega() {
    const [codigo, setCodigo]       = useState('');
    const [error, setError]         = useState('');
    const [cargando, setCargando]   = useState(false);
    const [confirmado, setConfirmado] = useState(false);
    const { usuario } = useAuth();
    const navigate = useNavigate();
    const { id, pedidoId } = useParams();

    const handleConfirmar = async (e) => {
        e.preventDefault();
        setError('');
        setCargando(true);
        try {
            await confirmarEntrega(pedidoId, codigo);
            setConfirmado(true);
            setTimeout(() => navigate(`/repartidor/rutas/${id}`), 1800);
        } catch (err) {
            setError('Código incorrecto. Intentá de nuevo.');
        } finally {
            setCargando(false);
        }
    };

    return (
        <div className="repartidor-wrapper">
            <div className="repartidor-header">
                <div className="repartidor-header-left">
                    <div className="repartidor-avatar">👤</div>
                    <span className="repartidor-bienvenido">
                        Bienvenido, {usuario?.nombre} {usuario?.apellido}
                    </span>
                </div>
                <button
                    className="repartidor-btn-volver"
                    onClick={() => navigate(`/repartidor/rutas/${id}`)}
                >
                    VOLVER
                </button>
            </div>

            <div className="repartidor-contenido" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '24px 16px' }}>
                <div style={{
                    width: '100%',
                    maxWidth: '480px',
                    background: 'white',
                    borderRadius: '14px',
                    boxShadow: '0 4px 16px rgba(0,0,0,0.10)',
                    overflow: 'hidden',
                }}>

                    {/* Cabecera del card */}
                    <div style={{ background: '#2d2d2d', padding: '20px 24px' }}>
                        <p style={{ margin: 0, color: '#aaa', fontSize: '12px', textTransform: 'uppercase', letterSpacing: '1px' }}>
                            Confirmación de entrega
                        </p>
                        <h2 style={{ margin: '6px 0 0', color: 'white', fontSize: '20px', fontWeight: 'bold' }}>
                            Pedido N° {pedidoId?.toString().padStart(8, '0')}
                        </h2>
                    </div>

                    {/* Cuerpo */}
                    <div style={{ padding: '24px' }}>

                        {confirmado ? (
                            /* ── Estado: entrega confirmada ── */
                            <div style={{ textAlign: 'center', padding: '16px 0' }}>
                                <div style={{ fontSize: '52px', marginBottom: '12px' }}>✅</div>
                                <p style={{ fontSize: '18px', fontWeight: 'bold', color: '#2d8c2d', margin: 0 }}>
                                    ¡Entrega confirmada!
                                </p>
                                <p style={{ fontSize: '14px', color: '#888', marginTop: '8px' }}>
                                    Volviendo a la hoja de ruta...
                                </p>
                            </div>
                        ) : (
                            /* ── Formulario ── */
                            <>
                                <p style={{ fontSize: '14px', color: '#555', marginTop: 0, marginBottom: '24px', lineHeight: '1.5' }}>
                                    Pedile al cliente que te muestre el código de confirmación de su pedido e ingresalo a continuación.
                                </p>

                                <form onSubmit={handleConfirmar} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>

                                    {/* Input del código */}
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                                        <label style={{ fontSize: '12px', fontWeight: '700', color: '#333', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                                            Código de confirmación
                                        </label>
                                        <input
                                            type="text"
                                            className="confirmar-input"
                                            placeholder="Ej: A3F7B2C9"
                                            value={codigo}
                                            onChange={e => setCodigo(e.target.value.toUpperCase())}
                                            maxLength={8}
                                            required
                                            style={{
                                                width: '100%',
                                                boxSizing: 'border-box',
                                                textAlign: 'center',
                                                letterSpacing: '6px',
                                                fontSize: '22px',
                                                fontFamily: 'monospace',
                                                fontWeight: 'bold',
                                                padding: '14px 16px',
                                                border: error ? '2px solid #c0392b' : '2px solid #ddd',
                                                borderRadius: '10px',
                                                outline: 'none',
                                                transition: 'border-color 0.2s',
                                            }}
                                        />
                                        {/* Indicador de caracteres */}
                                        <p style={{ margin: 0, fontSize: '12px', color: '#aaa', textAlign: 'right' }}>
                                            {codigo.length} / 8
                                        </p>
                                    </div>

                                    {/* Error */}
                                    {error && (
                                        <div style={{ background: '#fff0f0', border: '1px solid #f5c6cb', borderRadius: '8px', padding: '10px 14px', color: '#c0392b', fontSize: '14px' }}>
                                            ⚠️ {error}
                                        </div>
                                    )}

                                    {/* Botón confirmar */}
                                    <button
                                        type="submit"
                                        className="confirmar-btn"
                                        disabled={cargando || codigo.length < 8}
                                        style={{ width: '100%', boxSizing: 'border-box', marginTop: '4px' }}
                                    >
                                        {cargando ? 'Confirmando...' : '✅ CONFIRMAR ENTREGA'}
                                    </button>

                                    {/* Botón volver secundario */}
                                    <button
                                        type="button"
                                        onClick={() => navigate(`/repartidor/rutas/${id}`)}
                                        style={{
                                            width: '100%',
                                            boxSizing: 'border-box',
                                            background: 'none',
                                            border: '1px solid #ddd',
                                            borderRadius: '8px',
                                            padding: '12px',
                                            fontSize: '14px',
                                            color: '#666',
                                            cursor: 'pointer',
                                        }}
                                    >
                                        Cancelar y volver
                                    </button>
                                </form>
                            </>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}