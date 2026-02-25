import { releaseService } from '../services/releaseService.js';

export async function listReleases(req, res, next) {
  try {
    const { applicationId } = req.params;
    const list = await releaseService.listByApplication(applicationId);
    res.json(list);
  } catch (err) {
    next(err);
  }
}

export async function getRelease(req, res, next) {
  try {
    const release = await releaseService.getById(req.params.id);
    if (!release) return res.status(404).json({ error: 'Release no encontrado' });
    res.json(release);
  } catch (err) {
    next(err);
  }
}

export async function createRelease(req, res, next) {
  try {
    const { applicationId } = req.params;
    const { version, description, releaseDate } = req.body;
    if (!version || !version.trim()) return res.status(400).json({ error: 'Versión es requerida' });
    const release = await releaseService.create({
      applicationId,
      version: version.trim(),
      description,
      releaseDate,
    });
    res.status(201).json(release);
  } catch (err) {
    next(err);
  }
}

export async function updateRelease(req, res, next) {
  try {
    const release = await releaseService.update(req.params.id, req.body);
    if (!release) return res.status(404).json({ error: 'Release no encontrado' });
    res.json(release);
  } catch (err) {
    next(err);
  }
}

export async function deleteRelease(req, res, next) {
  try {
    const deleted = await releaseService.delete(req.params.id);
    if (!deleted) return res.status(404).json({ error: 'Release no encontrado' });
    res.status(204).send();
  } catch (err) {
    next(err);
  }
}

export async function cloneTestCases(req, res, next) {
  try {
    const { sourceReleaseId, targetReleaseId } = req.body;
    if (!sourceReleaseId || !targetReleaseId) {
      return res.status(400).json({ error: 'sourceReleaseId y targetReleaseId son requeridos' });
    }
    const result = await releaseService.cloneTestCasesFromRelease(sourceReleaseId, targetReleaseId);
    if (result.error) return res.status(400).json({ error: result.error });
    res.json(result);
  } catch (err) {
    next(err);
  }
}

export async function seedFromModules(req, res, next) {
  try {
    const { releaseId } = req.params;
    const release = await releaseService.getById(releaseId);
    if (!release) return res.status(404).json({ error: 'Release no encontrado' });
    const result = await releaseService.seedReleaseFromModules(releaseId);
    if (result.error) return res.status(400).json({ error: result.error });
    res.json(result);
  } catch (err) {
    next(err);
  }
}

export async function listExecutions(req, res, next) {
  try {
    const { releaseId } = req.params;
    const release = await releaseService.getById(releaseId);
    if (!release) return res.status(404).json({ error: 'Release no encontrado' });
    const list = await releaseService.listExecutionsForRelease(releaseId);
    res.json({ list, total: list.length });
  } catch (err) {
    next(err);
  }
}
