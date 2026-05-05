import { releaseRepository } from '../repositories/releaseRepository.js';
import { testCaseRepository } from '../repositories/testCaseRepository.js';
import { executionRepository } from '../repositories/executionRepository.js';
import { logger } from '../utils/logger.js';

export const releaseService = {
  async listByApplication(applicationId) {
    return releaseRepository.findByApplicationId(applicationId);
  },

  async getById(id) {
    return releaseRepository.findById(id);
  },

  async create(data) {
    const release = await releaseRepository.create({
      applicationId: data.applicationId,
      version: data.version,
      description: data.description || '',
      releaseDate: data.releaseDate ? new Date(data.releaseDate) : null,
    });
    logger.info('Release creado', release._id);
    return release;
  },

  async update(id, data) {
    const release = await releaseRepository.update(id, {
      ...(data.version != null && { version: data.version }),
      ...(data.description != null && { description: data.description }),
      ...(data.releaseDate != null && { releaseDate: data.releaseDate ? new Date(data.releaseDate) : null }),
    });
    if (release) logger.info('Release actualizado', id);
    return release;
  },

  async delete(id) {
    await executionRepository.deleteByReleaseId(id);
    const { TestCase } = await import('../models/TestCase.js');
    await TestCase.updateMany({ releaseId: id }, { $set: { releaseId: null } });
    const deleted = await releaseRepository.delete(id);
    if (deleted) logger.info('Release eliminado', id);
    return deleted;
  },

  /** Crea ejecuciones (reutiliza casos de módulos) sin duplicar TestCase */
  async seedReleaseFromModules(releaseId) {
    const release = await releaseRepository.findById(releaseId);
    if (!release) return { seeded: 0, error: 'Release no encontrado' };
    const templates = await testCaseRepository.find({
      applicationId: release.applicationId,
      releaseId: null,
    }, { limit: 2000 });
    if (templates.length === 0) return { seeded: 0 };
    let created = 0;
    for (const tc of templates) {
      const existing = await executionRepository.findByTestCaseAndRelease(tc._id, releaseId);
      if (existing) continue;
      await executionRepository.create({
        testCaseId: tc._id,
        releaseId,
        applicationId: release.applicationId,
        status: 'Not Run',
        actualResult: '',
      });
      created++;
    }
    logger.info(`Release ${releaseId}: ${created} ejecuciones creadas (reutilizando casos de módulos)`);
    return { seeded: created };
  },

  /** Lista ejecuciones del release (caso + estado por release) */
  async listExecutionsForRelease(releaseId) {
    return executionRepository.findByReleaseId(releaseId, { sort: { createdAt: 1 } });
  },

  /** Quita del release todas las ejecuciones de un módulo (el módulo sigue en la aplicación) */
  async removeModuleFromRelease(releaseId, moduleId) {
    const release = await releaseRepository.findById(releaseId);
    if (!release) return { deleted: 0, error: 'Release no encontrado' };
    const deleted = await executionRepository.deleteByReleaseIdAndModuleId(releaseId, moduleId);
    logger.info(`Release ${releaseId}: eliminadas ${deleted} ejecuciones del módulo ${moduleId}`);
    return { deleted };
  },

  async cloneTestCasesFromRelease(sourceReleaseId, targetReleaseId) {
    const source = await releaseRepository.findById(sourceReleaseId);
    const target = await releaseRepository.findById(targetReleaseId);
    if (!source || !target) return { cloned: 0, error: 'Release no encontrado' };
    if (source.applicationId.toString() !== target.applicationId.toString()) {
      return { cloned: 0, error: 'Releases deben ser de la misma aplicación' };
    }
    const sourceExecutions = await executionRepository.findByReleaseId(sourceReleaseId);
    let created = 0;
    for (const ex of sourceExecutions) {
      const existing = await executionRepository.findByTestCaseAndRelease(ex.testCaseId?._id || ex.testCaseId, targetReleaseId);
      if (existing) continue;
      await executionRepository.create({
        testCaseId: ex.testCaseId?._id || ex.testCaseId,
        releaseId: targetReleaseId,
        applicationId: target.applicationId,
        status: 'Not Run',
        actualResult: '',
      });
      created++;
    }
    logger.info(`Clonadas ${created} ejecuciones entre releases (reutilizando mismos casos)`);
    return { cloned: created };
  },
};
