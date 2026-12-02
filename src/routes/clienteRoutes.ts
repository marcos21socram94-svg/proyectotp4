import { Router } from 'express';
import {
  listar,
  obtener,
  crear,
  actualizar,
  eliminar,
  reactivar,
  estadisticas,
} from '../controllers/clienteController';
import { validarId } from '../validations/validador';
import { validarCrearCliente, validarActualizarCliente } from '../validations/clienteValidation';

const router = Router();

router.get('/', listar);
router.get('/estadisticas', estadisticas);
router.get('/:id', validarId, obtener);
router.post('/', validarCrearCliente, crear);
router.put('/:id', validarId, validarActualizarCliente, actualizar);
router.patch('/:id/reactivar', validarId, reactivar);
router.delete('/:id', validarId, eliminar);

export default router;