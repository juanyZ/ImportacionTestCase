import { moduleService } from '../services/moduleService.js';

export async function listModules(req, res, next) {
  try {
    const { applicationId } = req.params;
    const list = await moduleService.listByApplication(applicationId);
    res.json(list);
  } catch (err) {
    next(err);
  }
}

export async function getModule(req, res, next) {
  try {
    const mod = await moduleService.getById(req.params.id);
    if (!mod) return res.status(404).json({ error: 'Módulo no encontrado' });
    res.json(mod);
  } catch (err) {
    next(err);
  }
}

export async function createModule(req, res, next) {
  try {
    const { applicationId } = req.params;
    const { name, moduleName, description, autoGenerateTemplates, releaseId, author } = req.body;
    const finalName = (name || moduleName || '').trim();
    if (!finalName) return res.status(400).json({ error: 'Nombre del módulo es requerido' });
    const mod = await moduleService.create(
      { applicationId, name: finalName, description },
      { autoGenerateTemplates: autoGenerateTemplates !== false, releaseId, author }
    );
    res.status(201).json(mod);
  } catch (err) {
    if (err.code === 11000) {
      return res.status(400).json({ error: 'Ya existe un módulo con ese nombre en esta aplicación.' });
    }
    next(err);
  }
}

export async function updateModule(req, res, next) {
  try {
    const mod = await moduleService.update(req.params.id, req.body);
    if (!mod) return res.status(404).json({ error: 'Módulo no encontrado' });
    res.json(mod);
  } catch (err) {
    next(err);
  }
}

export async function deleteModule(req, res, next) {
  try {
    const deleted = await moduleService.delete(req.params.id);
    if (!deleted) return res.status(404).json({ error: 'Módulo no encontrado' });
    res.status(204).send();
  } catch (err) {
    next(err);
  }
}
