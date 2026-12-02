import { Router } from 'express';
import {
  listar,
  obtener,
  crear,
  actualizar,
  eliminar,
  reactivar,
  estadisticas,
} from '../controllers/envioController';
import { validarId } from '../validations/validador';
import { validarCrearEnvio, validarActualizarEnvio } from '../validations/envioValidation';

const router = Router();

router.get('/', listar);
router.get('/estadisticas', estadisticas);
router.get('/:id', validarId, obtener);
router.post('/', validarCrearEnvio, crear);
router.put('/:id', validarId, validarActualizarEnvio, actualizar);
router.patch('/:id/reactivar', validarId, reactivar);
router.delete('/:id', validarId, eliminar);

export default router;