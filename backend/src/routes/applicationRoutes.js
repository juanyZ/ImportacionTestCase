import { Router } from 'express';
import * as ctrl from '../controllers/applicationController.js';

const router = Router();
router.get('/', ctrl.listApplications);
router.get('/:id', ctrl.getApplication);
router.post('/', ctrl.createApplication);
router.put('/:id', ctrl.updateApplication);
router.delete('/:id', ctrl.deleteApplication);
export default router;
