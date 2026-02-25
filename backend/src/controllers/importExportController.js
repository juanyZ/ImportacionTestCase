import multer from 'multer';
import { importExportService } from '../services/importExportService.js';

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 10 * 1024 * 1024 } });

export const uploadMiddleware = upload.single('file');

export async function importTestCases(req, res, next) {
  try {
    const file = req.file;
    const { applicationId, moduleId, releaseId, format } = req.body;
    if (!applicationId || !moduleId) {
      return res.status(400).json({ error: 'applicationId y moduleId son requeridos' });
    }
    let buffer = null;
    let detectedFormat = (format || '').toLowerCase();
    if (file && file.buffer) {
      buffer = file.buffer;
      if (!detectedFormat) {
        const ext = (file.originalname || '').split('.').pop().toLowerCase();
        if (ext === 'xlsx' || ext === 'xls') detectedFormat = 'xlsx';
        else if (ext === 'csv') detectedFormat = 'csv';
        else detectedFormat = buffer[0] === 0x50 ? 'xlsx' : 'csv';
      }
    }
    if (!buffer || buffer.length === 0) {
      return res.status(400).json({ error: 'No se envió archivo o está vacío' });
    }
    const result = await importExportService.importFromFile(buffer, {
      applicationId,
      moduleId,
      releaseId: releaseId || null,
      format: detectedFormat,
    });
    res.status(201).json(result);
  } catch (err) {
    next(err);
  }
}

export async function exportTestCases(req, res, next) {
  try {
    const filters = {};
    if (req.query.applicationId) filters.applicationId = req.query.applicationId;
    if (req.query.moduleId) filters.moduleId = req.query.moduleId;
    if (req.query.releaseId) filters.releaseId = req.query.releaseId;
    if (req.query.status) filters.status = req.query.status;
    if (req.query.priority) filters.priority = req.query.priority;
    const format = (req.query.format || 'xlsx').toLowerCase();
    if (!['xlsx', 'csv', 'json'].includes(format)) {
      return res.status(400).json({ error: 'Formato debe ser xlsx, csv o json' });
    }
    const { contentType, data, extension } = await importExportService.exportTestCases(filters, format);
    const filename = `testcases-${Date.now()}.${extension}`;
    res.setHeader('Content-Type', contentType);
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.send(data);
  } catch (err) {
    next(err);
  }
}
