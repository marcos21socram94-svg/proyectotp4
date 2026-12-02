import { Prisma } from '@prisma/client';
import { prisma } from '../config/prisma';
import { AppError } from '../utils/helpers';

type Filtros = {
  nombre?: string;
  codigoPostal?: string;
  incluirInactivos?: boolean;
};

export const listar = (filtros: Filtros) =>
  prisma.companiaEnvio.findMany({
    where: {
      activo: filtros.incluirInactivos ? undefined : true,
      nombre: filtros.nombre ? { contains: filtros.nombre } : undefined,
      codigoPostal: filtros.codigoPostal,
    },
    include: { _count: { select: { pedidos: true } } },
    orderBy: { id: 'asc' },
  });

export const buscarPorId = (id: number) =>
  prisma.companiaEnvio.findUnique({
    where: { id },
    include: { pedidos: { orderBy: { fecha: 'desc' } } },
  });

export const crear = (datos: Prisma.CompaniaEnvioUncheckedCreateInput) =>
  prisma.companiaEnvio.create({ data: datos });

export const actualizar = (id: number, datos: Prisma.CompaniaEnvioUncheckedUpdateInput) =>
  prisma.companiaEnvio.update({ where: { id }, data: datos });

export const darDeBaja = async (id: number, motivoBaja?: string) => {
  const existente = await prisma.companiaEnvio.findUnique({
    where: { id },
    include: { _count: { select: { pedidos: true } } },
  });
  if (!existente) throw new AppError(404, 'Compañía de envío no encontrada');

  const compania = await prisma.companiaEnvio.update({
    where: { id },
    data: {
      activo: false,
      fechaBaja: new Date(),
      motivoBaja: motivoBaja ?? 'Baja lógica de compañía de envío',
    },
  });

  return { compania, pedidosAsociados: existente._count.pedidos };
};

export const reactivar = (id: number) =>
  prisma.companiaEnvio.update({
    where: { id },
    data: { activo: true, fechaBaja: null, motivoBaja: null },
  });

export const estadisticas = () =>
  prisma.companiaEnvio.findMany({
    where: { activo: true },
    select: { id: true, nombre: true, _count: { select: { pedidos: true } } },
    orderBy: { id: 'asc' },
  });