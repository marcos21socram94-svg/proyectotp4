import { Reglas, validarBody } from './validador';

const reglas: Reglas = {
  nombre: { tipo: 'texto', requerido: true, largoMax: 50 },
  correo: { tipo: 'email', requerido: true, largoMax: 50 },
  telefono: { tipo: 'telefono', requerido: true, largoMax: 20 },
  codigoPostal: { tipo: 'codigoPostal', nullable: true },
  activo: { tipo: 'booleano' },
  motivoBaja: { tipo: 'texto', largoMax: 120, nullable: true },
};

export const validarCrearEnvio = validarBody(reglas);
export const validarActualizarEnvio = validarBody(reglas, true);