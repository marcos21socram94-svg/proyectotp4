import { NextFunction, Request, Response } from 'express';

// CAPA DE VALIDACIÓN
// Se ejecuta como middleware ANTES del controlador. Revisa el body (o el :id de la URL)
// y, si algo está mal, corta la petición con un 400 y la lista completa de errores.
// Si todo está bien, deja en req.body solo los campos permitidos y ya convertidos.

export type Tipo =
  | 'texto'
  | 'entero'
  | 'decimal'
  | 'fecha'
  | 'email'
  | 'dni'
  | 'telefono'
  | 'booleano'
  | 'cuit'
  | 'codigoPostal'
  | 'enum';

export type Regla = {
  tipo: Tipo;
  requerido?: boolean;
  largoMax?: number; // para textos
  min?: number; // para números
  nullable?: boolean; // acepta null (ej: companiaId, proveedorId)
  edadMinima?: number; // para fechas (ej: 18 para mayor de edad)
  soloLetras?: boolean; // nombre real sin números ni símbolos especiales
  sinEspacios?: boolean; // ej: nombreUsuario, sku
  valoresPermitidos?: readonly string[]; // para tipo 'enum'
};

export type Reglas = Record<string, Regla>;

const REGEX_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const REGEX_DNI = /^\d{7,8}$/;
const REGEX_TELEFONO = /^\d{6,15}$/;
const REGEX_FECHA = /^\d{4}-\d{2}-\d{2}$/;
const REGEX_CUIT = /^\d{11}$/;
const REGEX_CP = /^[A-Za-z0-9\s-]{4,8}$/;
const REGEX_SOLO_LETRAS = /^[A-Za-zÁÉÍÓÚÜáéíóúüÑñ\s'-]+$/;
const REGEX_SIN_ESPACIOS = /^\S+$/;

const calcularEdad = (fechaNacimiento: Date, hoy = new Date()): number => {
  let edad = hoy.getFullYear() - fechaNacimiento.getFullYear();
  const mesDif = hoy.getMonth() - fechaNacimiento.getMonth();
  if (mesDif < 0 || (mesDif === 0 && hoy.getDate() < fechaNacimiento.getDate())) {
    edad--;
  }
  return edad;
};

// Valida UN campo. Devuelve el valor ya convertido o un mensaje de error.
export const validarCampo = (
  nombre: string,
  valor: unknown,
  regla: Regla
): { valor?: unknown; error?: string } => {
  if (valor === null && regla.nullable) return { valor: null };

  switch (regla.tipo) {
    case 'texto':
    case 'email':
    case 'dni':
    case 'telefono':
    case 'cuit':
    case 'codigoPostal':
    case 'enum': {
      if (typeof valor !== 'string' && typeof valor !== 'number') {
        return { error: `${nombre} debe ser un texto` };
      }
      const t = String(valor).trim();
      if (t === '') return { error: `${nombre} no puede estar vacío` };
      if (regla.largoMax && t.length > regla.largoMax) {
        return { error: `${nombre} admite como máximo ${regla.largoMax} caracteres` };
      }
      if (regla.soloLetras && !REGEX_SOLO_LETRAS.test(t)) {
        return { error: `${nombre} solo puede contener letras y espacios` };
      }
      if (regla.sinEspacios && !REGEX_SIN_ESPACIOS.test(t)) {
        return { error: `${nombre} no puede contener espacios` };
      }
      if (regla.tipo === 'email' && !REGEX_EMAIL.test(t)) {
        return { error: `${nombre} no es un correo válido` };
      }
      if (regla.tipo === 'dni' && !REGEX_DNI.test(t)) {
        return { error: `${nombre} debe tener 7 u 8 números, sin puntos` };
      }
      if (regla.tipo === 'telefono' && !REGEX_TELEFONO.test(t)) {
        return { error: `${nombre} debe tener entre 6 y 15 números, sin espacios ni guiones` };
      }
      if (regla.tipo === 'cuit' && !REGEX_CUIT.test(t)) {
        return { error: `${nombre} debe tener 11 dígitos numéricos sin guiones` };
      }
      if (regla.tipo === 'codigoPostal' && !REGEX_CP.test(t)) {
        return { error: `${nombre} debe tener entre 4 y 8 caracteres válidos` };
      }
      if (regla.tipo === 'enum') {
        const permitidos = regla.valoresPermitidos ?? [];
        if (!permitidos.includes(t)) {
          return { error: `${nombre} debe ser uno de: ${permitidos.join(', ')}` };
        }
      }
      return { valor: t };
    }

    case 'booleano': {
      if (typeof valor === 'boolean') return { valor };
      if (valor === 'true' || valor === '1') return { valor: true };
      if (valor === 'false' || valor === '0') return { valor: false };
      return { error: `${nombre} debe ser verdadero o falso (true/false)` };
    }

    case 'entero': {
      const n = typeof valor === 'string' && valor.trim() !== '' ? Number(valor) : valor;
      if (typeof n !== 'number' || !Number.isInteger(n)) return { error: `${nombre} debe ser un número entero` };
      if (regla.min !== undefined && n < regla.min) return { error: `${nombre} debe ser mayor o igual a ${regla.min}` };
      return { valor: n };
    }

    case 'decimal': {
      const n = typeof valor === 'string' && valor.trim() !== '' ? Number(valor) : valor;
      if (typeof n !== 'number' || !Number.isFinite(n)) return { error: `${nombre} debe ser un número` };
      if (regla.min !== undefined && n < regla.min) return { error: `${nombre} debe ser mayor o igual a ${regla.min}` };
      return { valor: n };
    }

    case 'fecha': {
      if (typeof valor !== 'string' || !REGEX_FECHA.test(valor)) {
        return { error: `${nombre} debe tener el formato AAAA-MM-DD` };
      }
      const f = new Date(valor);
      if (Number.isNaN(f.getTime()) || f.toISOString().slice(0, 10) !== valor) {
        return { error: `${nombre} no es una fecha válida` };
      }
      if (regla.edadMinima !== undefined && calcularEdad(f) < regla.edadMinima) {
        return { error: `${nombre} indica una edad menor a ${regla.edadMinima} años` };
      }
      return { valor: f };
    }
  }
};

// Helper para validar y limpiar datos de tarjeta nueva: valida formato y CVV al ingreso,
// pero NUNCA devuelve el CVV ni el número completo en el objeto limpio.
export const sanitizarTarjetaNueva = (
  tarjeta: unknown,
  prefijo = 'tarjeta.'
): { limpio?: Record<string, unknown>; errores: string[] } => {
  const errores: string[] = [];
  if (typeof tarjeta !== 'object' || tarjeta === null || Array.isArray(tarjeta)) {
    return { errores: [`${prefijo} debe ser un objeto JSON`] };
  }

  const t = tarjeta as Record<string, unknown>;
  const numeroStr = typeof t.numero === 'string' || typeof t.numero === 'number' ? String(t.numero).replace(/\s+/g, '') : '';
  if (!/^\d{13,19}$/.test(numeroStr)) {
    errores.push(`${prefijo}numero debe tener entre 13 y 19 dígitos numéricos`);
  }

  const titularStr = typeof t.titular === 'string' ? t.titular.trim() : '';
  if (titularStr.length < 2 || !REGEX_SOLO_LETRAS.test(titularStr)) {
    errores.push(`${prefijo}titular es obligatorio y debe contener solo letras`);
  }

  const vencStr = typeof t.vencimiento === 'string' ? t.vencimiento.trim() : '';
  if (!/^(0[1-9]|1[0-2])\/\d{2}$/.test(vencStr)) {
    errores.push(`${prefijo}vencimiento debe tener el formato MM/AA`);
  }

  const cvvStr = typeof t.cvv === 'string' || typeof t.cvv === 'number' ? String(t.cvv).trim() : '';
  if (!/^\d{3,4}$/.test(cvvStr)) {
    errores.push(`${prefijo}cvv debe tener 3 o 4 dígitos numéricos`);
  }

  const tipoStr = typeof t.tipo === 'string' ? t.tipo.trim().toUpperCase() : 'CREDITO';
  if (!['DEBITO', 'CREDITO'].includes(tipoStr)) {
    errores.push(`${prefijo}tipo debe ser DEBITO o CREDITO`);
  }

  if (errores.length > 0) return { errores };

  const ultimos4 = numeroStr.slice(-4);
  return {
    errores: [],
    limpio: {
      tarjetaTitular: titularStr,
      tarjetaUltimos4: ultimos4,
      tarjetaVencimiento: vencStr,
      tarjetaTipo: tipoStr,
      tarjetaTokenRef: `tok_${ultimos4}_${Date.now().toString(36)}`,
    },
  };
};

// Valida un objeto completo contra sus reglas.
export const validarObjeto = (
  datos: any,
  reglas: Reglas,
  parcial = false,
  prefijo = ''
): { limpio: Record<string, unknown>; errores: string[] } => {
  const limpio: Record<string, unknown> = {};
  const errores: string[] = [];

  if (typeof datos !== 'object' || datos === null || Array.isArray(datos)) {
    return { limpio, errores: [`${prefijo || 'El body'} debe ser un objeto JSON`] };
  }

  for (const [campo, regla] of Object.entries(reglas)) {
    const valor = datos[campo];
    const nombre = prefijo + campo;
    const falta = valor === undefined || valor === '';

    if (falta) {
      if (regla.requerido && !parcial) errores.push(`${nombre} es obligatorio`);
      continue;
    }

    const r = validarCampo(nombre, valor, regla);
    if (r.error) errores.push(r.error);
    else limpio[campo] = r.valor;
  }

  const desconocidos = Object.keys(datos).filter((c) => !(c in reglas));
  if (desconocidos.length > 0) {
    errores.push(`Campos no permitidos: ${desconocidos.map((c) => prefijo + c).join(', ')}`);
  }

  if (parcial && Object.keys(limpio).length === 0 && errores.length === 0) {
    errores.push('No se envió ningún campo para actualizar');
  }

  return { limpio, errores };
};

const responderErrores = (res: Response, errores: string[]) =>
  res.status(400).json({ status: 'error', mensaje: 'Datos inválidos', errores });

export const validarBody =
  (reglas: Reglas, parcial = false) =>
  (req: Request, res: Response, next: NextFunction) => {
    const { limpio, errores } = validarObjeto(req.body, reglas, parcial);
    if (errores.length > 0) return responderErrores(res, errores);
    req.body = limpio;
    next();
  };

export const validarId = (req: Request, res: Response, next: NextFunction) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return responderErrores(res, ['El id debe ser un número entero positivo']);
  }
  next();
};

export const validarCon =
  (fn: (body: any) => { limpio: any; errores: string[] }) =>
  (req: Request, res: Response, next: NextFunction) => {
    const { limpio, errores } = fn(req.body);
    if (errores.length > 0) return responderErrores(res, errores);
    req.body = limpio;
    next();
  };