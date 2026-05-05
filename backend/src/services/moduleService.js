import { moduleRepository } from '../repositories/moduleRepository.js';
import { testCaseRepository } from '../repositories/testCaseRepository.js';
import { generateTemplatesForModule } from './templateGenerator.js';
import { logger } from '../utils/logger.js';

export const moduleService = {
  async listByApplication(applicationId) {
    return moduleRepository.findByApplicationId(applicationId);
  },

  async getById(id) {
    return moduleRepository.findById(id);
  },

  async create(data, options = {}) {
    const { applicationId, name, description } = data;
    const mod = await moduleRepository.create({
      applicationId,
      name: name || data.moduleName,
      description: description || '',
    });
    if (options.autoGenerateTemplates !== false) {
      const prefixBase = (mod.name || '').replace(/\s+/g, '').toUpperCase().substring(0, 8);
      const nextId = await testCaseRepository.getNextTestCaseId(mod.applicationId, 'TC-' + prefixBase);
      const startIndex = parseInt(nextId.split('-').pop(), 10) || 1;
      const templates = generateTemplatesForModule({
        moduleName: mod.name,
        moduleId: mod._id,
        applicationId: mod.applicationId,
        releaseId: options.releaseId || null,
        author: options.author || '',
        startIndex,
      });
      await testCaseRepository.createMany(templates);
      logger.info(`Módulo creado con ${templates.length} casos de prueba generados`, mod._id);
    } else {
      logger.info('Módulo creado', mod._id);
    }
    return moduleRepository.findById(mod._id);
  },

  async update(id, data) {
    const mod = await moduleRepository.update(id, {
      ...(data.name != null && { name: data.name }),
      ...(data.description != null && { description: data.description }),
    });
    if (mod) logger.info('Módulo actualizado', id);
    return mod;
  },

  async delete(id) {
    const mod = await moduleRepository.findById(id);
    if (!mod) return false;
    const testCases = await testCaseRepository.findByModuleId(id);
    await Promise.all(testCases.map((tc) => testCaseRepository.delete(tc._id)));
    const deleted = await moduleRepository.delete(id);
    if (deleted) logger.info('Módulo eliminado', id);
    return deleted;
  },
};
