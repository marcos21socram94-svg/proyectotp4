# **Distribuidora Backend — API REST (Node.js, Express, TypeScript, Prisma y MySQL)**

Backend desarrollado para la gestión operativa y comercial de una distribuidora (**TP4 — Programación Backend**, Tecnicatura Superior en Desarrollo de Software Full Stack — IPAP Río Negro).

# **Stack Tecnológico**

* **Runtime y lenguaje:** Node.js \+ TypeScript (`npm run build`, `npm run dev`, `npm start`)  
* **Framework HTTP:** Express.js 5  
* **ORM y base de datos:** Prisma ORM sobre MySQL (gestionado localmente con XAMPP)  
* **Pruebas de endpoints:** Postman (`postman_collection.json`)

# **Arquitectura y Modelo de Datos**

La base de datos está modelada en `prisma/schema.prisma` (y replicada en database.sql) con 8 entidades principales y relaciones con integridad referencial (onDelete: Restrict en vínculos históricos):

1. **`Categoria` (`categorias`):** clasificación de productos con alta, edición, baja lógica y reactivación.  
2. **`Proveedor` (`proveedores`):** datos del proveedor, rubro principal (`rubroPrincipal`, `esPrincipalRubro`), CUIT único, código postal, baja lógica con motivo/fecha y reactivación.  
3. **`Producto` (`productos`):** código `sku` único y normalizado en mayúsculas, `tipo`, `nombre`, `precio`, `stock`, `vencimiento`, vinculación a `Categoria` y `Proveedor`, reasignación de proveedor preservando precios históricos de pedidos (`PATCH /api/productos/:id/proveedor`), ajuste masivo de precios con `$executeRaw` (`POST /api/productos/ajustar-precios`) y baja lógica.  
4. **`Cliente` (`clientes`):** validación de mayoría de edad (\>= 18 años por calendario), unicidad de `dni` (con aviso de recuperación si la cuenta está inactiva) y `nombreUsuario`, código postal, datos fiscales, sanitización de tarjeta, baja lógica y reactivación.  
5. **`Empleado` (`empleados`):** validación de mayoría de edad (\>= 18 años por calendario), `dni` único, `rol` (`ADMIN`, `VENDEDOR`, `REPARTIDOR`, `DEPOSITO`), baja lógica y reactivación.  
6. **`CompaniaEnvio` (`companias_envio`):** empresas de logística/transporte, código postal, baja lógica y reactivación.  
7. **`Pedido` (`pedidos`):** cabecera de operación con estado (`CONFIRMADO`, `PREPARACION`, `ENVIADO`, `ENTREGADO`, `CANCELADO`), logística de entrega/receptor/guía, snapshot de facturación (`tipoComprobante`, `numeroComprobante`, `cuitCuilFactura`, `condicionIvaFactura`, `domicilioFiscalSnap`, `totalFacturaSnap`, `estadoFactura`) y datos de pago (`medioPago`, `estadoPago`, `tarjetaUltimos4`, `referenciaPago`).  
8. **`DetallePedido` (`detalle_pedidos`):** renglones por pedido con restricción única compuesta `@@unique([pedidoId, productoId])`, `cantidad` y `precioUnitario` congelado al momento de la venta.

# **Reglas de Negocio Clave**

* **Mayoría de edad (\>= 18 años):** se valida al registrar (`POST`) o editar fecha de nacimiento (`PUT`) en clientes y empleados; no se recalcula en cada compra.  
* **Sanitización de tarjetas:** los datos de tarjeta (`numero`, `cvv`, `titular`, `vencimiento`, `tipo`) se validan en memoria al ingresar; se descartan el número completo y el CVV antes de persistir, conservando únicamente `tarjetaUltimos4` y una referencia tokenizada (`tarjetaTokenRef`).  
* **Baja lógica y reactivación:** categorías, proveedores, productos, clientes, empleados y compañías utilizan `activo`, `fechaBaja` y `motivoBaja` para preservar la integridad histórica.  
* **Transacciones atómicas en pedidos (`POST /api/pedidos`):** dentro de `prisma.$transaction`, verifica que cliente, empleado, compañía (si aplica) y productos estén activos, controla stock disponible, descuenta stock, congela `precioUnitario` y guarda el snapshot fiscal y de pago. Ante cualquier falla o falta de stock ejecuta `rollback` completo.  
* **Cancelación con restitución (`PATCH /api/pedidos/:id/cancelar`):** pasa el pedido a `CANCELADO`, anula el comprobante (`estadoFactura: "ANULADA"`), actualiza envío/pago y restituye las unidades al `stock` de cada producto sin borrar historial.  
* **Control y proyección por rol (`src/middlewares/authRol.ts`):** acepta las cabeceras `x-rol-empleado` (`ADMIN`, `VENDEDOR`, `REPARTIDOR`, `DEPOSITO`) o `x-empleado-id` (por defecto `ADMIN` si no se envía). Restringe operaciones sensibles (`403`) y proyecta solo los campos permitidos según el rol al consultar pedidos.  
* **Informes SQL (`GET /api/informes/ventas`):** utiliza `prisma.$queryRaw` con `LEFT JOIN` a `categorias` y excluye pedidos cancelados.

