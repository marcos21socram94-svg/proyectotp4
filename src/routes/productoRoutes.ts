import { Router } from 'express';
import {
  listar,
  obtener,
  crear,
  actualizar,
  cambiarProveedor,
  eliminar,
  reactivar,
  ajustarPrecios,
  estadisticas,
} from '../controllers/productoController';
import { validarId } from '../validations/validador';
import {
  validarCrearProducto,
  validarActualizarProducto,
  validarCambioProveedor,
  validarAjustePrecios,
} from '../validations/productoValidation';

const router = Router();

router.get('/', listar);
router.get('/estadisticas', estadisticas);
router.get('/:id', validarId, obtener);
router.post('/', validarCrearProducto, crear);
router.post('/ajustar-precios', validarAjustePrecios, ajustarPrecios);
router.put('/:id', validarId, validarActualizarProducto, actualizar);
router.patch('/:id/proveedor', validarId, validarCambioProveedor, cambiarProveedor);
router.patch('/:id/reactivar', validarId, reactivar);
router.delete('/:id', validarId, eliminar);

export default router;