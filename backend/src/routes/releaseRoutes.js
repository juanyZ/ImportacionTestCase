import { Router } from 'express';
import * as ctrl from '../controllers/releaseController.js';

const router = Router({ mergeParams: true });
router.get('/', ctrl.listReleases);
router.get('/:id', ctrl.getRelease);
router.get('/:releaseId/executions', ctrl.listExecutions);
router.post('/', ctrl.createRelease);
router.put('/:id', ctrl.updateRelease);
router.delete('/:id', ctrl.deleteRelease);
router.post('/clone', ctrl.cloneTestCases);
router.post('/:releaseId/seed-from-modules', ctrl.seedFromModules);
export default router;
