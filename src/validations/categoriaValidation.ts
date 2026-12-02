import { Reglas, validarBody } from './validador';

const reglas: Reglas = {
  nombre: { tipo: 'texto', requerido: true, largoMax: 50 },
  activo: { tipo: 'booleano' },
  motivoBaja: { tipo: 'texto', largoMax: 120, nullable: true },
};

export const validarCrearCategoria = validarBody(reglas);
export const validarActualizarCategoria = validarBody(reglas, true);