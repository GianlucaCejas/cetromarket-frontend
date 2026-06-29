import { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import axios from 'axios';
import './Cliente.css';

const API = import.meta.env.VITE_API_URL;
const FRANJAS = ['Tarde', 'Noche'];
const BARRIOS = ['San Telmo', 'Constitucion', 'Monserrat'];

export default function Carrito() {
    const [franjaHoraria, setFranjaHoraria] = useState('');
    const [barrio, setBarrio] = useState('');
    const [cargando, setCargando] = useState(false);
    const [error, setError] = useState('');
    const { usuario } = useAuth();
    const navigate = useNavigate();
    const { state } = useLocation();

    const { carrito, productos } = state || { carrito: {}, productos: [] };

    const itemsCarrito = Object.entries(carrito).map(([productoId, cantidad]) => {
        const producto = productos.find(p => p.idProducto === parseInt(productoId));
        return { ...producto, cantidad };
    });

    const total = itemsCarrito.reduce((acc, item) => acc + item.precio * item.cantidad, 0);

    const handleConfirmar = async () => {
        if (!franjaHoraria) {
            setError('Seleccioná una franja horaria.');
            return;
        }

        if (!barrio) {
            setError('Seleccioná un barrio de entrega.');
            return;
        }

        setCargando(true);
        setError('');

        try {
            await axios.post(`${API}/Pedidos/ingresar`, {
              clienteId: usuario.idUsuario,
              franjaHoraria,
              zona: barrio,
              productos: itemsCarrito.map((item) => ({
                productoId: item.idProducto,
                cantidadSolicitada: item.cantidad,
              })),
            });
            navigate('/cliente/pedidos');
        } catch (err) {
            setError(err.response?.data || 'Error al confirmar el pedido.');
        } finally {
            setCargando(false);
        }
    };

    return (
      <div className="cliente-wrapper">
        <div className="cliente-header">
          <div className="cliente-header-left">
            <span className="cliente-logo">🦉 CeTroMarket</span>
          </div>
          <button
            className="cliente-btn-volver"
            onClick={() => navigate("/cliente/catalogo")}
          >
            ← Volver al catálogo
          </button>
        </div>

        <div className="carrito-contenido">
          <h2 className="carrito-titulo">🛒 Tu carrito</h2>

          {itemsCarrito.length === 0 ? (
            <p className="cliente-vacio">No hay productos en el carrito.</p>
          ) : (
            <>
              <table className="carrito-tabla">
                <thead>
                  <tr>
                    <th>Producto</th>
                    <th>Precio unitario</th>
                    <th>Cantidad</th>
                    <th>Subtotal</th>
                  </tr>
                </thead>
                <tbody>
                  {itemsCarrito.map((item) => (
                    <tr key={item.idProducto}>
                      <td>{item.nombre}</td>
                      <td>${item.precio.toLocaleString("es-AR")}</td>
                      <td>{item.cantidad}</td>
                      <td>
                        ${(item.precio * item.cantidad).toLocaleString("es-AR")}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              <div className="carrito-total">
                Total: <strong>${total.toLocaleString("es-AR")}</strong>
              </div>

              <div className="carrito-franja">
                <h3>Elegí tu franja horaria de entrega</h3>
                <div className="franja-opciones">
                  {FRANJAS.map((f) => (
                    <button
                      key={f}
                      className={`franja-btn ${franjaHoraria === f ? "activo" : ""}`}
                      onClick={() => setFranjaHoraria(f)}
                    >
                      {f === "Tarde"
                        ? "🕐 Tarde (13:00 - 18:00)"
                        : "🌙 Noche (18:00 - 22:00)"}
                    </button>
                  ))}
                </div>

                <h3 style={{ marginTop: "20px" }}>
                  Elegí tu barrio de entrega
                </h3>
                <div className="franja-opciones">
                  {BARRIOS.map((b) => (
                    <button
                      key={b}
                      className={`franja-btn ${barrio === b ? "activo" : ""}`}
                      onClick={() => setBarrio(b)}
                    >
                      📍 {b}
                    </button>
                  ))}
                </div>
              </div>

              {error && <p className="cliente-error">{error}</p>}

              <button
                className="carrito-btn-confirmar"
                onClick={handleConfirmar}
                disabled={cargando}
              >
                {cargando ? "Confirmando..." : "Confirmar pedido"}
              </button>
            </>
          )}
        </div>
      </div>
    );
}