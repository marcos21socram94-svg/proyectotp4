/// En pedidoController.ts se implementan los controladores de la entidad Pedido, que reciben
// las peticiones HTTP, invocan a los métodos del modelo y devuelven las respuestas correspondientes.
// Se manejan los errores mediante la clase AppError y se validan los parámetros de entrada con
// funciones auxiliares.

import { Request, Response } from 'express';
import * as modelo from '../models/pedidoModel';
import { RolEmpleado } from '../middlewares/authRol';
import { AppError, fechaOpcional, leerId, numero, texto } from '../utils/helpers';

const proyectarPedidoPorRol = (pedido: any, rol: RolEmpleado) => {
  if (!pedido) return pedido;

  if (rol === 'REPARTIDOR') {
    return {
      id: pedido.id,
      fecha: pedido.fecha,
      estadoPedido: pedido.estadoPedido,
      tipoEntrega: pedido.tipoEntrega,
      domicilioEntrega: pedido.domicilioEntrega,
      puntoRetiro: pedido.puntoRetiro,
      nombreReceptor: pedido.nombreReceptor,
      dniReceptor: pedido.dniReceptor,
      telefonoReceptor: pedido.telefonoReceptor,
      codigoGuia: pedido.codigoGuia,
      estadoEnvio: pedido.estadoEnvio,
      compania: pedido.compania,
      detalles: Array.isArray(pedido.detalles)
        ? pedido.detalles.map((d: any) => ({
            productoId: d.productoId,
            cantidad: d.cantidad,
            producto: d.producto
              ? { id: d.producto.id, sku: d.producto.sku, nombre: d.producto.nombre }
              : undefined,
          }))
        : [],
    };
  }

  if (rol === 'DEPOSITO') {
    return {
      id: pedido.id,
      fecha: pedido.fecha,
      estadoPedido: pedido.estadoPedido,
      tipoEntrega: pedido.tipoEntrega,
      puntoRetiro: pedido.puntoRetiro,
      codigoGuia: pedido.codigoGuia,
      estadoEnvio: pedido.estadoEnvio,
      detalles: pedido.detalles,
    };
  }

  return pedido;
};

export const listar = async (req: Request, res: Response) => {
  const rol = req.rolEmpleado ?? 'ADMIN';
  const lista = await modelo.listar({
    clienteId: numero(req.query.clienteId),
    empleadoId: numero(req.query.empleadoId),
    estadoPedido: texto(req.query.estadoPedido)?.toUpperCase(),
    desde: fechaOpcional(req.query.desde),
    hasta: fechaOpcional(req.query.hasta),
  });
  res.json(lista.map((p) => proyectarPedidoPorRol(p, rol)));
};

export const obtener = async (req: Request, res: Response) => {
  const rol = req.rolEmpleado ?? 'ADMIN';
  const id = leerId(req.params.id);
  const pedido = await modelo.buscarPorId(id);
  if (!pedido) throw new AppError(404, 'Pedido no encontrado');
  res.json(proyectarPedidoPorRol(pedido, rol));
};

export const crear = async (req: Request, res: Response) => {
  const { detalles, ...cabecera } = req.body;
  const nuevo = await modelo.crearTransaccional(cabecera, detalles);
  res.status(201).json({
    status: 'ok',
    mensaje: 'Pedido creado con éxito (stock descontado, precios congelados y snapshot guardado)',
    data: nuevo,
  });
};

export const actualizar = async (req: Request, res: Response) => {
  const id = leerId(req.params.id);
  await modelo.verificarRelaciones(req.body.clienteId, req.body.empleadoId, req.body.companiaId);
  const actualizado = await modelo.actualizar(id, req.body);
  res.json({ status: 'ok', mensaje: 'Pedido actualizado con éxito', data: actualizado });
};

export const cancelar = async (req: Request, res: Response) => {
  const id = leerId(req.params.id);
  const cancelado = await modelo.cancelar(id, texto(req.body?.motivo));
  res.json({
    status: 'ok',
    mensaje: 'Pedido cancelado con éxito: se restituyó el stock y se anuló el comprobante conservando el historial',
    data: cancelado,
  });
};

export const eliminar = async (req: Request, res: Response) => {
  const id = leerId(req.params.id);
  const cancelado = await modelo.eliminar(id);
  res.json({
    status: 'ok',
    mensaje: 'Pedido cancelado con éxito: se conservó el historial y se restituyó el stock',
    data: cancelado,
  });
};

export const estadisticas = async (_req: Request, res: Response) => {
  const [totalPedidos, detalle, pedidosPorCliente] = await modelo.estadisticas();
  res.json({ totalPedidos, detalle, pedidosPorCliente });
};