import { Router } from 'express';
import * as ctrl from '../controllers/releaseController.js';

const router = Router({ mergeParams: true });
router.get('/', ctrl.listReleases);
router.get('/:releaseId/run-playwright/status', ctrl.getPlaywrightRunStatus);
router.get('/:releaseId/executions', ctrl.listExecutions);
router.get('/:id', ctrl.getRelease);
router.post('/:releaseId/run-playwright', ctrl.runPlaywright);
router.post('/', ctrl.createRelease);
router.put('/:id', ctrl.updateRelease);
router.delete('/:id', ctrl.deleteRelease);
router.post('/clone', ctrl.cloneTestCases);
router.post('/:releaseId/seed-from-modules', ctrl.seedFromModules);
router.delete('/:releaseId/modules/:moduleId', ctrl.removeModuleFromRelease);
export default router;
