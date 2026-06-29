import axios from 'axios';

const API = import.meta.env.VITE_API_URL;

export const getMisRutas = async (repartidorId) => {
    const response = await axios.get(`${API}/HojaRuta/repartidor/${repartidorId}`);
    return response.data;
};

export const getHojaRuta = async (id) => {
    const response = await axios.get(`${API}/HojaRuta/${id}`);
    return response.data;
};

export const iniciarRuta = async (id) => {
    const response = await axios.put(`${API}/HojaRuta/${id}/iniciar`);
    return response.data;
};

export const confirmarEntrega = async (pedidoId, codigo) => {
    const response = await axios.put(`${API}/Pedidos/${pedidoId}/confirmar-entrega?codigo=${codigo}`);
    return response.data;
};

export const getListosDespacho = async () => {
    const response = await axios.get(`${API}/Pedidos/listos-despacho`);
    return response.data;
};

export const generarHojaRutaRepartidor = async (repartidorId, pedidoIds) => {
    const response = await axios.post(`${API}/HojaRuta/generar-repartidor`, {
        repartidorId,
        pedidoIds
    });
    return response.data;
};