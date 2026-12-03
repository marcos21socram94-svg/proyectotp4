/// En categoriaModel.ts se implementan los métodos del modelo de la entidad Categoría, que
// interactúan con la base de datos mediante Prisma. Se definen los tipos de datos y se manejan
// los errores mediante la clase AppError.
import { Prisma } from '@prisma/client';
import { prisma } from '../config/prisma';
import { AppError } from '../utils/helpers';

type Filtros = { nombre?: string; incluirInactivos?: boolean };

export const listar = (filtros: Filtros) =>
  prisma.categoria.findMany({
    where: {
      activo: filtros.incluirInactivos ? undefined : true,
      nombre: filtros.nombre ? { contains: filtros.nombre } : undefined,
    },
    include: { _count: { select: { productos: true } } },
    orderBy: { id: 'asc' },
  });

export const buscarPorId = (id: number) =>
  prisma.categoria.findUnique({
    where: { id },
    include: { productos: { where: { activo: true } } },
  });

export const crear = (datos: Prisma.CategoriaUncheckedCreateInput) =>
  prisma.categoria.create({ data: datos });

export const actualizar = (id: number, datos: Prisma.CategoriaUncheckedUpdateInput) =>
  prisma.categoria.update({ where: { id }, data: datos });

export const darDeBaja = async (id: number, motivoBaja?: string) => {
  const existente = await prisma.categoria.findUnique({
    where: { id },
    include: { _count: { select: { productos: true } } },
  });
  if (!existente) throw new AppError(404, 'Categoría no encontrada');

  const categoria = await prisma.categoria.update({
    where: { id },
    data: {
      activo: false,
      fechaBaja: new Date(),
      motivoBaja: motivoBaja ?? 'Baja lógica de categoría',
    },
  });

  return { categoria, productosAsociados: existente._count.productos };
};

export const reactivar = (id: number) =>
  prisma.categoria.update({
    where: { id },
    data: { activo: true, fechaBaja: null, motivoBaja: null },
  });

export const estadisticas = () =>
  prisma.categoria.findMany({
    where: { activo: true },
    select: { id: true, nombre: true, _count: { select: { productos: true } } },
    orderBy: { id: 'asc' },
  });