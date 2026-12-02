import { Request, Response } from 'express';
import * as modelo from '../models/envioModel';
import { AppError, booleanoOpcional, leerId, texto } from '../utils/helpers';

export const listar = async (req: Request, res: Response) => {
  const lista = await modelo.listar({
    nombre: texto(req.query.nombre),
    codigoPostal: texto(req.query.codigoPostal),
    incluirInactivos: booleanoOpcional(req.query.incluirInactivos),
  });
  res.json(lista);
};

export const obtener = async (req: Request, res: Response) => {
  const id = leerId(req.params.id);
  const item = await modelo.buscarPorId(id);
  if (!item) throw new AppError(404, 'Compañía de envío no encontrada');
  res.json(item);
};

export const crear = async (req: Request, res: Response) => {
  const nuevo = await modelo.crear(req.body);
  res.status(201).json({ status: 'ok', mensaje: 'Compañía de envío creada con éxito', data: nuevo });
};

export const actualizar = async (req: Request, res: Response) => {
  const id = leerId(req.params.id);
  const actualizado = await modelo.actualizar(id, req.body);
  res.json({ status: 'ok', mensaje: 'Compañía de envío actualizada con éxito', data: actualizado });
};

export const eliminar = async (req: Request, res: Response) => {
  const id = leerId(req.params.id);
  const { compania, pedidosAsociados } = await modelo.darDeBaja(id, texto(req.body?.motivoBaja));
  res.json({
    status: 'ok',
    mensaje: `Compañía de envío dada de baja con éxito. Se conservan ${pedidosAsociados} pedidos históricos asociados`,
    data: compania,
  });
};

export const reactivar = async (req: Request, res: Response) => {
  const id = leerId(req.params.id);
  const reactivada = await modelo.reactivar(id);
  res.json({ status: 'ok', mensaje: 'Compañía de envío reactivada con éxito', data: reactivada });
};

export const estadisticas = async (_req: Request, res: Response) => {
  res.json(await modelo.estadisticas());
};