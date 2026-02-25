import { Router } from 'express';
import { importTestCases, exportTestCases, uploadMiddleware } from '../controllers/importExportController.js';

const router = Router();
router.post('/import/testcases', uploadMiddleware, importTestCases);
router.get('/export/testcases', exportTestCases);
export default router;
