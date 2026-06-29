import { useState, useEffect } from 'react';
import axios from 'axios';

const API = import.meta.env.VITE_API_URL;

const StatCard = ({ icono, valor, label, colorValor }) => (
    <div style={{
        background: 'white', borderRadius: '12px', padding: '20px 24px',
        display: 'flex', alignItems: 'center', gap: '18px',
        boxShadow: '0 2px 8px rgba(0,0,0,0.06)', border: '1px solid rgba(0,0,0,0.06)',
    }}>
        <span style={{ fontSize: '2.2rem', minWidth: '44px', textAlign: 'center' }}>{icono}</span>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
            <span style={{ fontSize: '2rem', fontWeight: 'bold', color: colorValor || '#0d3b66', lineHeight: 1 }}>{valor}</span>
            <span style={{ fontSize: '11px', fontWeight: '700', color: '#555', textTransform: 'uppercase', letterSpacing: '0.04em' }}>{label}</span>
        </div>
    </div>
);

const BarraProgreso = ({ valor, max, color }) => (
    <div style={{ width: '100%', height: '8px', background: '#eee', borderRadius: '4px', overflow: 'hidden' }}>
        <div style={{
            height: '100%',
            width: `${max > 0 ? (valor / max) * 100 : 0}%`,
            background: color || '#3a7bd5',
            borderRadius: '4px',
            transition: 'width 0.4s ease'
        }} />
    </div>
);

export default function EstadisticasTab() {
    const [datos, setDatos] = useState(null);
    const [cargando, setCargando] = useState(true);
    const [error, setError] = useState('');

    useEffect(() => { cargar(); }, []);

    const cargar = async () => {
        try {
            const res = await axios.get(`${API}/Pedidos/estadisticas-zona-franja`);
            setDatos(res.data);
        } catch (err) {
            setError('Error al cargar las estadísticas.');
        } finally {
            setCargando(false);
        }
    };

    if (cargando) return <p style={{ padding: '24px', color: '#666' }}>Cargando estadísticas...</p>;
    if (error) return <p style={{ padding: '24px', color: '#c0392b' }}>{error}</p>;

    const maxZona = Math.max(...(datos?.porZona?.map(z => z.total) || [1]));
    const maxFranja = Math.max(...(datos?.porFranja?.map(f => f.total) || [1]));

    const COLORES_ZONA = { 'San Telmo': '#3a7bd5', 'Constitucion': '#E67E22', 'Monserrat': '#2d8c2d' };
    const COLORES_FRANJA = { 'Tarde': '#E6B800', 'Noche': '#3a3a8c' };

    return (
        <div className="tab-contenido">
            <div className="tab-header">
                <h2 className="tab-titulo">📊 Estadísticas por zona y franja</h2>
            </div>

            {/* Resumen general */}
            <p className="seccion-titulo">Resumen general</p>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '12px', marginBottom: '28px' }}>
                <StatCard icono="📦" valor={datos?.porZona?.reduce((a, z) => a + z.total, 0) || 0} label="Total de pedidos" />
                <StatCard icono="✅" valor={datos?.porZona?.reduce((a, z) => a + z.entregados, 0) || 0} label="Entregados" colorValor="#2d8c2d" />
                <StatCard icono="🔄" valor={datos?.porZona?.reduce((a, z) => a + z.enCurso, 0) || 0} label="En curso" colorValor="#E67E22" />
                <StatCard icono="📍" valor={datos?.porZona?.length || 0} label="Zonas activas" colorValor="#3a7bd5" />
            </div>

            {/* Por zona y por franja lado a lado */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px', marginBottom: '28px' }}>

                {/* Por zona */}
                <div>
                    <p className="seccion-titulo">Pedidos por zona</p>
                    <div style={{ background: 'white', borderRadius: '12px', padding: '20px', boxShadow: '0 2px 8px rgba(0,0,0,0.06)', border: '1px solid rgba(0,0,0,0.06)' }}>
                        {datos?.porZona?.map(z => (
                            <div key={z.zona} style={{ marginBottom: '20px' }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                                    <span style={{ fontSize: '14px', fontWeight: '600', color: '#333' }}>
                                        📍 {z.zona}
                                    </span>
                                    <span style={{ fontSize: '13px', color: '#666' }}>
                                        {z.total} pedidos · <span style={{ color: '#2d8c2d', fontWeight: 'bold' }}>{z.porcentajeEntregados}% entregados</span>
                                    </span>
                                </div>
                                <BarraProgreso valor={z.total} max={maxZona} color={COLORES_ZONA[z.zona] || '#3a7bd5'} />
                                <div style={{ display: 'flex', gap: '12px', marginTop: '6px', fontSize: '12px', color: '#888' }}>
                                    <span>✅ {z.entregados} entregados</span>
                                    <span>🔄 {z.enCurso} en curso</span>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Por franja */}
                <div>
                    <p className="seccion-titulo">Pedidos por franja horaria</p>
                    <div style={{ background: 'white', borderRadius: '12px', padding: '20px', boxShadow: '0 2px 8px rgba(0,0,0,0.06)', border: '1px solid rgba(0,0,0,0.06)' }}>
                        {datos?.porFranja?.map(f => (
                            <div key={f.franja} style={{ marginBottom: '20px' }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                                    <span style={{ fontSize: '14px', fontWeight: '600', color: '#333' }}>
                                        {f.franja === 'Tarde' ? '🕐' : '🌙'} {f.franja}
                                    </span>
                                    <span style={{ fontSize: '13px', color: '#666' }}>
                                        {f.total} pedidos · <span style={{ color: '#2d8c2d', fontWeight: 'bold' }}>{f.porcentajeEntregados}% entregados</span>
                                    </span>
                                </div>
                                <BarraProgreso valor={f.total} max={maxFranja} color={COLORES_FRANJA[f.franja] || '#aaa'} />
                                <div style={{ display: 'flex', gap: '12px', marginTop: '6px', fontSize: '12px', color: '#888' }}>
                                    <span>✅ {f.entregados} entregados</span>
                                    <span>🔄 {f.enCurso} en curso</span>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </div>

            {/* Tabla cruzada zona x franja */}
            <p className="seccion-titulo">Distribución zona × franja</p>
            <div style={{ background: 'white', borderRadius: '12px', overflow: 'hidden', boxShadow: '0 2px 8px rgba(0,0,0,0.06)', border: '1px solid rgba(0,0,0,0.06)' }}>
                <table className="admin-tabla">
                    <thead>
                        <tr>
                            <th>Zona</th>
                            <th>Franja</th>
                            <th>Total pedidos</th>
                        </tr>
                    </thead>
                    <tbody>
                        {datos?.zonaFranjacruzado?.map((item, i) => (
                            <tr key={i}>
                                <td>📍 {item.zona}</td>
                                <td>{item.franja === 'Tarde' ? '🕐 Tarde' : '🌙 Noche'}</td>
                                <td style={{ fontWeight: 'bold', color: '#0d3b66', fontSize: '16px' }}>{item.total}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
}