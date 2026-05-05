/**
 * Lógica para crear la aplicación "Demo Playwright" y casos listos para Playwright.
 * Usado por el script seedPlaywrightCases.js y por POST /api/seed/playwright.
 */
import { applicationRepository } from '../repositories/applicationRepository.js';
import { moduleRepository } from '../repositories/moduleRepository.js';
import { testCaseRepository } from '../repositories/testCaseRepository.js';

const APP_NAME = 'Demo Playwright';
const MODULE_NAME = 'Casos listos para Playwright';

const CASOS_PLAYWRIGHT = [
  { testCaseId: 'PW-001', title: 'Navegar a la página principal', description: 'Abre la URL base y verifica que la página carga.', steps: [{ order: 1, action: 'goto /', expected: 'assert visible body' }], priority: 'High', testType: 'functional' },
  { testCaseId: 'PW-002', title: 'Verificar que la URL responde', description: 'Comprueba que la URL contiene http (página cargada).', steps: [{ order: 1, action: 'goto /', expected: 'assert url contains http' }], priority: 'High', testType: 'functional' },
  { testCaseId: 'PW-003', title: 'Esperar carga y verificar cuerpo visible', description: 'Da tiempo a que cargue y comprueba que el body está visible.', steps: [{ order: 1, action: 'goto /', expected: '' }, { order: 2, action: 'wait 1500', expected: 'assert visible body' }], priority: 'Medium', testType: 'functional' },
  { testCaseId: 'PW-004', title: 'Verificar que existe un enlace o contenido', description: 'Comprueba que hay al menos un enlace o el body en la página.', steps: [{ order: 1, action: 'goto /', expected: '' }, { order: 2, action: 'wait 1000', expected: 'assert visible body' }], priority: 'Medium', testType: 'validation' },
  { testCaseId: 'PW-005', title: 'Navegar a ruta / y comprobar título', description: 'Entra a la home y verifica que la página tiene contenido visible.', steps: [{ order: 1, action: 'goto /', expected: 'assert visible body' }], priority: 'High', testType: 'functional' },
];

export async function runSeedPlaywright() {
  let app = (await applicationRepository.findAll({ name: APP_NAME }))[0];
  if (!app) {
    app = await applicationRepository.create({
      name: APP_NAME,
      description: 'Aplicación de ejemplo con casos ya escritos en el DSL de Playwright (goto, assert, etc.).',
    });
  }

  const modules = await moduleRepository.findByApplicationId(app._id);
  let mod = modules.find((m) => m.name === MODULE_NAME);
  if (!mod) {
    mod = await moduleRepository.create({
      applicationId: app._id,
      name: MODULE_NAME,
      description: 'Casos con pasos en formato Playwright. Podés editarlos o agregar más.',
    });
  }

  let creados = 0;
  for (const c of CASOS_PLAYWRIGHT) {
    const existing = await testCaseRepository.find({ applicationId: app._id, testCaseId: c.testCaseId }, { limit: 1 });
    if (existing.length > 0) continue;
    await testCaseRepository.create({
      applicationId: app._id,
      moduleId: mod._id,
      releaseId: null,
      testCaseId: c.testCaseId,
      title: c.title,
      description: c.description || '',
      preconditions: '',
      steps: c.steps,
      expectedResult: '',
      status: 'Not Run',
      priority: c.priority || 'Medium',
      severity: '',
      testType: c.testType || 'functional',
      author: 'Seed Playwright',
    });
    creados++;
  }

  return { appId: app._id, appName: APP_NAME, moduleName: MODULE_NAME, casosCreados: creados, totalCasos: CASOS_PLAYWRIGHT.length };
}
