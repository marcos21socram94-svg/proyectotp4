
/// En authRol.ts se implementan los middlewares resolverRol y exigirRol, que se encargan de 
// validar el rol del empleado que realiza la petición HTTP.
import { Request, Response, NextFunction } from 'express';
import { prisma } from '../config/prisma';
import { AppError } from '../utils/helpers';

export type RolEmpleado = 'ADMIN' | 'VENDEDOR' | 'REPARTIDOR' | 'DEPOSITO';

const ROLES_VALIDOS: readonly RolEmpleado[] = ['ADMIN', 'VENDEDOR', 'REPARTIDOR', 'DEPOSITO'];

declare global {
  namespace Express {
    interface Request {
      rolEmpleado?: RolEmpleado;
      empleadoOperadorId?: number;
    }
  }
}

export const resolverRol = async (req: Request, _res: Response, next: NextFunction) => {
  try {
    const headerRol = req.header('x-rol-empleado')?.trim().toUpperCase();
    const headerEmpId = req.header('x-empleado-id')?.trim();

    if (headerEmpId) {
      const id = Number(headerEmpId);
      if (!Number.isInteger(id) || id <= 0) {
        throw new AppError(400, 'El encabezado x-empleado-id debe ser un entero positivo');
      }
      const emp = await prisma.empleado.findUnique({
        where: { id },
        select: { id: true, rol: true, activo: true },
      });
      if (!emp) throw new AppError(404, `Empleado operador ${id} no encontrado`);
      if (!emp.activo) throw new AppError(403, 'El empleado operador está dado de baja');
      const rolNormalizado = emp.rol.toUpperCase() as RolEmpleado;
      req.rolEmpleado = ROLES_VALIDOS.includes(rolNormalizado) ? rolNormalizado : 'VENDEDOR';
      req.empleadoOperadorId = emp.id;
      return next();
    }

    if (headerRol) {
      if (!ROLES_VALIDOS.includes(headerRol as RolEmpleado)) {
        throw new AppError(
          400,
          `Rol inválido en x-rol-empleado. Valores permitidos: ${ROLES_VALIDOS.join(', ')}`
        );
      }
      req.rolEmpleado = headerRol as RolEmpleado;
      return next();
    }

    // Por defecto en desarrollo/pruebas sin cabecera se asume ADMIN
    req.rolEmpleado = 'ADMIN';
    next();
  } catch (err) {
    next(err);
  }
};

export const exigirRol = (...permitidos: RolEmpleado[]) => (
  req: Request,
  _res: Response,
  next: NextFunction
) => {
  const rol = req.rolEmpleado ?? 'ADMIN';
  if (!permitidos.includes(rol)) {
    throw new AppError(
      403,
      `Acceso denegado: el rol ${rol} no tiene permiso para esta operación (requiere: ${permitidos.join(', ')})`
    );
  }
  next();
};