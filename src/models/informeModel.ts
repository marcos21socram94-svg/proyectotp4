import { prisma } from '../config/prisma';

type FilaVenta = {
  pedido: number;
  fecha: Date;
  cliente: string;
  empleado: string;
  unidades: number;
  total: number;
};

type FilaProducto = {
  producto: string;
  categoria: string;
  tipo: string;
  unidades: number;
  recaudado: number;
};

export const ventasPorPedido = async (desde: Date, hasta: Date): Promise<FilaVenta[]> => {
  const filas = await prisma.$queryRaw<FilaVenta[]>`
    SELECT p.id AS pedido,
           p.fecha AS fecha,
           c.nombre_apellido AS cliente,
           e.nombre_apellido AS empleado,
           CAST(SUM(d.cantidad) AS SIGNED) AS unidades,
           CAST(SUM(d.cantidad * d.precio_unitario) AS DOUBLE) AS total
    FROM pedidos p
    JOIN clientes c ON c.id = p.id_cliente
    JOIN empleados e ON e.id = p.id_empleado
    JOIN detalle_pedidos d ON d.id_pedido = p.id
    WHERE p.fecha >= ${desde}
      AND p.fecha <= ${hasta}
      AND p.estado_pedido <> 'CANCELADO'
    GROUP BY p.id, p.fecha, c.nombre_apellido, e.nombre_apellido
    ORDER BY p.fecha DESC`;

  return filas.map((f) => ({
    ...f,
    pedido: Number(f.pedido),
    unidades: Number(f.unidades),
    total: Number(f.total),
  }));
};

export const productosMasVendidos = async (): Promise<FilaProducto[]> => {
  const filas = await prisma.$queryRaw<FilaProducto[]>`
    SELECT pr.nombre AS producto,
           COALESCE(cat.nombre, pr.tipo) AS categoria,
           pr.tipo AS tipo,
           CAST(SUM(d.cantidad) AS SIGNED) AS unidades,
           CAST(SUM(d.cantidad * d.precio_unitario) AS DOUBLE) AS recaudado
    FROM detalle_pedidos d
    JOIN pedidos p ON p.id = d.id_pedido
    JOIN productos pr ON pr.id = d.id_producto
    LEFT JOIN categorias cat ON cat.id = pr.id_categoria
    WHERE p.estado_pedido <> 'CANCELADO'
    GROUP BY pr.id, pr.nombre, cat.nombre, pr.tipo
    ORDER BY unidades DESC
    LIMIT 5`;

  return filas.map((f) => ({
    ...f,
    unidades: Number(f.unidades),
    recaudado: Number(f.recaudado),
  }));
};