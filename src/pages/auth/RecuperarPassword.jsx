import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import './RecuperarPassword.css';

const API = import.meta.env.VITE_API_URL;

export default function RecuperarPassword() {
    const [username, setUsername] = useState('');
    const [enviado, setEnviado] = useState(false);
    const [error, setError] = useState('');
    const [cargando, setCargando] = useState(false);
    const navigate = useNavigate();

    const handleRecuperar = async (e) => {
        e.preventDefault();
        setError('');
        setCargando(true);
        try {
            await axios.post(`${API}/Recuperacion/solicitar`, { username });
            setEnviado(true);
        } catch (err) {
            setError(err.response?.data || 'Error al enviar la solicitud.');
        } finally {
            setCargando(false);
        }
    };

    return (
        <div className="recuperar-wrapper">
            <div className="recuperar-card">
                <div className="recuperar-logo">
                    <span className="recuperar-brand">🦉 CeTroMarket</span>
                </div>
                <h2 className="recuperar-title">Recuperar contraseña</h2>

                {!enviado ? (
                    <form onSubmit={handleRecuperar}>
                        <div className="recuperar-field">
                            <label>Usuario</label>
                            <div className="recuperar-input-wrapper">
                                <span>✉</span>
                                <input
                                    type="text"
                                    placeholder="Ingresá tu usuario"
                                    value={username}
                                    onChange={(e) => setUsername(e.target.value)}
                                    required
                                />
                            </div>
                        </div>
                        {error && <p style={{ color: '#c0392b', fontSize: '13px', marginTop: '8px' }}>{error}</p>}
                        <button type="submit" className="recuperar-btn" disabled={cargando}>
                            {cargando ? 'Enviando...' : 'Solicitar recuperación'}
                        </button>
                        <button type="button" className="recuperar-btn-secundario" onClick={() => navigate('/login')}>
                            Volver al login
                        </button>
                    </form>
                ) : (
                    <div className="recuperar-mensaje">
                        <div style={{ fontSize: '48px', marginBottom: '16px' }}>✅</div>
                        <p style={{ fontWeight: 'bold', color: '#2d2d2d', marginBottom: '8px' }}>
                            Solicitud enviada correctamente
                        </p>
                        <p style={{ fontSize: '13px', color: '#666', lineHeight: '1.5', marginBottom: '24px' }}>
                            El administrador del sistema procesará tu pedido a la brevedad y te comunicará tu nueva contraseña.
                        </p>
                        <button className="recuperar-btn" onClick={() => navigate('/login')}>
                            Volver al login
                        </button>
                    </div>
                )}
            </div>
        </div>
    );
}