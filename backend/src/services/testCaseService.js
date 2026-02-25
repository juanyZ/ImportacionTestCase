import { testCaseRepository } from '../repositories/testCaseRepository.js';
import { moduleRepository } from '../repositories/moduleRepository.js';
import { generateStandardTemplate } from './templateGenerator.js';
import { logger } from '../utils/logger.js';

export const testCaseService = {
  async list(filters = {}, options = {}) {
    const total = await testCaseRepository.count(filters);
    const list = await testCaseRepository.find(filters, options);
    return { list, total };
  },

  async getById(id) {
    return testCaseRepository.findById(id);
  },

  async create(data) {
    const { moduleId, applicationId, releaseId } = data;
    const mod = await moduleRepository.findById(moduleId);
    if (!mod) throw new Error('Módulo no encontrado');
    const prefix = (mod.name || 'TC').replace(/\s+/g, '').toUpperCase().substring(0, 8);
    const testCaseId =
      data.testCaseId ||
      (await testCaseRepository.getNextTestCaseId(applicationId, prefix));
    const template = generateStandardTemplate({
      ...data,
      testCaseId,
      moduleId,
      applicationId,
      releaseId: releaseId || null,
    });
    const tc = await testCaseRepository.create(template);
    logger.info('Caso de prueba creado', tc._id);
    return tc;
  },

  async update(id, data) {
    const allowed = [
      'title', 'description', 'preconditions', 'steps', 'testData',
      'expectedResult', 'actualResult', 'status', 'priority', 'severity',
      'testType', 'releaseId', 'author',
    ];
    const update = {};
    for (const key of allowed) {
      if (data[key] !== undefined) update[key] = data[key];
    }
    const tc = await testCaseRepository.update(id, update);
    if (tc) logger.info('Caso de prueba actualizado', id);
    return tc;
  },

  async delete(id) {
    const deleted = await testCaseRepository.delete(id);
    if (deleted) logger.info('Caso de prueba eliminado', id);
    return deleted;
  },
};
