import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import axios from 'axios';
import './RecuperarPassword.css';

const API = import.meta.env.VITE_API_URL;

export default function CambiarPassword() {
    const [passwordActual, setPasswordActual] = useState('');
    const [passwordNueva, setPasswordNueva] = useState('');
    const [passwordConfirmar, setPasswordConfirmar] = useState('');
    const [error, setError] = useState('');
    const [cargando, setCargando] = useState(false);
    const { usuario, actualizarSesion } = useAuth();
    const navigate = useNavigate();

    const handleCambiar = async (e) => {
        e.preventDefault();
        setError('');

        if (passwordNueva !== passwordConfirmar) {
            setError('Las contraseñas nuevas no coinciden.');
            return;
        }

        if (passwordNueva.length < 8) {
            setError('La nueva contraseña debe tener al menos 8 caracteres.');
            return;
        }

        if (passwordNueva === passwordActual) {
            setError('La nueva contraseña no puede ser igual a la actual.');
            return;
        }

        setCargando(true);
        try {
            await axios.put(`${API}/Usuarios/${usuario.idUsuario}/cambiar-password`, {
                passwordActual,
                passwordNueva
            });

            // Actualizar sesión para quitar el flag
            actualizarSesion({ ...usuario, debeCambiarPassword: false });

            // Redirigir según rol
            switch (usuario.rol) {
                case 'Administrador': navigate('/admin/productos'); break;
                case 'Armador': navigate('/armador/pedidos'); break;
                case 'Repartidor': navigate('/repartidor/rutas'); break;
                case 'Repositor': navigate('/repositor/ordenes'); break;
                case 'Cliente': navigate('/cliente/catalogo'); break;
                default: navigate('/login');
            }
        } catch (err) {
            setError(err.response?.data || 'Error al cambiar la contraseña.');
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
                <h2 className="recuperar-title">Cambiar contraseña</h2>
                <p style={{ fontSize: '13px', color: '#666', textAlign: 'center', marginBottom: '20px' }}>
                    Estás usando una contraseña temporal. Por seguridad, debés cambiarla antes de continuar.
                </p>

                <form onSubmit={handleCambiar}>
                    <div className="recuperar-field">
                        <label>Contraseña temporal</label>
                        <div className="recuperar-input-wrapper">
                            <span>🔒</span>
                            <input
                                type="password"
                                placeholder="••••••••"
                                value={passwordActual}
                                onChange={(e) => setPasswordActual(e.target.value)}
                                required
                            />
                        </div>
                    </div>
                    <div className="recuperar-field">
                        <label>Nueva contraseña</label>
                        <div className="recuperar-input-wrapper">
                            <span>🔒</span>
                            <input
                                type="password"
                                placeholder="••••••••"
                                value={passwordNueva}
                                onChange={(e) => setPasswordNueva(e.target.value)}
                                required
                            />
                        </div>
                    </div>
                    <div className="recuperar-field">
                        <label>Confirmar nueva contraseña</label>
                        <div className="recuperar-input-wrapper">
                            <span>🔒</span>
                            <input
                                type="password"
                                placeholder="••••••••"
                                value={passwordConfirmar}
                                onChange={(e) => setPasswordConfirmar(e.target.value)}
                                required
                            />
                        </div>
                    </div>

                    {error && <p style={{ color: '#c0392b', fontSize: '13px', marginTop: '8px' }}>{error}</p>}

                    <button type="submit" className="recuperar-btn" disabled={cargando}>
                        {cargando ? 'Cambiando...' : 'Cambiar contraseña'}
                    </button>
                </form>
            </div>
        </div>
    );
}