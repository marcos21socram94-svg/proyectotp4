import { Prisma } from '@prisma/client';
import { prisma } from '../config/prisma';
import { AppError } from '../utils/helpers';

type Filtros = {
  nombre?: string;
  sku?: string;
  categoriaId?: number;
  proveedorId?: number;
  incluirInactivos?: boolean;
};

const validarReferenciasActivas = async (categoriaId?: number | null, proveedorId?: number | null) => {
  if (categoriaId !== undefined && categoriaId !== null) {
    const categoria = await prisma.categoria.findUnique({ where: { id: categoriaId } });
    if (!categoria) throw new AppError(404, `Categoría ${categoriaId} no encontrada`);
    if (!categoria.activo) {
      throw new AppError(400, `La categoría "${categoria.nombre}" está dada de baja`);
    }
    return categoria;
  }

  if (proveedorId !== undefined && proveedorId !== null) {
    const proveedor = await prisma.proveedor.findUnique({ where: { id: proveedorId } });
    if (!proveedor) throw new AppError(404, `Proveedor ${proveedorId} no encontrado`);
    if (!proveedor.activo) {
      throw new AppError(400, `El proveedor "${proveedor.nombre}" está dado de baja`);
    }
  }
  return null;
};

export const listar = (filtros: Filtros) =>
  prisma.producto.findMany({
    where: {
      activo: filtros.incluirInactivos ? undefined : true,
      nombre: filtros.nombre ? { contains: filtros.nombre } : undefined,
      sku: filtros.sku ? { contains: filtros.sku } : undefined,
      categoriaId: filtros.categoriaId,
      proveedorId: filtros.proveedorId,
    },
    include: {
      categoria: { select: { id: true, nombre: true, activo: true } },
      proveedor: {
        select: {
          id: true,
          nombre: true,
          rubroPrincipal: true,
          esPrincipalRubro: true,
          activo: true,
        },
      },
    },
    orderBy: { id: 'asc' },
  });

export const buscarPorId = (id: number) =>
  prisma.producto.findUnique({
    where: { id },
    include: {
      categoria: true,
      proveedor: true,
      _count: { select: { detalles: true } },
    },
  });

export const crear = async (datos: Prisma.ProductoUncheckedCreateInput) => {
  const categoria = await validarReferenciasActivas(datos.categoriaId, null);
  await validarReferenciasActivas(null, datos.proveedorId);

  return prisma.producto.create({
    data: {
      ...datos,
      sku: datos.sku.trim().toUpperCase(),
      tipo: datos.tipo ?? categoria?.nombre ?? 'General',
      vencimiento: new Date(datos.vencimiento),
    },
    include: {
      categoria: { select: { id: true, nombre: true } },
      proveedor: { select: { id: true, nombre: true } },
    },
  });
};

export const actualizar = async (id: number, datos: Prisma.ProductoUncheckedUpdateInput) => {
  const existente = await prisma.producto.findUnique({ where: { id } });
  if (!existente) throw new AppError(404, 'Producto no encontrado');

  let nombreCategoria: string | undefined;
  if (typeof datos.categoriaId === 'number') {
    const categoria = await validarReferenciasActivas(datos.categoriaId, null);
    nombreCategoria = categoria?.nombre;
  }
  if (typeof datos.proveedorId === 'number') {
    await validarReferenciasActivas(null, datos.proveedorId);
  }

  return prisma.producto.update({
    where: { id },
    data: {
      ...datos,
      sku: typeof datos.sku === 'string' ? datos.sku.trim().toUpperCase() : undefined,
      tipo: typeof datos.tipo === 'string' ? datos.tipo : nombreCategoria,
      vencimiento: datos.vencimiento ? new Date(datos.vencimiento as string | Date) : undefined,
    },
    include: {
      categoria: { select: { id: true, nombre: true } },
      proveedor: { select: { id: true, nombre: true } },
    },
  });
};

// Reasigna proveedor ante faltantes sin alterar los precios históricos congelados en detalle_pedidos
export const cambiarProveedor = async (id: number, proveedorId: number, precioNuevo?: number) => {
  const producto = await prisma.producto.findUnique({
    where: { id },
    include: {
      proveedor: { select: { id: true, nombre: true } },
      _count: { select: { detalles: true } },
    },
  });
  if (!producto) throw new AppError(404, 'Producto no encontrado');

  const nuevoProveedor = await prisma.proveedor.findUnique({ where: { id: proveedorId } });
  if (!nuevoProveedor) throw new AppError(404, `Proveedor ${proveedorId} no encontrado`);
  if (!nuevoProveedor.activo) {
    throw new AppError(400, `El proveedor "${nuevoProveedor.nombre}" está dado de baja`);
  }

  const actualizado = await prisma.producto.update({
    where: { id },
    data: {
      proveedorId,
      precio: precioNuevo !== undefined ? precioNuevo : undefined,
    },
    include: {
      categoria: { select: { id: true, nombre: true } },
      proveedor: {
        select: { id: true, nombre: true, rubroPrincipal: true, esPrincipalRubro: true },
      },
    },
  });

  return {
    producto: actualizado,
    proveedorAnterior: producto.proveedor?.nombre ?? 'Sin proveedor',
    detallesHistoricosPreservados: producto._count.detalles,
  };
};

export const darDeBaja = async (id: number, motivoBaja?: string) => {
  const existente = await prisma.producto.findUnique({
    where: { id },
    include: { _count: { select: { detalles: true } } },
  });
  if (!existente) throw new AppError(404, 'Producto no encontrado');

  const producto = await prisma.producto.update({
    where: { id },
    data: {
      activo: false,
      fechaBaja: new Date(),
      motivoBaja: motivoBaja ?? 'Baja lógica de producto',
    },
  });

  return { producto, pedidosAsociados: existente._count.detalles };
};

export const reactivar = (id: number) =>
  prisma.producto.update({
    where: { id },
    data: { activo: true, fechaBaja: null, motivoBaja: null },
  });

// SQL puro con $executeRaw: actualiza precios solo en productos activos (opcionalmente por categoría)
export const ajustarPrecios = async (porcentaje: number, categoriaId?: number) => {
  const factor = 1 + porcentaje / 100;
  if (factor <= 0) {
    throw new AppError(400, 'El porcentaje no puede dejar el precio en 0 o negativo');
  }

  if (categoriaId !== undefined) {
    return prisma.$executeRaw`
      UPDATE productos
      SET precio = ROUND(precio * ${factor}, 2)
      WHERE activo = 1 AND id_categoria = ${categoriaId}
    `;
  }

  return prisma.$executeRaw`
    UPDATE productos
    SET precio = ROUND(precio * ${factor}, 2)
    WHERE activo = 1
  `;
};

export const estadisticas = () =>
  prisma.producto.aggregate({
    where: { activo: true },
    _count: { id: true },
    _avg: { precio: true },
    _min: { precio: true },
    _max: { precio: true },
    _sum: { stock: true },
  });