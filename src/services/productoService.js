import axios from 'axios';

const API = import.meta.env.VITE_API_URL;

// Productos
export const getProductos = async (incluirOcultos = false) => {
    const response = await axios.get(`${API}/Productos`, {
        params: { incluirOcultos }
    });
    return response.data;
};

export const crearProducto = async (datos) => {
    const response = await axios.post(`${API}/Productos`, datos);
    return response.data;
};

export const modificarProducto = async (id, datos) => {
    const response = await axios.put(`${API}/Productos/${id}`, datos);
    return response.data;
};

export const bajaProducto = async (id) => {
    const response = await axios.delete(`${API}/Productos/${id}`);
    return response.data;
};

export const getCatalogo = async () => {
    const response = await axios.get(`${API}/Productos/catalogo`);
    return response.data;
};

export const getProducto = async (id) => {
    const response = await axios.get(`${API}/Productos/${id}`);
    return response.data;
};

export const asignarUbicacion = async (id, datos) => {
    const response = await axios.post(`${API}/Productos/${id}/ubicacion`, datos);
    return response.data;
};

// Categorias
export const getCategorias = async (incluirInactivos = false) => {
    const response = await axios.get(`${API}/Categorias`, {
        params: { incluirInactivos }
    });
    return response.data;
};

export const crearCategoria = async (datos) => {
    const response = await axios.post(`${API}/Categorias`, datos);
    return response.data;
};

export const modificarCategoria = async (id, datos) => {
    const response = await axios.put(`${API}/Categorias/${id}`, datos);
    return response.data;
};

export const bajaCategoria = async (id) => {
    const response = await axios.delete(`${API}/Categorias/${id}`);
    return response.data;
};

export const ocultarCategoria = async (id) => {
    const response = await axios.put(`${API}/Categorias/${id}/ocultar`);
    return response.data;
};

export const reactivarCategoria = async (id) => {
    const response = await axios.put(`${API}/Categorias/${id}/reactivar`);
    return response.data;
};

// Proveedores
export const getProveedores = async (incluirInactivos = false) => {
    const response = await axios.get(`${API}/Proveedores`, { params: { incluirInactivos } });
    return response.data;
};

export const crearProveedor = async (datos) => {
    const response = await axios.post(`${API}/Proveedores`, datos);
    return response.data;
};

export const modificarProveedor = async (id, datos) => {
    const response = await axios.put(`${API}/Proveedores/${id}`, datos);
    return response.data;
};

export const bajaProveedor = async (id) => {
    const response = await axios.delete(`${API}/Proveedores/${id}`);
    return response.data;
};

// Soft-hide a proveedor (sets it as oculto/inactivo on the API)
export const ocultarProveedor = async (id) => {
    const response = await axios.put(`${API}/Proveedores/${id}/ocultar`);
    return response.data;
};

// Reactivate a previously hidden proveedor
export const reactivarProveedor = async (id) => {
    const response = await axios.put(`${API}/Proveedores/${id}/reactivar`);
    return response.data;
};
// Admin Productos
export const getProductosAdmin = async (incluirOcultos = false) => {
    const response = await axios.get(`${API}/Productos/admin`, {
        params: { incluirOcultos }
    });
    const productos = response.data.map(p => ({
        ...p,
        categoriaNombre: p.categoriaNombre || '-',
        proveedorNombre: p.proveedorNombre || '-',
        estado: p.estado?.toLowerCase() || 'activo',
        ubicaciones: p.ubicaciones || []
    }));
    console.log("✅ Productos cargados del API:", productos);
    return productos;
};

export const reactivarProducto = async (id) => {
    const response = await axios.put(`${API}/Productos/${id}/reactivar`);
    return response.data;
};

export const ocultarProducto = async (id) => {
    const response = await axios.put(`${API}/Productos/${id}/ocultar`);
    return response.data;
};

export const getUbicaciones = async () => {
    const response = await axios.get(`${API}/Productos/ubicaciones`);
    return response.data;
};