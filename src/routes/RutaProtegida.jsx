import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function RutaProtegida({ children, roles }) {
    const { usuario } = useAuth();

    // Si no está logueado, redirige al login
    if (!usuario) {
        return <Navigate to="/login" />;
    }

    // Si el rol no está permitido, redirige al login
    if (roles && !roles.includes(usuario.rol)) {
        return <Navigate to="/login" />;
    }

    return children;
}