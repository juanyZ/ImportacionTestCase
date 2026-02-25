import { executionRepository } from '../repositories/executionRepository.js';

export async function updateExecution(req, res, next) {
  try {
    const { id } = req.params;
    const { status, actualResult } = req.body;
    const data = {};
    if (status !== undefined) data.status = status;
    if (actualResult !== undefined) data.actualResult = actualResult;
    const updated = await executionRepository.update(id, data);
    if (!updated) return res.status(404).json({ error: 'Ejecución no encontrada' });
    res.json(updated);
  } catch (err) {
    next(err);
  }
}
