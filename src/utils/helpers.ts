// Funciones chicas que usan los controladores (ids y filtros opcionales de la URL).
// La validación del body está en src/validations (capa de validación).

export class AppError extends Error {
  status: number;

  constructor(status: number, mensaje: string) {
    super(mensaje);
    this.status = status;
  }
}

// Convierte el :id de la URL en número. Si no es válido responde 400.
export const leerId = (valor: string | string[] | undefined): number => {
  const bruto = Array.isArray(valor) ? valor[0] : valor;
  const id = Number(bruto);
  if (typeof bruto !== 'string' || bruto.trim() === '' || !Number.isInteger(id) || id <= 0) {
    throw new AppError(400, 'El id debe ser un número entero positivo');
  }
  return id;
};

// Convierte un texto "AAAA-MM-DD" en Date (Prisma necesita objetos Date). Si es inválido responde 400.
export const aFecha = (valor: any): Date => {
  const fecha = new Date(valor);
  if (Number.isNaN(fecha.getTime())) {
    throw new AppError(400, 'Fecha inválida, usar el formato AAAA-MM-DD');
  }
  return fecha;
};

// --- Lectura de parámetros opcionales de la URL (?nombre=...&clienteId=...&incluirInactivos=true) ---

export const texto = (valor: unknown): string | undefined =>
  typeof valor === 'string' && valor.trim() !== '' ? valor.trim() : undefined;

export const numero = (valor: unknown): number | undefined => {
  if (valor === undefined || valor === '') return undefined;
  const n = Number(valor);
  if (Number.isNaN(n)) throw new AppError(400, 'Un parámetro numérico de la URL no es válido');
  return n;
};

export const fechaOpcional = (valor: unknown): Date | undefined =>
  texto(valor) === undefined ? undefined : aFecha(valor);

export const booleanoOpcional = (valor: unknown): boolean | undefined => {
  if (valor === undefined || valor === '') return undefined;
  if (valor === true || valor === 'true' || valor === '1') return true;
  if (valor === false || valor === 'false' || valor === '0') return false;
  throw new AppError(400, 'Un parámetro booleano de la URL no es válido (usar true o false)');
};
export const numeroOpcional = (valor: unknown): number | undefined => {
  if (valor === undefined || valor === null || valor === '') return undefined;
  const n = Number(valor);
  return Number.isFinite(n) ? n : undefined;
};