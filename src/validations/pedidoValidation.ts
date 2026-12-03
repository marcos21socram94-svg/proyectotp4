/// En pedidoValidation.ts se implementan las funciones de validación de los datos de entrada para
//  la creación, actualización y cancelación de pedidos. Se definen las reglas de validación para 
// los campos de la cabecera y del detalle del pedido, así como para el motivo de cancelación. 
// Se utilizan funciones auxiliares para validar objetos y sanitizar datos sensibles como la 
// tarjeta de crédito. 
import { Reglas, sanitizarTarjetaNueva, validarBody, validarCon, validarObjeto } from './validador';

const ESTADOS_PEDIDO = ['CONFIRMADO', 'PREPARACION', 'ENVIADO', 'ENTREGADO', 'CANCELADO'] as const;
const TIPOS_ENTREGA = ['DOMICILIO', 'PUNTO_RETIRO'] as const;
const ESTADOS_ENVIO = ['PENDIENTE', 'DESPACHADO', 'ENTREGADO', 'CANCELADO'] as const;
const TIPOS_COMPROBANTE = ['FACTURA_A', 'FACTURA_B', 'FACTURA_C', 'TICKET'] as const;
const ESTADOS_FACTURA = ['EMITIDA', 'ANULADA'] as const;
const MEDIOS_PAGO = [
  'EFECTIVO',
  'TRANSFERENCIA',
  'TARJETA_DEBITO',
  'TARJETA_CREDITO',
  'DINERO_CUENTA',
  'LINEA_CREDITO',
] as const;
const ESTADOS_PAGO = ['PENDIENTE', 'APROBADO', 'RECHAZADO', 'REEMBOLSADO'] as const;

const reglasCabecera: Reglas = {
  fecha: { tipo: 'fecha', requerido: true },
  estadoPedido: { tipo: 'enum', valoresPermitidos: ESTADOS_PEDIDO },
  clienteId: { tipo: 'entero', requerido: true, min: 1 },
  empleadoId: { tipo: 'entero', requerido: true, min: 1 },
  companiaId: { tipo: 'entero', min: 1, nullable: true },
  tipoEntrega: { tipo: 'enum', valoresPermitidos: TIPOS_ENTREGA, nullable: true },
  domicilioEntrega: { tipo: 'texto', largoMax: 120, nullable: true },
  puntoRetiro: { tipo: 'texto', largoMax: 80, nullable: true },
  nombreReceptor: { tipo: 'texto', largoMax: 60, soloLetras: true, nullable: true },
  dniReceptor: { tipo: 'dni', nullable: true },
  telefonoReceptor: { tipo: 'telefono', largoMax: 20, nullable: true },
  codigoGuia: { tipo: 'texto', largoMax: 40, sinEspacios: true, nullable: true },
  estadoEnvio: { tipo: 'enum', valoresPermitidos: ESTADOS_ENVIO, nullable: true },
  tipoComprobante: { tipo: 'enum', valoresPermitidos: TIPOS_COMPROBANTE, nullable: true },
  numeroComprobante: { tipo: 'texto', largoMax: 30, nullable: true },
  cuitCuilFactura: { tipo: 'cuit', nullable: true },
  condicionIvaFactura: { tipo: 'texto', largoMax: 30, nullable: true },
  domicilioFiscalSnap: { tipo: 'texto', largoMax: 120, nullable: true },
  estadoFactura: { tipo: 'enum', valoresPermitidos: ESTADOS_FACTURA, nullable: true },
  medioPago: { tipo: 'enum', valoresPermitidos: MEDIOS_PAGO, nullable: true },
  estadoPago: { tipo: 'enum', valoresPermitidos: ESTADOS_PAGO, nullable: true },
  referenciaPago: { tipo: 'texto', largoMax: 60, nullable: true },
};

const reglasDetalle: Reglas = {
  productoId: { tipo: 'entero', requerido: true, min: 1 },
  cantidad: { tipo: 'entero', requerido: true, min: 1 },
  precioUnitario: { tipo: 'decimal', min: 0 },
};

const reglasCancelar: Reglas = {
  motivo: { tipo: 'texto', largoMax: 120, nullable: true },
};

export const validarCrearPedido = validarCon((body) => {
  if (typeof body !== 'object' || body === null || Array.isArray(body)) {
    return { limpio: {}, errores: ['El body debe ser un objeto JSON'] };
  }

  const { detalles, tarjeta, ...cabecera } = body as Record<string, unknown>;
  const r = validarObjeto(cabecera, reglasCabecera);

  if (tarjeta !== undefined && tarjeta !== null) {
    const resTarjeta = sanitizarTarjetaNueva(tarjeta, 'tarjeta.');
    r.errores.push(...resTarjeta.errores);
    if (resTarjeta.limpio) {
      r.limpio.tarjetaUltimos4 = resTarjeta.limpio.tarjetaUltimos4;
      if (!r.limpio.referenciaPago) {
        r.limpio.referenciaPago = resTarjeta.limpio.tarjetaTokenRef;
      }
    }
  }

  if (!Array.isArray(detalles) || detalles.length === 0) {
    r.errores.push('detalles debe ser una lista con al menos un producto');
    return r;
  }

  const limpios: any[] = [];
  const vistos = new Set<number>();

  detalles.forEach((d: any, i: number) => {
    const rd = validarObjeto(d, reglasDetalle, false, `detalles[${i}].`);
    r.errores.push(...rd.errores);

    const productoId = rd.limpio.productoId as number | undefined;
    if (productoId !== undefined) {
      if (vistos.has(productoId)) {
        r.errores.push(
          `El producto ${productoId} está repetido en el detalle. Cargalo una sola vez con la cantidad total`
        );
      }
      vistos.add(productoId);
    }
    limpios.push(rd.limpio);
  });

  return { limpio: { ...r.limpio, detalles: limpios }, errores: r.errores };
});

export const validarActualizarPedido = validarBody(reglasCabecera, true);
export const validarCancelarPedido = validarBody(reglasCancelar, true);