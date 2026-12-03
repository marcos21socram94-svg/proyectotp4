/// En pedidoModel.ts se implementan los métodos del modelo de la entidad Pedido, que interactúan 
// con la base de datos mediante Prisma. Se definen los tipos de datos y se manejan los errores 
// mediante la clase AppError.
import { Prisma } from '@prisma/client';
import { prisma } from '../config/prisma';
import { AppError } from '../utils/helpers';

type Filtros = {
  clienteId?: number;
  empleadoId?: number;
  estadoPedido?: string;
  desde?: Date;
  hasta?: Date;
};

type DetalleEntrada = {
  productoId: number;
  cantidad: number;
  precioUnitario?: Prisma.Decimal | number | string;
};

const incluir = {
  cliente: {
    select: {
      id: true,
      nombreApellido: true,
      dni: true,
      cuitCuil: true,
      condicionIva: true,
      codigoPostal: true,
    },
  },
  empleado: { select: { id: true, nombreApellido: true, rol: true } },
  compania: { select: { id: true, nombre: true, telefono: true } },
  detalles: {
    include: {
      producto: { select: { id: true, sku: true, nombre: true, stock: true } },
    },
  },
};

export const verificarRelaciones = async (
  clienteId?: number,
  empleadoId?: number,
  companiaId?: number | null
): Promise<void> => {
  if (clienteId !== undefined) {
    const cliente = await prisma.cliente.findUnique({ where: { id: clienteId } });
    if (!cliente) throw new AppError(404, `Cliente ${clienteId} no encontrado`);
    if (!cliente.activo) {
      throw new AppError(400, `El cliente "${cliente.nombreApellido}" está dado de baja`);
    }
  }

  if (empleadoId !== undefined) {
    const empleado = await prisma.empleado.findUnique({ where: { id: empleadoId } });
    if (!empleado) throw new AppError(404, `Empleado ${empleadoId} no encontrado`);
    if (!empleado.activo) {
      throw new AppError(400, `El empleado "${empleado.nombreApellido}" está dado de baja`);
    }
  }

  if (companiaId !== undefined && companiaId !== null) {
    const compania = await prisma.companiaEnvio.findUnique({ where: { id: companiaId } });
    if (!compania) throw new AppError(404, `Compañía de envío ${companiaId} no encontrada`);
    if (!compania.activo) {
      throw new AppError(400, `La compañía de envío "${compania.nombre}" está dada de baja`);
    }
  }
};

export const listar = (filtros: Filtros) =>
  prisma.pedido.findMany({
    where: {
      clienteId: filtros.clienteId,
      empleadoId: filtros.empleadoId,
      estadoPedido: filtros.estadoPedido,
      fecha: { gte: filtros.desde, lte: filtros.hasta },
    },
    include: incluir,
    orderBy: { fecha: 'desc' },
  });

export const buscarPorId = (id: number) =>
  prisma.pedido.findUnique({ where: { id }, include: incluir });

