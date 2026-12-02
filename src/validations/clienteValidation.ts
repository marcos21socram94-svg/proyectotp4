import { Reglas, sanitizarTarjetaNueva, validarCon, validarObjeto } from './validador';

const CONDICIONES_IVA = [
  'Responsable Inscripto',
  'Monotributista',
  'Consumidor Final',
  'Exento',
] as const;

const reglas: Reglas = {
  nombreApellido: { tipo: 'texto', requerido: true, largoMax: 50, soloLetras: true },
  nombreUsuario: { tipo: 'texto', largoMax: 40, sinEspacios: true, nullable: true },
  fechaNacimiento: { tipo: 'fecha', requerido: true, edadMinima: 18 },
  telefono: { tipo: 'telefono', requerido: true, largoMax: 20 },
  dni: { tipo: 'dni', requerido: true },
  correo: { tipo: 'email', requerido: true, largoMax: 50 },
  codigoPostal: { tipo: 'codigoPostal', nullable: true },
  cuitCuil: { tipo: 'cuit', nullable: true },
  condicionIva: { tipo: 'enum', valoresPermitidos: CONDICIONES_IVA, nullable: true },
  activo: { tipo: 'booleano' },
  motivoBaja: { tipo: 'texto', largoMax: 120, nullable: true },
};

const validarCliente = (parcial: boolean) =>
  validarCon((body) => {
    if (typeof body !== 'object' || body === null || Array.isArray(body)) {
      return { limpio: {}, errores: ['El body debe ser un objeto JSON'] };
    }

    const { tarjeta, ...resto } = body as Record<string, unknown>;
    const hayResto = Object.keys(resto).length > 0;

    const resultado =
      parcial && !hayResto && tarjeta !== undefined
        ? { limpio: {} as Record<string, unknown>, errores: [] as string[] }
        : validarObjeto(resto, reglas, parcial);

    if (tarjeta !== undefined && tarjeta !== null) {
      const resTarjeta = sanitizarTarjetaNueva(tarjeta);
      resultado.errores.push(...resTarjeta.errores);
      if (resTarjeta.limpio) {
        Object.assign(resultado.limpio, resTarjeta.limpio);
      }
    }

    return resultado;
  });

export const validarCrearCliente = validarCliente(false);
export const validarActualizarCliente = validarCliente(true);