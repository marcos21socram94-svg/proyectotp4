import { Reglas, validarBody } from './validador';

const ROLES_PERMITIDOS = ['ADMIN', 'VENDEDOR', 'REPARTIDOR', 'DEPOSITO'] as const;

const reglas: Reglas = {
  nombreApellido: { tipo: 'texto', requerido: true, largoMax: 50, soloLetras: true },
  fechaNacimiento: { tipo: 'fecha', requerido: true, edadMinima: 18 },
  telefono: { tipo: 'telefono', requerido: true, largoMax: 20 },
  dni: { tipo: 'dni', requerido: true },
  correo: { tipo: 'email', requerido: true, largoMax: 50 },
  codigoPostal: { tipo: 'codigoPostal', nullable: true },
  obraSocial: { tipo: 'texto', requerido: true, largoMax: 30 },
  rol: { tipo: 'enum', valoresPermitidos: ROLES_PERMITIDOS },
  activo: { tipo: 'booleano' },
  motivoBaja: { tipo: 'texto', largoMax: 120, nullable: true },
};

export const validarCrearEmpleado = validarBody(reglas);
export const validarActualizarEmpleado = validarBody(reglas, true);