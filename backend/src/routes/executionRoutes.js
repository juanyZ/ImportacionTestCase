import { Router } from 'express';
import * as ctrl from '../controllers/executionController.js';

const router = Router();
router.put('/:id', ctrl.updateExecution);
export default router;
