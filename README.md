# Distribuidora Backend — API REST (Node.js, Express, TypeScript, Prisma y MySQL)

Backend desarrollado para la gestión operativa y comercial de una distribuidora (**TP4 — Programación Backend**, Tecnicatura Superior en Desarrollo de Software Full Stack — IPAP Río Negro).

## Stack Tecnológico

* **Runtime y lenguaje:** Node.js + TypeScript (`npm run build`, `npm run dev`, `npm start`)
* **Framework HTTP:** Express.js
* **ORM y base de datos:** Prisma ORM sobre MySQL (gestionado localmente con XAMPP)
* **Pruebas de endpoints:** Postman

## Arquitectura y Modelo de Datos

La base de datos está modelada en `prisma/schema.prisma` con 8 entidades principales y relaciones con integridad referencial (`onDelete: Restrict` en vínculos históricos):

1. **`Categoria` (`categorias`):** clasificación de productos con alta, edición, baja lógica y reactivación.
2. **`Proveedor` (`proveedores`):** datos del proveedor, rubros asociados, baja lógica con motivo/fecha y reactivación.
3. **`Producto` (`productos`):** código `sku` único y normalizado en mayúsculas, `precio`, `stock`, `fechaVencimiento`, vinculación a `Categoria` y `Proveedor`, reasignación de proveedor conservando precios históricos de pedidos, ajuste masivo de precios con `$executeRaw` y baja lógica.
4. **`Cliente` (`clientes`):** validación de mayoría de edad ($\ge 18$ años por calendario en UTC), unicidad de `dni` (con aviso de recuperación si el registro está inactivo), código postal, baja lógica y reactivación.
5. **`Empleado` (`empleados`):** validación de mayoría de edad ($\ge 18$ años por calendario en UTC), `dni` único, `rol` (`ADMIN`, `VENDEDOR`, `REPARTIDOR`, `DEPOSITO`), baja lógica y reactivación.
6. **`CompaniaEnvio` (`companias_envio`):** empresas de transporte/logística, código postal, baja lógica y reactivación.
7. **`Pedido` (`pedidos`):** cabecera de operación con estado (`CONFIRMADO`, `PREPARACION`, `ENVIADO`, `ENTREGADO`, `CANCELADO`), logística de entrega/receptor/guía, snapshot de facturación (`tipoComprobante`, `numeroComprobante`, `cuitCuilFactura`, `condicionIvaFactura`, `domicilioFiscalSnap`, `totalFacturaSnap`, `estadoFactura`) y datos de pago (`medioPago`, `estadoPago`, `tarjetaUltimos4`, `referenciaPago`).
8. **`DetallePedido` (`detalle_pedidos`):** renglones por pedido con restricción única compuesta `@@unique([pedidoId, productoId])`, `cantidad` y `precioUnitario` congelado al momento de la venta.

## Reglas de Negocio Clave

* **Mayoría de edad ($\ge 18$ años):** se valida al registrar (`POST`) o modificar fecha de nacimiento (`PUT`) en clientes y empleados mediante cálculo exacto por calendario en UTC; no se recalcula en cada compra.
* **Sanitización de tarjetas:** los datos de tarjeta (`numero`, `cvv`, `titular`, `vencimiento`, `tipo`) se validan en memoria al ingresar; se descartan `numero` completo y `cvv` antes de persistir, conservando únicamente `tarjetaUltimos4` y una referencia tokenizada (`tarjetaTokenRef`).
* **Baja lógica y reactivación:** entidades como clientes, empleados, compañías, categorías, proveedores y productos utilizan `activo`, `fechaBaja` y `motivoBaja` para preservar la integridad histórica.
* **Transacciones atómicas en pedidos (`POST /api/pedidos`):** dentro de `prisma.$transaction`, verifica que cliente, empleado, compañía (si aplica) y productos estén activos, valida stock disponible, descuenta stock, congela `precioUnitario` y arma el snapshot fiscal y de pago. Si falta stock o falla cualquier paso, hace `rollback` completo.
* **Cancelación con restitución (`PATCH /api/pedidos/:id/cancelar`):** marca el pedido como `CANCELADO`, anula el comprobante (`estadoFactura: "ANULADA"`), actualiza estado de envío/pago según corresponda y devuelve las unidades al `stock` de cada producto sin borrar el historial.
* **Control y proyección por rol (`src/middlewares/authRol.ts`):** soporta cabecera `x-rol-empleado` (`ADMIN`, `VENDEDOR`, `REPARTIDOR`, `DEPOSITO`) o `x-empleado-id` (por defecto `ADMIN` si no se envía). Restringe operaciones sensibles y proyecta solo los campos correspondientes a cada rol al consultar pedidos.
* **Informes SQL (`GET /api/informes/ventas`):** utiliza `prisma.$queryRaw` con `JOIN` a `categorias` y excluye pedidos en estado `CANCELADO`.

## Puesta en Marcha Local

1. Iniciar **MySQL** desde XAMPP.
2. Configurar `.env` con `DATABASE_URL` apuntando a la base MySQL local.
3. Instalar dependencias y preparar base de datos:
   ```bash
   npm install
   npx prisma db push
   npx prisma db seed

   compilar y ejecutar el servidor 
   npm run build
   npm run dev
   npm start

   
   Endpoints Principales

Salud: GET /api/health

Categorías: GET /api/categorias, POST /api/categorias, PUT /api/categorias/:id, DELETE /api/categorias/:id, PATCH /api/categorias/:id/reactivar

Proveedores: GET /api/proveedores, POST /api/proveedores, PUT /api/proveedores/:id, DELETE /api/proveedores/:id, PATCH /api/proveedores/:id/reactivar

Productos: GET /api/productos, GET /api/productos/:id, POST /api/productos, PUT /api/productos/:id, PATCH /api/productos/ajustar-precios, DELETE /api/productos/:id, PATCH /api/productos/:id/reactivar

Clientes: GET /api/clientes, POST /api/clientes, PUT /api/clientes/:id, DELETE /api/clientes/:id, PATCH /api/clientes/:id/reactivar

Empleados: GET /api/empleados, POST /api/empleados, PUT /api/empleados/:id, DELETE /api/empleados/:id, PATCH /api/empleados/:id/reactivar

Compañías de envío: GET /api/envios, POST /api/envios, PUT /api/envios/:id, DELETE /api/envios/:id, PATCH /api/envios/:id/reactivar

Pedidos: GET /api/pedidos, GET /api/pedidos/estadisticas, GET /api/pedidos/:id, POST /api/pedidos, PUT /api/pedidos/:id, PATCH /api/pedidos/:id/cancelar, DELETE /api/pedidos/:id

Informes: GET /api/informes/ventas?desde=YYYY-MM-DD&hasta=YYYY-MM-DD