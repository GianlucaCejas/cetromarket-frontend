import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { login } from '../services/usuarioService';
import './LoginPage.css';

export default function LoginPage() {
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [mostrarPassword, setMostrarPassword] = useState(false);
    const [error, setError] = useState('');
    const [cargando, setCargando] = useState(false);

    const { iniciarSesion } = useAuth();
    const navigate = useNavigate();

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setCargando(true);

        try {
            const datos = await login(username, password);
            iniciarSesion(datos);
            // Si debe cambiar la contraseña, redirigir a esa pantalla
            if (datos.debeCambiarPassword) {
                navigate("/cambiar-password");
                return;
            }
            switch (datos.rol) {
                case 'Administrador':
                    navigate('/admin/productos');
                    break;
                case 'Armador':
                    navigate('/armador/pedidos');
                    break;
                case 'Repartidor':
                    navigate('/repartidor/rutas');
                    break;
                case 'Repositor':
                    navigate('/repositor/panel');
                    break;
                
                case 'Cliente':
                    navigate('/cliente/catalogo');
                    break;

                default:
                    navigate('/');
            }
        } catch (err) {
            setError('Usuario o contraseña incorrectos.');
        } finally {
            setCargando(false);
        }
    };

    return (
        <div className="login-wrapper">
            <div className="login-card">
               <div className="login-logo">
                    <span className="login-brand">🦉 CeTroMarket</span>
                </div>
                <h2 className="login-title">Sistema de Gestión</h2>

                <form onSubmit={handleSubmit}>
                    <div className="login-field">
                        <label>Usuario</label>
                        <div className="login-input-wrapper">
                            <span className="login-icon">✉</span>
                            <input
                                type="text"
                                placeholder="usuario"
                                value={username}
                                onChange={(e) => setUsername(e.target.value)}
                                required
                            />
                        </div>
                    </div>

                    <div className="login-field">
                        <label>Contraseña</label>
                        <div className="login-input-wrapper">
                            <span className="login-icon">🔒</span>
                            <input
                                type={mostrarPassword ? 'text' : 'password'}
                                placeholder="••••••••••"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                required
                            />
                            <span
                                className="login-eye"
                                onClick={() => setMostrarPassword(!mostrarPassword)}
                            >
                                {mostrarPassword ? '🙈' : '👁'}
                            </span>
                        </div>
                    </div>

                    {error && <p className="login-error">{error}</p>}

                    <p className="login-forgot" onClick={() => navigate('/recuperar-password')}>
                        ¿Olvidaste tu contraseña?
                    </p>

                    <button type="submit" className="login-btn" disabled={cargando}>
                        {cargando ? 'Ingresando...' : 'Log in'}
                    </button>
                </form>
            </div>
        </div>
    );
}