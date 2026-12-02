import { Prisma } from '@prisma/client';
import { prisma } from '../config/prisma';
import { AppError } from '../utils/helpers';

type Filtros = {
  nombre?: string;
  dni?: string;
  rol?: string;
  incluirInactivos?: boolean;
};

export const listar = (filtros: Filtros) =>
  prisma.empleado.findMany({
    where: {
      activo: filtros.incluirInactivos ? undefined : true,
      nombreApellido: filtros.nombre ? { contains: filtros.nombre } : undefined,
      dni: filtros.dni,
      rol: filtros.rol,
    },
    include: { _count: { select: { pedidos: true } } },
    orderBy: { id: 'asc' },
  });

export const buscarPorId = (id: number) =>
  prisma.empleado.findUnique({
    where: { id },
    include: { pedidos: { orderBy: { fecha: 'desc' } } },
  });

export const crear = async (datos: Prisma.EmpleadoUncheckedCreateInput) => {
  const existente = await prisma.empleado.findUnique({ where: { dni: datos.dni } });
  if (existente) {
    if (!existente.activo) {
      throw new AppError(
        400,
        `Ya existe un empleado dado de baja con el DNI ${datos.dni} (ID ${existente.id} - ${existente.nombreApellido}). Podés reactivarlo mediante PATCH /api/empleados/${existente.id}/reactivar`
      );
    }
    throw new AppError(
      400,
      `Ya existe un empleado registrado con el DNI ${datos.dni} (ID ${existente.id} - ${existente.nombreApellido})`
    );
  }

  return prisma.empleado.create({
    data: {
      ...datos,
      fechaNacimiento: new Date(datos.fechaNacimiento),
    },
  });
};

export const actualizar = async (id: number, datos: Prisma.EmpleadoUncheckedUpdateInput) => {
  const existente = await prisma.empleado.findUnique({ where: { id } });
  if (!existente) throw new AppError(404, 'Empleado no encontrado');

  return prisma.empleado.update({
    where: { id },
    data: {
      ...datos,
      fechaNacimiento: datos.fechaNacimiento
        ? new Date(datos.fechaNacimiento as string | Date)
        : undefined,
    },
  });
};

export const darDeBaja = async (id: number, motivoBaja?: string) => {
  const existente = await prisma.empleado.findUnique({
    where: { id },
    include: { _count: { select: { pedidos: true } } },
  });
  if (!existente) throw new AppError(404, 'Empleado no encontrado');

  const empleado = await prisma.empleado.update({
    where: { id },
    data: {
      activo: false,
      fechaBaja: new Date(),
      motivoBaja: motivoBaja ?? 'Baja lógica de empleado',
    },
  });

  return { empleado, pedidosAsociados: existente._count.pedidos };
};

export const reactivar = (id: number) =>
  prisma.empleado.update({
    where: { id },
    data: { activo: true, fechaBaja: null, motivoBaja: null },
  });

export const estadisticas = () =>
  prisma.empleado.findMany({
    where: { activo: true },
    select: { id: true, nombreApellido: true, rol: true, _count: { select: { pedidos: true } } },
    orderBy: { id: 'asc' },
  });