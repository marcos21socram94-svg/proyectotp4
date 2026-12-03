/// En errorHandler.ts se implementa el middleware errorHandler, que se encarga de manejar
// los errores que ocurren en la aplicación, incluyendo errores propios de la aplicación,
// errores de la base de datos (Prisma), errores de validación y errores inesperados.
import { NextFunction, Request, Response } from 'express';
import { Prisma } from '@prisma/client';
import { AppError } from '../utils/helpers';

// Arma el mensaje del error P2002 según el índice único que falló
// (Prisma informa el nombre del índice o la lista de campos en err.meta.target).
const mensajeUnico = (target: unknown): string => {
  const t = String(Array.isArray(target) ? target.join(',') : target ?? '').toLowerCase();
  if (t.includes('pedido') && t.includes('producto')) {
    return 'Ese producto ya está cargado en el pedido. Modificá la cantidad en lugar de agregarlo otra vez';
  }
  if (t.includes('sku')) return 'Ya existe un producto con ese SKU';
  if (t.includes('nombre_usuario') || t.includes('nombreusuario')) {
    return 'Ya existe un cliente con ese nombre de usuario';
  }
  if (t.includes('cuit')) return 'Ya existe un registro con ese CUIT/CUIL';
  if (t.includes('codigo_guia') || t.includes('codigoguia')) {
    return 'Ya existe un envío con ese código de guía';
  }
  if (t.includes('numero_comprobante') || t.includes('numerocomprobante')) {
    return 'Ya existe un comprobante con ese número de factura';
  }
  if (t.includes('correo') || t.includes('email')) return 'Ya existe un registro con ese correo electrónico';
  if (t.includes('dni')) return 'Ya existe un registro con ese DNI';
  if (t.includes('categorias') || t.includes('nombre')) return 'Ya existe un registro con ese nombre único';
  return 'Ya existe un registro con ese valor, que no se puede repetir';
};

// MANEJO GLOBAL DE ERRORES
export const errorHandler = (err: any, _req: Request, res: Response, _next: NextFunction) => {
  console.error('Error detectado:', err);

  // 1) Errores propios de la aplicación (validaciones, "no encontrado", etc.)
  if (err instanceof AppError) {
    return res.status(err.status).json({ status: 'error', mensaje: err.message });
  }

  // 2) Errores conocidos de la base de datos, identificados por el código de Prisma
  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    switch (err.code) {
      case 'P2002':
        return res.status(400).json({ status: 'error', mensaje: mensajeUnico(err.meta?.target) });
      case 'P2003':
        return res.status(400).json({
          status: 'error',
          mensaje: 'Relación inválida: el registro referenciado no existe o tiene datos relacionados',
        });
      case 'P2025':
        return res.status(404).json({ status: 'error', mensaje: 'Registro no encontrado' });
      default:
        return res.status(500).json({ status: 'error', mensaje: 'Error en la base de datos' });
    }
  }

  // 3) Datos con formato incorrecto
  if (err instanceof Prisma.PrismaClientValidationError) {
    return res.status(400).json({ status: 'error', mensaje: 'Datos inválidos: revisá los tipos de los campos enviados' });
  }

  // 4) JSON mal escrito en el body de la petición
  if (err?.type === 'entity.parse.failed') {
    return res.status(400).json({ status: 'error', mensaje: 'El JSON enviado no es válido' });
  }

  // 5) Cualquier otro error inesperado
  return res.status(500).json({ status: 'error', mensaje: 'Error interno del servidor' });
};