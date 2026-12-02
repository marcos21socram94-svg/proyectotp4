import { Request, Response } from 'express';
import * as modelo from '../models/empleadoModel';
import { AppError, booleanoOpcional, leerId, texto } from '../utils/helpers';

export const listar = async (req: Request, res: Response) => {
  const lista = await modelo.listar({
    nombre: texto(req.query.nombre),
    dni: texto(req.query.dni),
    rol: texto(req.query.rol)?.toUpperCase(),
    incluirInactivos: booleanoOpcional(req.query.incluirInactivos),
  });
  res.json(lista);
};

export const obtener = async (req: Request, res: Response) => {
  const id = leerId(req.params.id);
  const item = await modelo.buscarPorId(id);
  if (!item) throw new AppError(404, 'Empleado no encontrado');
  res.json(item);
};

export const crear = async (req: Request, res: Response) => {
  const nuevo = await modelo.crear(req.body);
  res.status(201).json({ status: 'ok', mensaje: 'Empleado creado con éxito', data: nuevo });
};

export const actualizar = async (req: Request, res: Response) => {
  const id = leerId(req.params.id);
  const actualizado = await modelo.actualizar(id, req.body);
  res.json({ status: 'ok', mensaje: 'Empleado actualizado con éxito', data: actualizado });
};

export const eliminar = async (req: Request, res: Response) => {
  const id = leerId(req.params.id);
  const { empleado, pedidosAsociados } = await modelo.darDeBaja(id, texto(req.body?.motivoBaja));
  res.json({
    status: 'ok',
    mensaje: `Empleado dado de baja con éxito. Se conservan ${pedidosAsociados} pedidos históricos asociados`,
    data: empleado,
  });
};

export const reactivar = async (req: Request, res: Response) => {
  const id = leerId(req.params.id);
  const reactivado = await modelo.reactivar(id);
  res.json({ status: 'ok', mensaje: 'Empleado reactivado con éxito', data: reactivado });
};

export const estadisticas = async (_req: Request, res: Response) => {
  res.json(await modelo.estadisticas());
};