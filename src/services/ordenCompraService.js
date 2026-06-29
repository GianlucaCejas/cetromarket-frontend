// src/services/ordenCompraService.js
import axios from 'axios';

const API = import.meta.env.VITE_API_URL;

const extractErrorMessage = (err) => {
  if (!err) return 'Error desconocido';
  if (err.response?.data) {
    const data = err.response.data;
    if (typeof data === 'string') return data;
    if (data.mensaje) return data.mensaje;
    return JSON.stringify(data);
  }
  return err.message || 'Error de red';
};

export const getOrdenes = async (estado) => {
  try {
    const url = estado ? `${API}/OrdenesCompra?estado=${estado}` : `${API}/OrdenesCompra`;
    const response = await axios.get(url);
    return response.data;
  } catch (err) {
    throw new Error(extractErrorMessage(err));
  }
};

export const getOrden = async (id) => {
  try {
    const response = await axios.get(`${API}/OrdenesCompra/${id}`);
    return response.data;
  } catch (err) {
    throw new Error(extractErrorMessage(err));
  }
};

export const crearOrden = async (datos) => {
  try {
    const response = await axios.post(`${API}/OrdenesCompra`, datos);
    return response.data;
  } catch (err) {
    throw new Error(extractErrorMessage(err));
  }
};

export const tomarOrden = async (id, repositorId) => {
  try {
    const response = await axios.put(
      `${API}/OrdenesCompra/${id}/tomar?repositorId=${repositorId}`,
      {} // body vacío
    );
    return response.data;
  } catch (err) {
    throw new Error(extractErrorMessage(err));
  }
};

export const listoParaRetirar = async (id, repositorId) => {
  try {
    const response = await axios.put(
      `${API}/OrdenesCompra/${id}/listo-para-retirar?repositorId=${repositorId}`,
      {}
    );
    return response.data;
  } catch (err) {
    throw new Error(extractErrorMessage(err));
  }
};

export const verificarItem = async (id, productoId, repositorId, cantidadRecibida) => {
  try {
    const body = { cantidadRecibida };
    const response = await axios.put(
      `${API}/OrdenesCompra/${id}/items/${productoId}/verificar?repositorId=${repositorId}`,
      body
    );
    return response.data;
  } catch (err) {
    throw new Error(extractErrorMessage(err));
  }
};

export const cerrarOrden = async (id, repositorId) => {
  try {
    const response = await axios.put(
      `${API}/OrdenesCompra/${id}/cerrar?repositorId=${repositorId}`,
      {}
    );
    return response.data;
  } catch (err) {
    throw new Error(extractErrorMessage(err));
  }
};

export const getEstadisticasRepositor = async (repositorId) => {
    const response = await axios.get(`${API}/OrdenesCompra/estadisticas/${repositorId}`);
    return response.data;
};

export const solicitarTransferenciaOrden = async (ordenCompraId, repositorOrigenId, repositorDestinoId) => {
    const response = await axios.post(`${API}/TransferenciasOrden`, {
        ordenCompraId, repositorOrigenId, repositorDestinoId
    });
    return response.data;
};

export const getTransferenciasPendientesOrden = async (repositorId) => {
    const response = await axios.get(`${API}/TransferenciasOrden/pendientes/${repositorId}`);
    return response.data;
};

export const aceptarTransferenciaOrden = async (idTransferencia, repositorId) => {
    const response = await axios.put(`${API}/TransferenciasOrden/${idTransferencia}/aceptar?repositorId=${repositorId}`);
    return response.data;
};

export const rechazarTransferenciaOrden = async (idTransferencia, repositorId) => {
    const response = await axios.put(`${API}/TransferenciasOrden/${idTransferencia}/rechazar?repositorId=${repositorId}`);
    return response.data;
};

export const getRepositores = async () => {
    const response = await axios.get(`${API}/Usuarios?rol=Repositor`);
    return response.data;
};
