-- =====================================================================
-- database.sql - Recrea la base de datos de la distribuidora (MySQL)
-- Se puede importar completo desde phpMyAdmin (XAMPP) o con:
--   mysql -u root < database.sql
-- Equivalente exacto a prisma/schema.prisma y prisma/seed.ts (8 tablas).
-- =====================================================================

CREATE DATABASE IF NOT EXISTS distribuidora_db
  CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE distribuidora_db;

SET FOREIGN_KEY_CHECKS = 0;
DROP TABLE IF EXISTS detalle_pedidos;
DROP TABLE IF EXISTS pedidos;
DROP TABLE IF EXISTS productos;
DROP TABLE IF EXISTS categorias;
DROP TABLE IF EXISTS proveedores;
DROP TABLE IF EXISTS clientes;
DROP TABLE IF EXISTS empleados;
DROP TABLE IF EXISTS companias_envio;
SET FOREIGN_KEY_CHECKS = 1;

-- ---------------------------------------------------------------------
-- TABLAS
-- ---------------------------------------------------------------------

CREATE TABLE categorias (
  id          INT NOT NULL AUTO_INCREMENT,
  nombre      VARCHAR(50) NOT NULL,
  activo      TINYINT(1) NOT NULL DEFAULT 1,
  fecha_baja  DATETIME NULL,
  motivo_baja VARCHAR(120) NULL,
  PRIMARY KEY (id),
  UNIQUE INDEX categorias_nombre_key (nombre)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE proveedores (
  id                 INT NOT NULL AUTO_INCREMENT,
  nombre             VARCHAR(40) NOT NULL,
  telefono           VARCHAR(20) NOT NULL,
  correo             VARCHAR(50) NOT NULL,
  rubro_principal    VARCHAR(50) NULL,
  es_principal_rubro TINYINT(1) NOT NULL DEFAULT 0,
  cuit               VARCHAR(15) NULL,
  codigo_postal      VARCHAR(10) NULL,
  activo             TINYINT(1) NOT NULL DEFAULT 1,
  fecha_baja         DATETIME NULL,
  motivo_baja        VARCHAR(120) NULL,
  PRIMARY KEY (id),
  UNIQUE INDEX proveedores_cuit_key (cuit),
  INDEX proveedores_rubro_principal_idx (rubro_principal)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE productos (
  id           INT NOT NULL AUTO_INCREMENT,
  sku          VARCHAR(40) NOT NULL,
  tipo         VARCHAR(30) NOT NULL,
  nombre       VARCHAR(80) NOT NULL,
  precio       DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  stock        INT NOT NULL DEFAULT 0,
  vencimiento  DATE NOT NULL,
  activo       TINYINT(1) NOT NULL DEFAULT 1,
  fecha_baja   DATETIME NULL,
  motivo_baja  VARCHAR(120) NULL,
  id_categoria INT NULL,
  id_proveedor INT NULL,
  PRIMARY KEY (id),
  UNIQUE INDEX productos_sku_key (sku),
  INDEX productos_id_categoria_idx (id_categoria),
  INDEX productos_id_proveedor_idx (id_proveedor),
  CONSTRAINT productos_id_categoria_fkey FOREIGN KEY (id_categoria)
    REFERENCES categorias (id) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT productos_id_proveedor_fkey FOREIGN KEY (id_proveedor)
    REFERENCES proveedores (id) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE clientes (
  id                  INT NOT NULL AUTO_INCREMENT,
  nombre_apellido     VARCHAR(50) NOT NULL,
  nombre_usuario      VARCHAR(40) NULL,
  fecha_nacimiento    DATE NOT NULL,
  telefono            VARCHAR(20) NOT NULL,
  dni                 VARCHAR(20) NOT NULL,
  correo              VARCHAR(50) NOT NULL,
  codigo_postal       VARCHAR(10) NULL,
  cuit_cuil           VARCHAR(15) NULL,
  condicion_iva       VARCHAR(30) NULL,
  tarjeta_titular     VARCHAR(60) NULL,
  tarjeta_ultimos4    VARCHAR(4) NULL,
  tarjeta_vencimiento VARCHAR(7) NULL,
  tarjeta_tipo        VARCHAR(15) NULL,
  tarjeta_token_ref   VARCHAR(60) NULL,
  activo              TINYINT(1) NOT NULL DEFAULT 1,
  fecha_baja          DATETIME NULL,
  motivo_baja         VARCHAR(120) NULL,
  PRIMARY KEY (id),
  UNIQUE INDEX clientes_nombre_usuario_key (nombre_usuario),
  UNIQUE INDEX clientes_dni_key (dni)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE empleados (
  id               INT NOT NULL AUTO_INCREMENT,
  dni              VARCHAR(20) NOT NULL,
  fecha_nacimiento DATE NOT NULL,
  nombre_apellido  VARCHAR(50) NOT NULL,
  correo           VARCHAR(50) NOT NULL,
  telefono         VARCHAR(20) NOT NULL,
  codigo_postal    VARCHAR(10) NULL,
  obra_social      VARCHAR(30) NOT NULL,
  rol              VARCHAR(20) NOT NULL DEFAULT 'VENDEDOR',
  activo           TINYINT(1) NOT NULL DEFAULT 1,
  fecha_baja       DATETIME NULL,
  motivo_baja      VARCHAR(120) NULL,
  PRIMARY KEY (id),
  UNIQUE INDEX empleados_dni_key (dni)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE companias_envio (
  id            INT NOT NULL AUTO_INCREMENT,
  nombre        VARCHAR(50) NOT NULL,
  correo        VARCHAR(50) NOT NULL,
  telefono      VARCHAR(20) NOT NULL,
  codigo_postal VARCHAR(10) NULL,
  activo        TINYINT(1) NOT NULL DEFAULT 1,
  fecha_baja    DATETIME NULL,
  motivo_baja   VARCHAR(120) NULL,
  PRIMARY KEY (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE pedidos (
  id                    INT NOT NULL AUTO_INCREMENT,
  fecha                 DATE NOT NULL,
  estado_pedido         VARCHAR(20) NOT NULL DEFAULT 'CONFIRMADO',
  id_cliente            INT NOT NULL,
  id_compania           INT NULL,
  id_empleado           INT NOT NULL,
  tipo_entrega          VARCHAR(20) NULL,
  domicilio_entrega     VARCHAR(120) NULL,
  punto_retiro          VARCHAR(80) NULL,
  nombre_receptor       VARCHAR(60) NULL,
  dni_receptor          VARCHAR(20) NULL,
  telefono_receptor     VARCHAR(20) NULL,
  codigo_guia           VARCHAR(40) NULL,
  estado_envio          VARCHAR(20) NULL,
  tipo_comprobante      VARCHAR(20) NULL,
  numero_comprobante    VARCHAR(30) NULL,
  cuit_cuil_factura     VARCHAR(15) NULL,
  condicion_iva_factura VARCHAR(30) NULL,
  domicilio_fiscal_snap VARCHAR(120) NULL,
  total_factura_snap    DECIMAL(12,2) NULL,
  estado_factura        VARCHAR(20) NULL,
  medio_pago            VARCHAR(25) NULL,
  estado_pago           VARCHAR(20) NULL,
  tarjeta_ultimos4      VARCHAR(4) NULL,
  referencia_pago       VARCHAR(60) NULL,
  PRIMARY KEY (id),
  UNIQUE INDEX pedidos_codigo_guia_key (codigo_guia),
  UNIQUE INDEX pedidos_numero_comprobante_key (numero_comprobante),
  INDEX pedidos_id_cliente_idx (id_cliente),
  INDEX pedidos_id_compania_idx (id_compania),
  INDEX pedidos_id_empleado_idx (id_empleado),
  CONSTRAINT pedidos_id_cliente_fkey FOREIGN KEY (id_cliente)
    REFERENCES clientes (id) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT pedidos_id_compania_fkey FOREIGN KEY (id_compania)
    REFERENCES companias_envio (id) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT pedidos_id_empleado_fkey FOREIGN KEY (id_empleado)
    REFERENCES empleados (id) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE detalle_pedidos (
  id              INT NOT NULL AUTO_INCREMENT,
  id_pedido       INT NOT NULL,
  id_producto     INT NOT NULL,
  cantidad        INT NOT NULL,
  precio_unitario DECIMAL(10,2) NOT NULL,
  PRIMARY KEY (id),
  UNIQUE INDEX detalle_pedidos_id_pedido_id_producto_key (id_pedido, id_producto),
  INDEX detalle_pedidos_id_pedido_idx (id_pedido),
  INDEX detalle_pedidos_id_producto_idx (id_producto),
  CONSTRAINT detalle_pedidos_id_pedido_fkey FOREIGN KEY (id_pedido)
    REFERENCES pedidos (id) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT detalle_pedidos_id_producto_fkey FOREIGN KEY (id_producto)
    REFERENCES productos (id) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- DATOS DE PRUEBA (equivalentes a prisma/seed.ts)
-- ---------------------------------------------------------------------

INSERT INTO categorias (id, nombre, activo) VALUES
(1, 'Alimenticio', 1),
(2, 'Bebida', 1);

INSERT INTO proveedores (id, nombre, telefono, correo, rubro_principal, es_principal_rubro, cuit, codigo_postal, activo) VALUES
(1, 'Alimentos del Sur',       '2984001122', 'ventas@alimentosdelsur.com',    'Fideos Secos', 1, '30711111119', '8430', 1),
(2, 'Bebidas Patagonia',       '2984003344', 'contacto@bebidaspatagonia.com', 'Bebidas',      1, '30722222229', '8400', 1),
(3, 'Pastas y Granos Andinos', '2984005566', 'compras@pastasandinas.com',     'Fideos Secos', 0, '30733333339', '8430', 1);

INSERT INTO productos (id, sku, tipo, nombre, precio, stock, vencimiento, id_categoria, id_proveedor, activo) VALUES
(1, 'SKU-FID-500', 'Alimenticio', 'Fideos Tallarín 500g', 1200.00, 200, '2027-03-15', 1, 1, 1),
(2, 'SKU-ARR-1KG', 'Alimenticio', 'Arroz Largo Fino 1kg', 1800.00, 150, '2027-06-30', 1, 1, 1),
(3, 'SKU-ACE-1LT', 'Alimenticio', 'Aceite de Girasol 1L', 2500.00, 120, '2027-01-20', 1, 1, 1),
(4, 'SKU-COL-2LT', 'Bebida',      'Gaseosa Cola 2L',      2200.00, 180, '2027-02-10', 2, 2, 1),
(5, 'SKU-AGU-15L', 'Bebida',      'Agua Mineral 1.5L',     900.00, 250, '2027-08-05', 2, 2, 1);

INSERT INTO clientes (
  id, nombre_apellido, nombre_usuario, fecha_nacimiento, telefono, dni, correo,
  codigo_postal, cuit_cuil, condicion_iva, tarjeta_titular, tarjeta_ultimos4,
  tarjeta_vencimiento, tarjeta_tipo, tarjeta_token_ref, activo
) VALUES
(1, 'Lucía Fernández', 'lucia.f',     '1995-03-10', '2984111111', '30111222', 'lucia.fernandez@ejemplo.com', '8430', '27301112224', 'Responsable Inscripto', NULL, NULL, NULL, NULL, NULL, 1),
(2, 'Martín Gómez',    'martingomez', '1992-07-22', '2984222222', '28333444', 'martin.gomez@ejemplo.com',    '8400', '20283334445', 'Monotributista',        NULL, NULL, NULL, NULL, NULL, 1),
(3, 'Sofía Herrera',   'sofia_h',     '2000-11-05', '2984333333', '35555666', 'sofia.herrera@ejemplo.com',   '8430', '27355556661', 'Consumidor Final',      NULL, NULL, NULL, NULL, NULL, 1);

INSERT INTO empleados (id, dni, fecha_nacimiento, nombre_apellido, correo, telefono, codigo_postal, obra_social, rol, activo) VALUES
(1, '27888999', '1990-04-12', 'Carolina Ruiz', 'carolina.ruiz@distribuidora.com', '2984444444', '8430', 'OSDE',          'ADMIN',    1),
(2, '31222333', '1995-09-03', 'Diego Navarro', 'diego.navarro@distribuidora.com', '2984555555', '8400', 'Swiss Medical', 'VENDEDOR', 1);

INSERT INTO companias_envio (id, nombre, correo, telefono, codigo_postal, activo) VALUES
(1, 'Envíos Rápidos',  'info@enviosrapidos.com',  '2984666666', '8430', 1),
(2, 'Logística Norte', 'info@logisticanorte.com', '2984777777', '8400', 1);

INSERT INTO pedidos (
  id, fecha, estado_pedido, id_cliente, id_compania, id_empleado,
  tipo_entrega, domicilio_entrega, punto_retiro, nombre_receptor, dni_receptor, telefono_receptor,
  codigo_guia, estado_envio, tipo_comprobante, numero_comprobante, cuit_cuil_factura,
  condicion_iva_factura, domicilio_fiscal_snap, total_factura_snap, estado_factura,
  medio_pago, estado_pago, tarjeta_ultimos4, referencia_pago
) VALUES
(1, '2026-09-10', 'CONFIRMADO', 1, 1,    1, 'DOMICILIO',    'Av. San Martín 450', NULL,              'Lucía Fernández', '30111222', '2984111111', 'GUIA-0001', 'ENTREGADO',  'FACTURA_A', '0001-00000001', '27301112224', 'Responsable Inscripto', 'Av. San Martín 450 (CP 8430)', 25200.00, 'EMITIDA', 'TARJETA_DEBITO', 'APROBADO', '4321', 'PAG-0001'),
(2, '2026-09-25', 'CONFIRMADO', 2, 2,    2, 'PUNTO_RETIRO', NULL,                 'Sucursal Centro', 'Martín Gómez',    '28333444', '2984222222', 'GUIA-0002', 'DESPACHADO', 'FACTURA_B', '0001-00000002', '20283334445', 'Monotributista',        'Mitre 120 (CP 8400)',          19800.00, 'EMITIDA', 'DINERO_CUENTA',  'APROBADO', NULL,   'PAG-0002'),
(3, '2026-10-05', 'CONFIRMADO', 1, NULL, 1, 'DOMICILIO',    'Av. San Martín 450', NULL,              'Lucía Fernández', '30111222', '2984111111', 'GUIA-0003', 'PENDIENTE',  'FACTURA_A', '0001-00000003', '27301112224', 'Responsable Inscripto', 'Av. San Martín 450 (CP 8430)', 19600.00, 'EMITIDA', 'LINEA_CREDITO',  'APROBADO', NULL,   'PAG-0003');

INSERT INTO detalle_pedidos (id, id_pedido, id_producto, cantidad, precio_unitario) VALUES
(1, 1, 1, 10, 1200.00),
(2, 1, 4,  6, 2200.00),
(3, 2, 2,  5, 1800.00),
(4, 2, 5, 12,  900.00),
(5, 3, 3,  4, 2500.00),
(6, 3, 1,  8, 1200.00);