import { Request, Response } from 'express';
import * as modelo from '../models/productoModel';
import { AppError, booleanoOpcional, leerId, numeroOpcional, texto } from '../utils/helpers';

export const listar = async (req: Request, res: Response) => {
  const lista = await modelo.listar({
    nombre: texto(req.query.nombre),
    sku: texto(req.query.sku),
    categoriaId: numeroOpcional(req.query.categoriaId),
    proveedorId: numeroOpcional(req.query.proveedorId),
    incluirInactivos: booleanoOpcional(req.query.incluirInactivos),
  });
  res.json(lista);
};

export const obtener = async (req: Request, res: Response) => {
  const id = leerId(req.params.id);
  const item = await modelo.buscarPorId(id);
  if (!item) throw new AppError(404, 'Producto no encontrado');
  res.json(item);
};

export const crear = async (req: Request, res: Response) => {
  const nuevo = await modelo.crear(req.body);
  res.status(201).json({ status: 'ok', mensaje: 'Producto creado con éxito', data: nuevo });
};

export const actualizar = async (req: Request, res: Response) => {
  const id = leerId(req.params.id);
  const actualizado = await modelo.actualizar(id, req.body);
  res.json({ status: 'ok', mensaje: 'Producto actualizado con éxito', data: actualizado });
};

export const cambiarProveedor = async (req: Request, res: Response) => {
  const id = leerId(req.params.id);
  const { producto, proveedorAnterior, detallesHistoricosPreservados } = await modelo.cambiarProveedor(
    id,
    req.body.proveedorId,
    req.body.precioNuevo
  );
  res.json({
    status: 'ok',
    mensaje: `Proveedor cambiado de "${proveedorAnterior}" a "${producto.proveedor?.nombre}". Se conservaron ${detallesHistoricosPreservados} registros históricos sin alterar precios previos`,
    data: producto,
  });
};

export const eliminar = async (req: Request, res: Response) => {
  const id = leerId(req.params.id);
  const { producto, pedidosAsociados } = await modelo.darDeBaja(id, texto(req.body?.motivoBaja));
  res.json({
    status: 'ok',
    mensaje: `Producto dado de baja con éxito. Se conservan ${pedidosAsociados} apariciones en pedidos históricos`,
    data: producto,
  });
};

export const reactivar = async (req: Request, res: Response) => {
  const id = leerId(req.params.id);
  const reactivado = await modelo.reactivar(id);
  res.json({ status: 'ok', mensaje: 'Producto reactivado con éxito', data: reactivado });
};

export const ajustarPrecios = async (req: Request, res: Response) => {
  const { porcentaje, categoriaId } = req.body;
  const afectados = await modelo.ajustarPrecios(porcentaje, categoriaId);
  res.json({
    status: 'ok',
    mensaje: `Precios ajustados en ${porcentaje}% sobre productos activos`,
    productosActualizados: Number(afectados),
  });
};

export const estadisticas = async (_req: Request, res: Response) => {
  res.json(await modelo.estadisticas());
};