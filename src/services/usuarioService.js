import axios from 'axios';

const API = import.meta.env.VITE_API_URL;

export const login = async (username, password) => {
    const response = await axios.post(`${API}/Usuarios/login`, { username, password });
    return response.data;
};

export const getUsuarios = async (incluirInactivos = false) => {
    const response = await axios.get(`${API}/Usuarios`, {
        params: { incluirInactivos }
    });
    return response.data;
};

export const crearUsuario = async (datos) => {
    const response = await axios.post(`${API}/Usuarios`, datos);
    return response.data;
};

export const modificarUsuario = async (id, datos) => {
    const response = await axios.put(`${API}/Usuarios/${id}`, datos);
    return response.data;
};

export const bajaUsuario = async (id) => {
    const response = await axios.delete(`${API}/Usuarios/${id}`);
    return response.data;
};

export const ocultarUsuario = async (id) => {
    const response = await axios.put(`${API}/Usuarios/${id}/ocultar`);
    return response.data;
};

export const reactivarUsuario = async (id) => {
    const response = await axios.put(`${API}/Usuarios/${id}/reactivar`);
    return response.data;
};

export const getArmadores = async () => {
    const response = await axios.get(`${API}/Usuarios?rol=Armador`);
    return response.data;
};