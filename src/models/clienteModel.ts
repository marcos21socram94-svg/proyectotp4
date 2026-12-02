import { Prisma } from '@prisma/client';
import { prisma } from '../config/prisma';
import { AppError } from '../utils/helpers';

type Filtros = {
  nombre?: string;
  dni?: string;
  codigoPostal?: string;
  incluirInactivos?: boolean;
};

export const listar = (filtros: Filtros) =>
  prisma.cliente.findMany({
    where: {
      activo: filtros.incluirInactivos ? undefined : true,
      nombreApellido: filtros.nombre ? { contains: filtros.nombre } : undefined,
      dni: filtros.dni,
      codigoPostal: filtros.codigoPostal,
    },
    include: { _count: { select: { pedidos: true } } },
    orderBy: { id: 'asc' },
  });

export const buscarPorId = (id: number) =>
  prisma.cliente.findUnique({
    where: { id },
    include: { pedidos: { orderBy: { fecha: 'desc' } } },
  });

export const crear = async (datos: Prisma.ClienteUncheckedCreateInput) => {
  const existente = await prisma.cliente.findUnique({ where: { dni: datos.dni } });
  if (existente) {
    if (!existente.activo) {
      throw new AppError(
        400,
        `Ya existe una cuenta dada de baja con el DNI ${datos.dni} (ID ${existente.id} - ${existente.nombreApellido}). Podés recuperarla mediante PATCH /api/clientes/${existente.id}/reactivar`
      );
    }
    throw new AppError(
      400,
      `Ya existe un cliente registrado con el DNI ${datos.dni} (ID ${existente.id} - ${existente.nombreApellido}). Utilizá la cuenta existente sin duplicar el DNI`
    );
  }

  return prisma.cliente.create({
    data: {
      ...datos,
      fechaNacimiento: new Date(datos.fechaNacimiento),
    },
  });
};

export const actualizar = async (id: number, datos: Prisma.ClienteUncheckedUpdateInput) => {
  const existente = await prisma.cliente.findUnique({ where: { id } });
  if (!existente) throw new AppError(404, 'Cliente no encontrado');

  return prisma.cliente.update({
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
  const existente = await prisma.cliente.findUnique({
    where: { id },
    include: { _count: { select: { pedidos: true } } },
  });
  if (!existente) throw new AppError(404, 'Cliente no encontrado');

  const cliente = await prisma.cliente.update({
    where: { id },
    data: {
      activo: false,
      fechaBaja: new Date(),
      motivoBaja: motivoBaja ?? 'Baja lógica de cliente',
    },
  });

  return { cliente, pedidosAsociados: existente._count.pedidos };
};

export const reactivar = (id: number) =>
  prisma.cliente.update({
    where: { id },
    data: { activo: true, fechaBaja: null, motivoBaja: null },
  });

export const estadisticas = () =>
  prisma.cliente.findMany({
    where: { activo: true },
    select: { id: true, nombreApellido: true, _count: { select: { pedidos: true } } },
    orderBy: { id: 'asc' },
  });