import { applicationRepository } from '../repositories/applicationRepository.js';
import { moduleRepository } from '../repositories/moduleRepository.js';
import { releaseRepository } from '../repositories/releaseRepository.js';
import { testCaseRepository } from '../repositories/testCaseRepository.js';
import { generateTemplatesForModule } from './templateGenerator.js';
import { logger } from '../utils/logger.js';

export const applicationService = {
  async list(filters = {}) {
    const applications = await applicationRepository.findAll(filters);
    const withCounts = await Promise.all(
      applications.map(async (app) => {
        const [modulesCount, releasesCount, testCasesCount] = await Promise.all([
          moduleRepository.findByApplicationId(app._id).then((m) => m.length),
          releaseRepository.findByApplicationId(app._id).then((r) => r.length),
          testCaseRepository.count({ applicationId: app._id }),
        ]);
        return { ...app, modulesCount, releasesCount, testCasesCount };
      })
    );
    return withCounts;
  },

  async getById(id) {
    const app = await applicationRepository.findById(id);
    if (!app) return null;
    const [modules, releases, testCasesCount] = await Promise.all([
      moduleRepository.findByApplicationId(id),
      releaseRepository.findByApplicationId(id),
      testCaseRepository.count({ applicationId: id }),
    ]);
    return { ...app, modules, releases, testCasesCount };
  },

  async create(data) {
    const app = await applicationRepository.create({
      name: data.name,
      description: data.description || '',
      status: data.status || 'active',
    });
    logger.info('Aplicación creada', app._id);
    return app;
  },

  async update(id, data) {
    const app = await applicationRepository.update(id, {
      ...(data.name != null && { name: data.name }),
      ...(data.description != null && { description: data.description }),
      ...(data.status != null && { status: data.status }),
    });
    if (!app) return null;
    logger.info('Aplicación actualizada', id);
    return app;
  },

  async delete(id) {
    await Promise.all([
      moduleRepository.deleteByApplicationId(id),
      releaseRepository.deleteByApplicationId(id),
      testCaseRepository.find({ applicationId: id }).then((list) =>
        Promise.all(list.map((tc) => testCaseRepository.delete(tc._id)))
      ),
    ]);
    const deleted = await applicationRepository.delete(id);
    if (deleted) logger.info('Aplicación eliminada', id);
    return deleted;
  },
};
