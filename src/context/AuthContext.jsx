import { createContext, useContext, useState } from 'react';

const AuthContext = createContext();

export function AuthProvider({ children }) {
    const [usuario, setUsuario] = useState(null);

    const iniciarSesion = (datos) => {
        setUsuario(datos);
    };

    const cerrarSesion = () => {
        setUsuario(null);
    };

    const actualizarSesion = (datos) => {
        setUsuario(datos);
    };

    return (
        <AuthContext.Provider value={{ usuario, iniciarSesion, cerrarSesion, actualizarSesion }}>
            {children}
        </AuthContext.Provider>
    );
}

export function useAuth() {
    return useContext(AuthContext);
}