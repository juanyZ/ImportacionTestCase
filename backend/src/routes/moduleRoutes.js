import { Router } from 'express';
import * as ctrl from '../controllers/moduleController.js';

const router = Router({ mergeParams: true });
router.get('/', ctrl.listModules);
router.get('/:id', ctrl.getModule);
router.post('/', ctrl.createModule);
router.put('/:id', ctrl.updateModule);
router.delete('/:id', ctrl.deleteModule);
export default router;
