/// En categoriaRoutes.ts se definen las rutas de la entidad Categoría, que se encargan de recibir
// las peticiones HTTP, invocar a los controladores correspondientes y devolver las respuestas. 
// Se aplican middlewares de validación de parámetros y de autorización según el rol del empleado.
import { Router } from 'express';
import {
  listar,
  obtener,
  crear,
  actualizar,
  eliminar,
  reactivar,
  estadisticas,
} from '../controllers/categoriaController';
import { validarId } from '../validations/validador';
import { validarCrearCategoria, validarActualizarCategoria } from '../validations/categoriaValidation';

const router = Router();

router.get('/', listar);
router.get('/estadisticas', estadisticas);
router.get('/:id', validarId, obtener);
router.post('/', validarCrearCategoria, crear);
router.put('/:id', validarId, validarActualizarCategoria, actualizar);
router.patch('/:id/reactivar', validarId, reactivar);
router.delete('/:id', validarId, eliminar);

export default router;