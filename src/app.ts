import express from 'express';
import categoriaRoutes from './routes/categoriaRoutes';
import proveedorRoutes from './routes/proveedorRoutes';
import productoRoutes from './routes/productoRoutes';
import clienteRoutes from './routes/clienteRoutes';
import empleadoRoutes from './routes/empleadoRoutes';
import envioRoutes from './routes/envioRoutes';
import pedidoRoutes from './routes/pedidoRoutes';
import informeRoutes from './routes/informeRoutes';
import { errorHandler } from './middlewares/errorHandler';

const app = express();

app.use(express.json());

app.set('json replacer', (_clave: string, valor: unknown) =>
  typeof valor === 'bigint' ? Number(valor) : valor
);

app.get('/', (_req, res) => {
  res.json({ mensaje: 'API de la distribuidora funcionando' });
});

app.use('/api/categorias', categoriaRoutes);
app.use('/api/proveedores', proveedorRoutes);
app.use('/api/productos', productoRoutes);
app.use('/api/clientes', clienteRoutes);
app.use('/api/empleados', empleadoRoutes);
app.use('/api/envios', envioRoutes);
app.use('/api/pedidos', pedidoRoutes);
app.use('/api/informes', informeRoutes);

app.use((_req, res) => {
  res.status(404).json({ status: 'error', mensaje: 'Ruta no encontrada' });
});

app.use(errorHandler);

export default app;