# **Puesta en Marcha Local**

1. Iniciar **MySQL** desde XAMPP.  
2. Copiar `.env.example` a `.env` y configurar `DATABASE_URL` apuntando a la base MySQL local.  
3. Instalar dependencias, sincronizar el esquema y cargar datos de prueba:  
   * `npm install`  
   * `npm run db:setup` (equivalente a `npx prisma db push` y `npx prisma db seed`)  
4. Compilar y levantar el servidor:  
   * `npm run build`  
   * `npm run dev` (o `npm start` para la versión compilada en `dist/`)  
5. Verificar funcionamiento en `GET http://localhost:3000/` (`200 OK`).

# **Endpoints Principales**

| Módulo | Método | Ruta | Descripción |
| :---- | :---- | :---- | :---- |
| **General** | GET | `/` | Estado general del servidor |
| **Categorías** | GET | `/api/categorias` | Listar todas las categorías |
|  | POST | `/api/categorias` | Crear una nueva categoría |
|  | GET | `/api/categorias/:id` | Obtener categoría por ID |
|  | PUT | `/api/categorias/:id` | Actualizar categoría por ID |
|  | DELETE | `/api/categorias/:id` | Baja lógica de categoría |
|  | PATCH | `/api/categorias/:id/reactivar` | Reactivar categoría inactiva |
| **Proveedores** | GET | `/api/proveedores` | Listar todos los proveedores |
|  | POST | `/api/proveedores` | Crear un nuevo proveedor |
|  | GET | `/api/proveedores/:id` | Obtener proveedor por ID |
|  | PUT | `/api/proveedores/:id` | Actualizar proveedor por ID |
|  | DELETE | `/api/proveedores/:id` | Baja lógica de proveedor |
|  | PATCH | `/api/proveedores/:id/reactivar` | Reactivar proveedor inactivo |
| **Productos** | GET | `/api/productos` | Listar todos los productos |
|  | POST | `/api/productos` | Crear un nuevo producto |
|  | POST | `/api/productos/ajustar-precios` | Ajuste masivo de precios por porcentaje |
|  | GET | `/api/productos/:id` | Obtener producto por ID |
|  | PUT | `/api/productos/:id` | Actualizar producto por ID |
|  | DELETE | `/api/productos/:id` | Baja lógica de producto |
|  | PATCH | `/api/productos/:id/reactivar` | Reactivar producto inactivo |
|  | PATCH | `/api/productos/:id/proveedor` | Reasignar proveedor de un producto |
| **Clientes** | GET | `/api/clientes` | Listar todos los clientes |
|  | POST | `/api/clientes` | Crear un nuevo cliente (valida \>= 18 años) |
|  | GET | `/api/clientes/:id` | Obtener cliente por ID |
|  | PUT | `/api/clientes/:id` | Actualizar cliente por ID |
|  | DELETE | `/api/clientes/:id` | Baja lógica de cliente |
|  | PATCH | `/api/clientes/:id/reactivar` | Reactivar cliente inactivo |
| **Empleados** | GET | `/api/empleados` | Listar todos los empleados |
|  | POST | `/api/empleados` | Crear un nuevo empleado (valida \>= 18 años) |
|  | GET | `/api/empleados/:id` | Obtener empleado por ID |
|  | PUT | `/api/empleados/:id` | Actualizar empleado por ID |
|  | DELETE | `/api/empleados/:id` | Baja lógica de empleado |
|  | PATCH | `/api/empleados/:id/reactivar` | Reactivar empleado inactivo |
| **Compañías de Envío** | GET | `/api/companias-envio` | Listar todas las compañías de envío |
|  | POST | `/api/companias-envio` | Crear una nueva compañía de envío |
|  | GET | `/api/companias-envio/:id` | Obtener compañía de envío por ID |
|  | PUT | `/api/companias-envio/:id` | Actualizar compañía de envío por ID |
|  | DELETE | `/api/companias-envio/:id` | Baja lógica de compañía de envío |
|  | PATCH | `/api/companias-envio/:id/reactivar` | Reactivar compañía de envío inactiva |
| **Pedidos** | GET | `/api/pedidos` | Listar pedidos (con proyección según rol) |
|  | POST | `/api/pedidos` | Crear pedido (transacción atómica y descuento de stock) |
|  | GET | `/api/pedidos/:id` | Obtener pedido por ID (filtrado por rol) |
|  | PATCH | `/api/pedidos/:id/estado` | Actualizar estado del pedido |
|  | PATCH | `/api/pedidos/:id/cancelar` | Cancelar pedido y restituir stock |
| **Informes SQL** | GET | `/api/informes/ventas` | Informe consolidado de ventas por categoría y producto |

