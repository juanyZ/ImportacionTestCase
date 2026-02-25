import { applicationService } from '../services/applicationService.js';

export async function listApplications(req, res, next) {
  try {
    const filters = {};
    if (req.query.status) filters.status = req.query.status;
    const list = await applicationService.list(filters);
    res.json(list);
  } catch (err) {
    next(err);
  }
}

export async function getApplication(req, res, next) {
  try {
    const app = await applicationService.getById(req.params.id);
    if (!app) return res.status(404).json({ error: 'Aplicación no encontrada' });
    res.json(app);
  } catch (err) {
    next(err);
  }
}

export async function createApplication(req, res, next) {
  try {
    const { name, description, status } = req.body;
    if (!name || !name.trim()) return res.status(400).json({ error: 'Nombre es requerido' });
    const app = await applicationService.create({ name: name.trim(), description, status });
    res.status(201).json(app);
  } catch (err) {
    next(err);
  }
}

export async function updateApplication(req, res, next) {
  try {
    const app = await applicationService.update(req.params.id, req.body);
    if (!app) return res.status(404).json({ error: 'Aplicación no encontrada' });
    res.json(app);
  } catch (err) {
    next(err);
  }
}

export async function deleteApplication(req, res, next) {
  try {
    const deleted = await applicationService.delete(req.params.id);
    if (!deleted) return res.status(404).json({ error: 'Aplicación no encontrada' });
    res.status(204).send();
  } catch (err) {
    next(err);
  }
}
