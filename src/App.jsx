import '../src/styles/Shared.css';
import { Routes, Route, Navigate } from 'react-router-dom';
import LoginPage from './pages/LoginPage';
import AdminPanel from './pages/admin/AdminPanel';
import PanelPedidos from './pages/armador/PanelPedidos';
import ListaPicking from './pages/armador/ListaPicking';
import MisRutas from './pages/repartidor/MisRutas';
import DetalleRuta from './pages/repartidor/DetalleRuta';
import ConfirmarEntrega from './pages/repartidor/ConfirmarEntrega';
import RecuperarPassword from './pages/auth/RecuperarPassword';
import OrdenesDisponibles from './pages/repositor/OrdenesDisponibles';
import ChecklistOrden from './pages/repositor/ChecklistOrden';
import PanelOrdenes from './pages/repositor/PanelOrdenes';
import RutaProtegida from './routes/RutaProtegida';
import Catalogo from './pages/cliente/Catalogo';
import Carrito from './pages/cliente/Carrito';
import MisPedidos from './pages/cliente/MisPedidos';
import CambiarPassword from './pages/auth/CambiarPassword';

export default function App() {
    return (
        <Routes>
            <Route path="/" element={<Navigate to="/login" />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/recuperar-password" element={<RecuperarPassword />} />
            <Route path="/admin/productos" element={
                <RutaProtegida roles={['Administrador']}>
                    <AdminPanel />
                </RutaProtegida>
            } />
            <Route path="/armador/pedidos" element={
                <RutaProtegida roles={['Armador']}>
                    <PanelPedidos />
                </RutaProtegida>
            } />
            <Route path="/armador/pedidos/:id/picking" element={
                <RutaProtegida roles={['Armador']}>
                    <ListaPicking />
                </RutaProtegida>
            } />
            <Route path="/repartidor/rutas" element={
                <RutaProtegida roles={['Repartidor']}>
                    <MisRutas />
                </RutaProtegida>
            } />
            <Route path="/repartidor/rutas/:id" element={
                <RutaProtegida roles={['Repartidor']}>
                    <DetalleRuta />
                </RutaProtegida>
            } />
            <Route path="/repartidor/rutas/:id/entregar/:pedidoId" element={
                <RutaProtegida roles={['Repartidor']}>
                    <ConfirmarEntrega />
                </RutaProtegida>
            } />
            <Route path="/repositor/ordenes" element={
                <RutaProtegida roles={['Repositor']}>
                    <OrdenesDisponibles />
                </RutaProtegida>
            } />
            <Route path="/repositor/ordenes/:id/checklist" element={
                <RutaProtegida roles={['Repositor']}>
                    <ChecklistOrden />
                </RutaProtegida>
            } />
            <Route path="/repositor/panel" element={
                <RutaProtegida roles={['Repositor']}>
                    <PanelOrdenes />
                </RutaProtegida>
            } />

            <Route path="/cliente/catalogo" element={
                <RutaProtegida roles={['Cliente']}>
                    <Catalogo />
                </RutaProtegida>
            } />
            <Route path="/cliente/carrito" element={
                <RutaProtegida roles={['Cliente']}>
                    <Carrito />
                </RutaProtegida>
            } />
            <Route path="/cliente/pedidos" element={
                <RutaProtegida roles={['Cliente']}>
                 <MisPedidos />
            </RutaProtegida>
} />
            <Route path="/cambiar-password" element={
                <RutaProtegida roles={['Administrador', 'Armador', 'Repartidor', 'Repositor', 'Cliente']}>
                    <CambiarPassword />
                </RutaProtegida>
            } />
        </Routes>
    );
}