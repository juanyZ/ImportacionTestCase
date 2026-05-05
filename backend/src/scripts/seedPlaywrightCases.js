/**
 * Crea la aplicación "Demo Playwright" y casos listos para Playwright (misma lógica que POST /api/seed/playwright).
 * Ejecutar con el backend APAGADO para usar la misma base: npm run seed:playwright
 * Si el backend está encendido, usá el botón "Crear Demo Playwright" en el Dashboard.
 */
import { connectDatabase } from '../config/database.js';
import { runSeedPlaywright } from '../services/seedPlaywrightService.js';
import { logger } from '../utils/logger.js';

async function main() {
  try {
    await connectDatabase();
    const result = await runSeedPlaywright();
    logger.info(`Listo. App "${result.appName}", módulo "${result.moduleName}". ${result.casosCreados} caso(s) creado(s).`);
  } catch (err) {
    logger.error('Error:', err);
    process.exitCode = 1;
  } finally {
    process.exit();
  }
}

main();
