import { Reglas, validarBody } from './validador';

const reglas: Reglas = {
  sku: { tipo: 'texto', requerido: true, largoMax: 40, sinEspacios: true },
  tipo: { tipo: 'texto', largoMax: 30 },
  nombre: { tipo: 'texto', requerido: true, largoMax: 80 },
  precio: { tipo: 'decimal', requerido: true, min: 0 },
  stock: { tipo: 'entero', min: 0 },
  vencimiento: { tipo: 'fecha', requerido: true },
  categoriaId: { tipo: 'entero', requerido: true, min: 1 },
  proveedorId: { tipo: 'entero', min: 1, nullable: true },
  activo: { tipo: 'booleano' },
  motivoBaja: { tipo: 'texto', largoMax: 120, nullable: true },
};

const reglasCambioProveedor: Reglas = {
  proveedorId: { tipo: 'entero', requerido: true, min: 1 },
  precioNuevo: { tipo: 'decimal', min: 0 },
};

const reglasAjustePrecios: Reglas = {
  porcentaje: { tipo: 'decimal', requerido: true },
  categoriaId: { tipo: 'entero', min: 1 },
  tipo: { tipo: 'texto', largoMax: 30 },
};

export const validarCrearProducto = validarBody(reglas);
export const validarActualizarProducto = validarBody(reglas, true);
export const validarCambioProveedor = validarBody(reglasCambioProveedor);
export const validarAjustePrecios = validarBody(reglasAjustePrecios);