import { runSeedPlaywright } from '../services/seedPlaywrightService.js';

export async function seedPlaywright(req, res, next) {
  try {
    const result = await runSeedPlaywright();
    res.status(201).json({
      ok: true,
      message: `Aplicación "${result.appName}" y módulo "${result.moduleName}" listos. ${result.casosCreados} caso(s) creado(s) de ${result.totalCasos}.`,
      appId: result.appId,
    });
  } catch (err) {
    next(err);
  }
}
