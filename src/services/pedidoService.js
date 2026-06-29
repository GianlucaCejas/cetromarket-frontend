import axios from 'axios';

const API = import.meta.env.VITE_API_URL;

export const getPedidosPendientes = async () => {
    const response = await axios.get(`${API}/Pedidos?estado=Pendiente`);
    return response.data;
};

export const getMisPedidosEnPreparacion = async (armadorId) => {
    const response = await axios.get(`${API}/Pedidos?estado=En preparacion`);
    const todos = response.data;
    return todos.filter(p => p.armadorId === armadorId);
};

export const tomarPedido = async (id, armadorId) => {
    const response = await axios.put(`${API}/Pedidos/${id}/tomar?armadorId=${armadorId}`);
    return response.data;
};

export const getListaPicking = async (id) => {
    const response = await axios.get(`${API}/Pedidos/${id}/picking`);
    return response.data;
};

export const confirmarItem = async (pedidoId, productoId) => {
    const response = await axios.put(`${API}/Pedidos/${pedidoId}/items/${productoId}/confirmar`);
    return response.data;
};

export const cerrarPedido = async (id) => {
    const response = await axios.put(`${API}/Pedidos/${id}/cerrar`);
    return response.data;
};

export const getHistorialArmador = async (armadorId) => {
    const response = await axios.get(`${API}/Pedidos/historial/${armadorId}`);
    return response.data;
};

export const getEstadisticasArmador = async (armadorId) => {
    const response = await axios.get(`${API}/Pedidos/estadisticas/${armadorId}`);
    return response.data;
};

export const solicitarTransferencia = async (pedidoId, armadorOrigenId, armadorDestinoId) => {
    const response = await axios.post(`${API}/Transferencias`, {
        pedidoId, armadorOrigenId, armadorDestinoId
    });
    return response.data;
};

export const getTransferenciasPendientes = async (armadorId) => {
    const response = await axios.get(`${API}/Transferencias/pendientes/${armadorId}`);
    return response.data;
};

export const aceptarTransferencia = async (idTransferencia, armadorId) => {
    const response = await axios.put(`${API}/Transferencias/${idTransferencia}/aceptar?armadorId=${armadorId}`);
    return response.data;
};

export const rechazarTransferencia = async (idTransferencia, armadorId) => {
    const response = await axios.put(`${API}/Transferencias/${idTransferencia}/rechazar?armadorId=${armadorId}`);
    return response.data;
};

export const registrarIntentoFallido = async (idPedido, repartidorId, motivo) => {
    const response = await axios.put(`${API}/Pedidos/${idPedido}/intento-fallido?repartidorId=${repartidorId}&motivo=${encodeURIComponent(motivo)}`);
    return response.data;
};

export const reprogramarPedido = async (idPedido, franjaHoraria) => {
    const response = await axios.put(`${API}/Pedidos/${idPedido}/reprogramar?franjaHoraria=${encodeURIComponent(franjaHoraria)}`);
    return response.data;
};

export const getEstadisticasRepartidor = async (repartidorId) => {
    const response = await axios.get(`${API}/Pedidos/estadisticas-repartidor/${repartidorId}`);
    return response.data;
};