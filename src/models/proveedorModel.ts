import { Prisma } from '@prisma/client';
import { prisma } from '../config/prisma';
import { AppError } from '../utils/helpers';

type Filtros = { nombre?: string; rubro?: string; incluirInactivos?: boolean };

export const listar = (filtros: Filtros) =>
  prisma.proveedor.findMany({
    where: {
      activo: filtros.incluirInactivos ? undefined : true,
      nombre: filtros.nombre ? { contains: filtros.nombre } : undefined,
      rubroPrincipal: filtros.rubro ? { contains: filtros.rubro } : undefined,
    },
    include: { _count: { select: { productos: true } } },
    orderBy: [{ esPrincipalRubro: 'desc' }, { id: 'asc' }],
  });

export const buscarPorId = (id: number) =>
  prisma.proveedor.findUnique({ where: { id }, include: { productos: true } });

export const crear = (datos: Prisma.ProveedorUncheckedCreateInput) =>
  prisma.proveedor.create({ data: datos });

export const actualizar = (id: number, datos: Prisma.ProveedorUncheckedUpdateInput) =>
  prisma.proveedor.update({ where: { id }, data: datos });

export const darDeBaja = async (id: number, motivoBaja?: string) => {
  const existente = await prisma.proveedor.findUnique({
    where: { id },
    include: { _count: { select: { productos: true } } },
  });
  if (!existente) throw new AppError(404, 'Proveedor no encontrado');

  const proveedor = await prisma.proveedor.update({
    where: { id },
    data: {
      activo: false,
      fechaBaja: new Date(),
      motivoBaja: motivoBaja ?? 'Baja lógica de proveedor',
    },
  });

  return { proveedor, productosAsociados: existente._count.productos };
};

export const reactivar = (id: number) =>
  prisma.proveedor.update({
    where: { id },
    data: { activo: true, fechaBaja: null, motivoBaja: null },
  });

export const estadisticas = () =>
  prisma.proveedor.findMany({
    where: { activo: true },
    select: {
      id: true,
      nombre: true,
      rubroPrincipal: true,
      esPrincipalRubro: true,
      _count: { select: { productos: true } },
    },
    orderBy: [{ esPrincipalRubro: 'desc' }, { id: 'asc' }],
  });