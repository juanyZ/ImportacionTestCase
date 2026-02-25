import { testCaseService } from '../services/testCaseService.js';

export async function listTestCases(req, res, next) {
  try {
    const filters = {};
    if (req.query.applicationId) filters.applicationId = req.query.applicationId;
    if (req.query.moduleId) filters.moduleId = req.query.moduleId;
    if (req.query.releaseId) filters.releaseId = req.query.releaseId;
    if (req.query.status) filters.status = req.query.status;
    if (req.query.priority) filters.priority = req.query.priority;
    const skip = parseInt(req.query.skip, 10) || 0;
    const limit = Math.min(parseInt(req.query.limit, 10) || 50, 200);
    const { list, total } = await testCaseService.list(filters, { skip, limit, sort: { updatedAt: -1 } });
    res.json({ list, total });
  } catch (err) {
    next(err);
  }
}

export async function getTestCase(req, res, next) {
  try {
    const tc = await testCaseService.getById(req.params.id);
    if (!tc) return res.status(404).json({ error: 'Caso de prueba no encontrado' });
    res.json(tc);
  } catch (err) {
    next(err);
  }
}

export async function createTestCase(req, res, next) {
  try {
    const tc = await testCaseService.create(req.body);
    res.status(201).json(tc);
  } catch (err) {
    if (err.message === 'Módulo no encontrado') return res.status(400).json({ error: err.message });
    next(err);
  }
}

export async function updateTestCase(req, res, next) {
  try {
    const tc = await testCaseService.update(req.params.id, req.body);
    if (!tc) return res.status(404).json({ error: 'Caso de prueba no encontrado' });
    res.json(tc);
  } catch (err) {
    next(err);
  }
}

export async function deleteTestCase(req, res, next) {
  try {
    const deleted = await testCaseService.delete(req.params.id);
    if (!deleted) return res.status(404).json({ error: 'Caso de prueba no encontrado' });
    res.status(204).send();
  } catch (err) {
    next(err);
  }
}
