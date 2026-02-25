import { Router } from 'express';
import * as ctrl from '../controllers/testCaseController.js';

const router = Router();
router.get('/', ctrl.listTestCases);
router.get('/:id', ctrl.getTestCase);
router.post('/', ctrl.createTestCase);
router.put('/:id', ctrl.updateTestCase);
router.delete('/:id', ctrl.deleteTestCase);
export default router;
