import { Reglas, validarBody } from './validador';

const reglas: Reglas = {
  nombre: { tipo: 'texto', requerido: true, largoMax: 40 },
  telefono: { tipo: 'telefono', requerido: true, largoMax: 20 },
  correo: { tipo: 'email', requerido: true, largoMax: 50 },
  rubroPrincipal: { tipo: 'texto', largoMax: 50, nullable: true },
  esPrincipalRubro: { tipo: 'booleano' },
  cuit: { tipo: 'cuit', nullable: true },
  codigoPostal: { tipo: 'codigoPostal', nullable: true },
  activo: { tipo: 'booleano' },
  motivoBaja: { tipo: 'texto', largoMax: 120, nullable: true },
};

export const validarCrearProveedor = validarBody(reglas);
export const validarActualizarProveedor = validarBody(reglas, true);