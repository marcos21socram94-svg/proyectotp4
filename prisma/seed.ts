/// <reference types="node" />
import { PrismaClient } from '@prisma/client';

// DATOS DE PRUEBA cargados con Prisma.
// Se ejecuta con: npx prisma db seed (o npm run db:setup).
const prisma = new PrismaClient();

async function main() {
  // Se borra en orden inverso a las relaciones (primero los hijos)
  await prisma.detallePedido.deleteMany();
  await prisma.pedido.deleteMany();
  await prisma.producto.deleteMany();
  await prisma.categoria.deleteMany();
  await prisma.proveedor.deleteMany();
  await prisma.cliente.deleteMany();
  await prisma.empleado.deleteMany();
  await prisma.companiaEnvio.deleteMany();

  await prisma.categoria.createMany({
    data: [
      { id: 1, nombre: 'Alimenticio', activo: true },
      { id: 2, nombre: 'Bebida', activo: true },
    ],
  });

  // Se crean los proveedores, productos, clientes, empleados, compañías de envío, pedidos y detalles de pedido
  await prisma.proveedor.createMany({
    data: [
      {
        id: 1,
        nombre: 'Alimentos del Sur',
        telefono: '2984001122',
        correo: 'ventas@alimentosdelsur.com',
        rubroPrincipal: 'Fideos Secos',
        esPrincipalRubro: true,
        cuit: '30711111119',
        codigoPostal: '8430',
        activo: true,
      },
      {
        id: 2,
        nombre: 'Bebidas Patagonia',
        telefono: '2984003344',
        correo: 'contacto@bebidaspatagonia.com',
        rubroPrincipal: 'Bebidas',
        esPrincipalRubro: true,
        cuit: '30722222229',
        codigoPostal: '8400',
        activo: true,
      },
      {
        id: 3,
        nombre: 'Pastas y Granos Andinos',
        telefono: '2984005566',
        correo: 'compras@pastasandinas.com',
        rubroPrincipal: 'Fideos Secos',
        esPrincipalRubro: false,
        cuit: '30733333339',
        codigoPostal: '8430',
        activo: true,
      },
    ],
  });

  await prisma.producto.createMany({
    data: [
      {
        id: 1,
        sku: 'SKU-FID-500',
        tipo: 'Alimenticio',
        nombre: 'Fideos Tallarín 500g',
        precio: 1200,
        stock: 200,
        vencimiento: new Date('2027-03-15'),
        categoriaId: 1,
        proveedorId: 1,
        activo: true,
      },
      {
        id: 2,
        sku: 'SKU-ARR-1KG',
        tipo: 'Alimenticio',
        nombre: 'Arroz Largo Fino 1kg',
        precio: 1800,
        stock: 150,
        vencimiento: new Date('2027-06-30'),
        categoriaId: 1,
        proveedorId: 1,
        activo: true,
      },
      {
        id: 3,
        sku: 'SKU-ACE-1LT',
        tipo: 'Alimenticio',
        nombre: 'Aceite de Girasol 1L',
        precio: 2500,
        stock: 120,
        vencimiento: new Date('2027-01-20'),
        categoriaId: 1,
        proveedorId: 1,
        activo: true,
      },
      {
        id: 4,
        sku: 'SKU-COL-2LT',
        tipo: 'Bebida',
        nombre: 'Gaseosa Cola 2L',
        precio: 2200,
        stock: 180,
        vencimiento: new Date('2027-02-10'),
        categoriaId: 2,
        proveedorId: 2,
        activo: true,
      },
      {
        id: 5,
        sku: 'SKU-AGU-15L',
        tipo: 'Bebida',
        nombre: 'Agua Mineral 1.5L',
        precio: 900,
        stock: 250,
        vencimiento: new Date('2027-08-05'),
        categoriaId: 2,
        proveedorId: 2,
        activo: true,
      },
    ],
  });

  await prisma.cliente.createMany({
    data: [
      {
        id: 1,
        nombreApellido: 'Lucía Fernández',
        nombreUsuario: 'lucia.f',
        fechaNacimiento: new Date('1995-03-10'),
        telefono: '2984111111',
        dni: '30111222',
        correo: 'lucia.fernandez@ejemplo.com',
        codigoPostal: '8430',
        cuitCuil: '27301112224',
        condicionIva: 'Responsable Inscripto',
        activo: true,
      },
      {
        id: 2,
        nombreApellido: 'Martín Gómez',
        nombreUsuario: 'martingomez',
        fechaNacimiento: new Date('1992-07-22'),
        telefono: '2984222222',
        dni: '28333444',
        correo: 'martin.gomez@ejemplo.com',
        codigoPostal: '8400',
        cuitCuil: '20283334445',
        condicionIva: 'Monotributista',
        activo: true,
      },
      {
        id: 3,
        nombreApellido: 'Sofía Herrera',
        nombreUsuario: 'sofia_h',
        fechaNacimiento: new Date('2000-11-05'),
        telefono: '2984333333',
        dni: '35555666',
        correo: 'sofia.herrera@ejemplo.com',
        codigoPostal: '8430',
        cuitCuil: '27355556661',
        condicionIva: 'Consumidor Final',
        activo: true,
      },
    ],
  });

  await prisma.empleado.createMany({
    data: [
      {
        id: 1,
        dni: '27888999',
        fechaNacimiento: new Date('1990-04-12'),
        nombreApellido: 'Carolina Ruiz',
        correo: 'carolina.ruiz@distribuidora.com',
        telefono: '2984444444',
        codigoPostal: '8430',
        obraSocial: 'OSDE',
        rol: 'ADMIN',
        activo: true,
      },
      {
        id: 2,
        dni: '31222333',
        fechaNacimiento: new Date('1995-09-03'),
        nombreApellido: 'Diego Navarro',
        correo: 'diego.navarro@distribuidora.com',
        telefono: '2984555555',
        codigoPostal: '8400',
        obraSocial: 'Swiss Medical',
        rol: 'VENDEDOR',
        activo: true,
      },
    ],
  });

  await prisma.companiaEnvio.createMany({
    data: [
      {
        id: 1,
        nombre: 'Envíos Rápidos',
        correo: 'info@enviosrapidos.com',
        telefono: '2984666666',
        codigoPostal: '8430',
        activo: true,
      },
      {
        id: 2,
        nombre: 'Logística Norte',
        correo: 'info@logisticanorte.com',
        telefono: '2984777777',
        codigoPostal: '8400',
        activo: true,
      },
    ],
  });

  await prisma.pedido.createMany({
    data: [
      {
        id: 1,
        fecha: new Date('2026-09-10'),
        estadoPedido: 'CONFIRMADO',
        clienteId: 1,
        companiaId: 1,
        empleadoId: 1,
        tipoEntrega: 'DOMICILIO',
        domicilioEntrega: 'Av. San Martín 450',
        nombreReceptor: 'Lucía Fernández',
        dniReceptor: '30111222',
        telefonoReceptor: '2984111111',
        codigoGuia: 'GUIA-0001',
        estadoEnvio: 'ENTREGADO',
        tipoComprobante: 'FACTURA_A',
        numeroComprobante: '0001-00000001',
        cuitCuilFactura: '27301112224',
        condicionIvaFactura: 'Responsable Inscripto',
        domicilioFiscalSnap: 'Av. San Martín 450 (CP 8430)',
        totalFacturaSnap: 25200,
        estadoFactura: 'EMITIDA',
        medioPago: 'TARJETA_DEBITO',
        estadoPago: 'APROBADO',
        tarjetaUltimos4: '4321',
        referenciaPago: 'PAG-0001',
      },
      {
        id: 2,
        fecha: new Date('2026-09-25'),
        estadoPedido: 'CONFIRMADO',
        clienteId: 2,
        companiaId: 2,
        empleadoId: 2,
        tipoEntrega: 'PUNTO_RETIRO',
        puntoRetiro: 'Sucursal Centro',
        nombreReceptor: 'Martín Gómez',
        dniReceptor: '28333444',
        telefonoReceptor: '2984222222',
        codigoGuia: 'GUIA-0002',
        estadoEnvio: 'DESPACHADO',
        tipoComprobante: 'FACTURA_B',
        numeroComprobante: '0001-00000002',
        cuitCuilFactura: '20283334445',
        condicionIvaFactura: 'Monotributista',
        domicilioFiscalSnap: 'Mitre 120 (CP 8400)',
        totalFacturaSnap: 19800,
        estadoFactura: 'EMITIDA',
        medioPago: 'DINERO_CUENTA',
        estadoPago: 'APROBADO',
        referenciaPago: 'PAG-0002',
      },
      {
        id: 3,
        fecha: new Date('2026-10-05'),
        estadoPedido: 'CONFIRMADO',
        clienteId: 1,
        companiaId: null,
        empleadoId: 1,
        tipoEntrega: 'DOMICILIO',
        domicilioEntrega: 'Av. San Martín 450',
        nombreReceptor: 'Lucía Fernández',
        dniReceptor: '30111222',
        telefonoReceptor: '2984111111',
        codigoGuia: 'GUIA-0003',
        estadoEnvio: 'PENDIENTE',
        tipoComprobante: 'FACTURA_A',
        numeroComprobante: '0001-00000003',
        cuitCuilFactura: '27301112224',
        condicionIvaFactura: 'Responsable Inscripto',
        domicilioFiscalSnap: 'Av. San Martín 450 (CP 8430)',
        totalFacturaSnap: 19600,
        estadoFactura: 'EMITIDA',
        medioPago: 'LINEA_CREDITO',
        estadoPago: 'APROBADO',
        referenciaPago: 'PAG-0003',
      },
    ],
  });

  await prisma.detallePedido.createMany({
    data: [
      { id: 1, pedidoId: 1, productoId: 1, cantidad: 10, precioUnitario: 1200 },
      { id: 2, pedidoId: 1, productoId: 4, cantidad: 6, precioUnitario: 2200 },
      { id: 3, pedidoId: 2, productoId: 2, cantidad: 5, precioUnitario: 1800 },
      { id: 4, pedidoId: 2, productoId: 5, cantidad: 12, precioUnitario: 900 },
      { id: 5, pedidoId: 3, productoId: 3, cantidad: 4, precioUnitario: 2500 },
      { id: 6, pedidoId: 3, productoId: 1, cantidad: 8, precioUnitario: 1200 },
    ],
  });

  console.log('Datos de prueba cargados correctamente');
}

main()
  .catch((e) => {
    console.error('Error al cargar los datos de prueba:', e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());