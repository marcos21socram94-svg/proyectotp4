import { Router } from 'express';
import {
  listar,
  obtener,
  crear,
  actualizar,
  cancelar,
  eliminar,
  estadisticas,
} from '../controllers/pedidoController';
import { exigirRol, resolverRol } from '../middlewares/authRol';
import { validarId } from '../validations/validador';
import {
  validarCrearPedido,
  validarActualizarPedido,
  validarCancelarPedido,
} from '../validations/pedidoValidation';

const router = Router();

router.use(resolverRol);

router.get('/', listar);
router.get('/estadisticas', exigirRol('ADMIN', 'VENDEDOR'), estadisticas);
router.get('/:id', validarId, obtener);
router.post('/', exigirRol('ADMIN', 'VENDEDOR'), validarCrearPedido, crear);
router.put('/:id', exigirRol('ADMIN', 'VENDEDOR', 'REPARTIDOR', 'DEPOSITO'), validarId, validarActualizarPedido, actualizar);
router.patch('/:id/cancelar', exigirRol('ADMIN', 'VENDEDOR'), validarId, validarCancelarPedido, cancelar);
router.delete('/:id', exigirRol('ADMIN'), validarId, eliminar);

export default router;