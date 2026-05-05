import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { connectDatabase } from '../config/database.js';
import { applicationRepository } from '../repositories/applicationRepository.js';
import { moduleRepository } from '../repositories/moduleRepository.js';
import { importExportService } from '../services/importExportService.js';
import { logger } from '../utils/logger.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function ensureDemoApplication() {
  const name = 'Trading - Ejemplos';
  const existing = await applicationRepository.findAll({ name });
  if (existing.length > 0) return existing[0];
  return applicationRepository.create({
    name,
    description: 'Aplicación de ejemplo con casos de prueba importados desde CSV',
  });
}

async function ensureModule(applicationId, name, description = '') {
  const existing = await moduleRepository.findByApplicationId(applicationId);
  const found = existing.find((m) => m.name === name);
  if (found) return found;
  return moduleRepository.create({ applicationId, name, description });
}

async function importCsvForModule(applicationId, moduleId, filename) {
  const csvPath = path.resolve(__dirname, '..', '..', '..', 'ejemplos_importacion', filename);
  if (!fs.existsSync(csvPath)) {
    logger.warn(`No se encontró el archivo de ejemplo: ${csvPath}`);
    return;
  }
  const buffer = fs.readFileSync(csvPath);
  const result = await importExportService.importFromFile(buffer, {
    applicationId,
    moduleId,
    format: 'csv',
  });
  logger.info(
    `Importados ${result.imported} casos de prueba desde ${filename} para el módulo ${moduleId.toString()}`
  );
}

async function main() {
  try {
    await connectDatabase();
    logger.info('Base de datos conectada. Sembrando datos de ejemplo...');

    const app = await ensureDemoApplication();

    const modulesConfig = [
      {
        filename: 'ordenes_market_importar.csv',
        name: 'Órdenes Market',
        description: 'Casos de prueba de órdenes Market',
      },
      {
        filename: 'ordenes_limit_importar.csv',
        name: 'Órdenes Limit',
        description: 'Casos de prueba de órdenes Limit',
      },
      {
        filename: 'ordenes_futuras_importar.csv',
        name: 'Órdenes Futuras',
        description: 'Casos de prueba de órdenes Futuras',
      },
    ];

    for (const cfg of modulesConfig) {
      const mod = await ensureModule(app._id || app.id, cfg.name, cfg.description);
      await importCsvForModule(app._id || app.id, mod._id || mod.id, cfg.filename);
    }

    logger.info('Datos de ejemplo importados correctamente.');
  } catch (err) {
    logger.error('Error al sembrar datos de ejemplo:', err);
    process.exitCode = 1;
  } finally {
    // mongoose se cerrará al detener el proceso; aquí solo salimos.
    process.exit();
  }
}

main();