// Transacción atómica: valida entidades y stock, descuenta stock, congela precio y snapshot fiscal
export const crearTransaccional = async (
  cabecera: {
    fecha: Date;
    estadoPedido?: string;
    clienteId: number;
    empleadoId: number;
    companiaId?: number | null;
    tipoEntrega?: string | null;
    domicilioEntrega?: string | null;
    puntoRetiro?: string | null;
    nombreReceptor?: string | null;
    dniReceptor?: string | null;
    telefonoReceptor?: string | null;
    codigoGuia?: string | null;
    estadoEnvio?: string | null;
    tipoComprobante?: string | null;
    numeroComprobante?: string | null;
    cuitCuilFactura?: string | null;
    condicionIvaFactura?: string | null;
    domicilioFiscalSnap?: string | null;
    estadoFactura?: string | null;
    medioPago?: string | null;
    estadoPago?: string | null;
    tarjetaUltimos4?: string | null;
    referenciaPago?: string | null;
  },
  detalles: DetalleEntrada[]
) =>
  prisma.$transaction(async (tx) => {
    const cliente = await tx.cliente.findUnique({ where: { id: cabecera.clienteId } });
    if (!cliente) throw new AppError(404, `Cliente ${cabecera.clienteId} no encontrado`);
    if (!cliente.activo) {
      throw new AppError(400, `El cliente "${cliente.nombreApellido}" está dado de baja`);
    }

    const empleado = await tx.empleado.findUnique({ where: { id: cabecera.empleadoId } });
    if (!empleado) throw new AppError(404, `Empleado ${cabecera.empleadoId} no encontrado`);
    if (!empleado.activo) {
      throw new AppError(400, `El empleado "${empleado.nombreApellido}" está dado de baja`);
    }

    if (cabecera.companiaId !== undefined && cabecera.companiaId !== null) {
      const compania = await tx.companiaEnvio.findUnique({ where: { id: cabecera.companiaId } });
      if (!compania) throw new AppError(404, `Compañía de envío ${cabecera.companiaId} no encontrada`);
      if (!compania.activo) {
        throw new AppError(400, `La compañía de envío "${compania.nombre}" está dada de baja`);
      }
    }

    const detallesPreparados: { productoId: number; cantidad: number; precioUnitario: number }[] = [];
    let totalCalculado = 0;

    for (const d of detalles) {
      const producto = await tx.producto.findUnique({ where: { id: d.productoId } });
      if (!producto) throw new AppError(404, `Producto ${d.productoId} no encontrado`);
      if (!producto.activo) {
        throw new AppError(400, `El producto "${producto.nombre}" está dado de baja`);
      }
      if (producto.stock < d.cantidad) {
        throw new AppError(
          400,
          `Stock insuficiente para "${producto.nombre}" (SKU ${producto.sku}): disponible ${producto.stock}, solicitado ${d.cantidad}`
        );
      }

      const actualizadoStock = await tx.producto.updateMany({
        where: { id: producto.id, stock: { gte: d.cantidad } },
        data: { stock: { decrement: d.cantidad } },
      });
      if (actualizadoStock.count === 0) {
        throw new AppError(400, `Stock insuficiente para "${producto.nombre}" al confirmar el pedido`);
      }

      const precioCongelado =
        d.precioUnitario !== undefined ? Number(d.precioUnitario) : Number(producto.precio);

      totalCalculado += precioCongelado * d.cantidad;
      detallesPreparados.push({
        productoId: producto.id,
        cantidad: d.cantidad,
        precioUnitario: precioCongelado,
      });
    }

    const tipoEntrega = cabecera.tipoEntrega ?? 'DOMICILIO';
    const domicilioDefault =
      tipoEntrega === 'DOMICILIO'
        ? cabecera.domicilioEntrega ??
          (cliente.codigoPostal ? `Domicilio registrado (CP ${cliente.codigoPostal})` : 'Domicilio del cliente')
        : cabecera.domicilioEntrega ?? null;

    const sufijo = Date.now().toString(36).toUpperCase();

    return tx.pedido.create({
      data: {
        fecha: cabecera.fecha,
        estadoPedido: cabecera.estadoPedido ?? 'CONFIRMADO',
        clienteId: cliente.id,
        companiaId: cabecera.companiaId ?? null,
        empleadoId: empleado.id,
        tipoEntrega,
        domicilioEntrega: domicilioDefault,
        puntoRetiro: tipoEntrega === 'PUNTO_RETIRO' ? cabecera.puntoRetiro ?? 'Sucursal Central' : cabecera.puntoRetiro ?? null,
        nombreReceptor: cabecera.nombreReceptor ?? cliente.nombreApellido,
        dniReceptor: cabecera.dniReceptor ?? cliente.dni,
        telefonoReceptor: cabecera.telefonoReceptor ?? cliente.telefono,
        codigoGuia: cabecera.codigoGuia ?? `GUIA-${sufijo}`,
        estadoEnvio: cabecera.estadoEnvio ?? 'PENDIENTE',
        tipoComprobante: cabecera.tipoComprobante ?? 'FACTURA_B',
        numeroComprobante: cabecera.numeroComprobante ?? `0001-${sufijo}`,
        cuitCuilFactura: cabecera.cuitCuilFactura ?? cliente.cuitCuil ?? null,
        condicionIvaFactura: cabecera.condicionIvaFactura ?? cliente.condicionIva ?? 'Consumidor Final',
        domicilioFiscalSnap:
          cabecera.domicilioFiscalSnap ??
          `${cliente.nombreApellido} (DNI ${cliente.dni}, CP ${cliente.codigoPostal ?? 'N/A'})`,
        totalFacturaSnap: totalCalculado,
        estadoFactura: cabecera.estadoFactura ?? 'EMITIDA',
        medioPago: cabecera.medioPago ?? 'EFECTIVO',
        estadoPago: cabecera.estadoPago ?? 'APROBADO',
        tarjetaUltimos4: cabecera.tarjetaUltimos4 ?? cliente.tarjetaUltimos4 ?? null,
        referenciaPago: cabecera.referenciaPago ?? cliente.tarjetaTokenRef ?? `PAG-${sufijo}`,
        detalles: { create: detallesPreparados },
      },
      include: incluir,
    });
  });

