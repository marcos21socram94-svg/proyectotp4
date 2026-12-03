///en categoriaController.ts se implementan los controladores de la entidad Categoría, que 
// reciben las peticiones HTTP, invocan a los métodos del modelo y devuelven las respuestas 
// correspondientes. Se manejan los errores mediante  la clase AppError y se validan los 
// parámetros de entrada con funciones auxiliares.
import { Request, Response } from 'express';
import * as modelo from '../models/categoriaModel';
import { AppError, booleanoOpcional, leerId, texto } from '../utils/helpers';

export const listar = async (req: Request, res: Response) => {
  const lista = await modelo.listar({
    nombre: texto(req.query.nombre),
    incluirInactivos: booleanoOpcional(req.query.incluirInactivos),
  });
  res.json(lista);
};

export const obtener = async (req: Request, res: Response) => {
  const id = leerId(req.params.id);
  const item = await modelo.buscarPorId(id);
  if (!item) throw new AppError(404, 'Categoría no encontrada');
  res.json(item);
};

export const crear = async (req: Request, res: Response) => {
  const nueva = await modelo.crear(req.body);
  res.status(201).json({ status: 'ok', mensaje: 'Categoría creada con éxito', data: nueva });
};

export const actualizar = async (req: Request, res: Response) => {
  const id = leerId(req.params.id);
  const actualizada = await modelo.actualizar(id, req.body);
  res.json({ status: 'ok', mensaje: 'Categoría actualizada con éxito', data: actualizada });
};

export const eliminar = async (req: Request, res: Response) => {
  const id = leerId(req.params.id);
  const { categoria, productosAsociados } = await modelo.darDeBaja(id, texto(req.body?.motivoBaja));
  res.json({
    status: 'ok',
    mensaje: `Categoría dada de baja con éxito. Se conservan ${productosAsociados} productos asociados en el historial`,
    data: categoria,
  });
};

export const reactivar = async (req: Request, res: Response) => {
  const id = leerId(req.params.id);
  const reactivada = await modelo.reactivar(id);
  res.json({ status: 'ok', mensaje: 'Categoría reactivada con éxito', data: reactivada });
};

export const estadisticas = async (_req: Request, res: Response) => {
  res.json(await modelo.estadisticas());
};