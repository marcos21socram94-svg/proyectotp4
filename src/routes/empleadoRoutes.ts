import { Router } from 'express';
import {
  listar,
  obtener,
  crear,
  actualizar,
  eliminar,
  reactivar,
  estadisticas,
} from '../controllers/empleadoController';
import { validarId } from '../validations/validador';
import { validarCrearEmpleado, validarActualizarEmpleado } from '../validations/empleadoValidation';

const router = Router();

router.get('/', listar);
router.get('/estadisticas', estadisticas);
router.get('/:id', validarId, obtener);
router.post('/', validarCrearEmpleado, crear);
router.put('/:id', validarId, validarActualizarEmpleado, actualizar);
router.patch('/:id/reactivar', validarId, reactivar);
router.delete('/:id', validarId, eliminar);

export default router;