// Cancelación transaccional: restituye el stock y anula el comprobante sin borrar historial
export const cancelar = async (id: number, _motivo?: string) =>
  prisma.$transaction(async (tx) => {
    const pedido = await tx.pedido.findUnique({
      where: { id },
      include: { detalles: true },
    });
    if (!pedido) throw new AppError(404, 'Pedido no encontrado');
    if (pedido.estadoPedido === 'CANCELADO') {
      throw new AppError(400, 'El pedido ya se encuentra cancelado');
    }

    for (const det of pedido.detalles) {
      await tx.producto.update({
        where: { id: det.productoId },
        data: { stock: { increment: det.cantidad } },
      });
    }

    return tx.pedido.update({
      where: { id },
      data: {
        estadoPedido: 'CANCELADO',
        estadoEnvio: pedido.estadoEnvio === 'ENTREGADO' ? pedido.estadoEnvio : 'CANCELADO',
        estadoFactura: 'ANULADA',
        estadoPago: pedido.estadoPago === 'APROBADO' ? 'REEMBOLSADO' : pedido.estadoPago,
      },
      include: incluir,
    });
  });

export const actualizar = async (id: number, datos: Prisma.PedidoUncheckedUpdateInput) => {
  const existente = await prisma.pedido.findUnique({ where: { id } });
  if (!existente) throw new AppError(404, 'Pedido no encontrado');
  if (existente.estadoPedido === 'CANCELADO') {
    throw new AppError(400, 'No se puede modificar un pedido cancelado');
  }

  return prisma.pedido.update({ where: { id }, data: datos, include: incluir });
};

// Conserva el historial ante cancelación; si se llama DELETE se cancela reponiendo stock
export const eliminar = (id: number) => cancelar(id, 'Cancelación solicitada por DELETE');

export const estadisticas = () =>
  prisma.$transaction([
    prisma.pedido.count({ where: { estadoPedido: { not: 'CANCELADO' } } }),
    prisma.detallePedido.aggregate({
      where: { pedido: { estadoPedido: { not: 'CANCELADO' } } },
      _sum: { cantidad: true },
      _avg: { precioUnitario: true },
      _count: { _all: true },
    }),
    prisma.pedido.groupBy({
      by: ['clienteId'],
      where: { estadoPedido: { not: 'CANCELADO' } },
      _count: { _all: true },
      orderBy: { clienteId: 'asc' },
    }),
  ]);