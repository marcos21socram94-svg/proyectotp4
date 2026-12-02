import { Router } from 'express';
import {
  listar,
  obtener,
  crear,
  actualizar,
  eliminar,
  reactivar,
  estadisticas,
} from '../controllers/proveedorController';
import { validarId } from '../validations/validador';
import { validarCrearProveedor, validarActualizarProveedor } from '../validations/proveedorValidation';

const router = Router();

router.get('/', listar);
router.get('/estadisticas', estadisticas);
router.get('/:id', validarId, obtener);
router.post('/', validarCrearProveedor, crear);
router.put('/:id', validarId, validarActualizarProveedor, actualizar);
router.patch('/:id/reactivar', validarId, reactivar);
router.delete('/:id', validarId, eliminar);

export default router;