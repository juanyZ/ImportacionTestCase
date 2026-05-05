import { spawn } from 'child_process';
import path from 'path';
import { fileURLToPath } from 'url';
import { releaseService } from '../services/releaseService.js';
import { setRunning, getStatus } from '../utils/playwrightRunState.js';
import { logger } from '../utils/logger.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = path.join(__dirname, '..', '..', '..');
const RUN_SCRIPT = path.join(PROJECT_ROOT, 'e2e', 'run-release.js');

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

export async function removeModuleFromRelease(req, res, next) {
  try {
    const { releaseId, moduleId } = req.params;
    const result = await releaseService.removeModuleFromRelease(releaseId, moduleId);
    if (result.error) return res.status(404).json({ error: result.error });
    res.json(result);
  } catch (err) {
    next(err);
  }
}

/** Lanza Playwright en segundo plano para este release. POST body: { baseUrl } */
export async function runPlaywright(req, res, next) {
  try {
    const { applicationId, releaseId } = req.params;
    const { baseUrl } = req.body || {};
    const release = await releaseService.getById(releaseId);
    if (!release) return res.status(404).json({ error: 'Release no encontrado' });
    if (!baseUrl || typeof baseUrl !== 'string' || !baseUrl.trim()) {
      return res.status(400).json({ error: 'baseUrl es requerido (URL de la aplicación bajo prueba)' });
    }

    const running = getStatus(releaseId).running;
    if (running) {
      return res.status(409).json({ error: 'Ya hay una ejecución de Playwright en curso para este release' });
    }

    const protocol = req.protocol || 'http';
    const host = req.get('host') || `localhost:${process.env.PORT || 4000}`;
    const qaApiUrl = process.env.QA_PUBLIC_URL || `${protocol}://${host}`;

    setRunning(releaseId, true);

    const child = spawn(
      process.execPath,
      [RUN_SCRIPT],
      {
        cwd: PROJECT_ROOT,
        env: {
          ...process.env,
          APPLICATION_ID: applicationId,
          RELEASE_ID: releaseId,
          APP_BASE_URL: baseUrl.trim(),
          QA_API_URL: qaApiUrl,
        },
        stdio: ['ignore', 'pipe', 'pipe'],
      }
    );

    child.stdout?.on('data', (chunk) => logger.info('[Playwright]', chunk.toString().trim()));
    child.stderr?.on('data', (chunk) => logger.warn('[Playwright]', chunk.toString().trim()));
    child.on('close', (code) => {
      setRunning(releaseId, false);
      logger.info(`Playwright finalizó para release ${releaseId} con código ${code}`);
    });
    child.on('error', (err) => {
      setRunning(releaseId, false);
      logger.error('Error al iniciar Playwright:', err);
    });

    res.status(202).json({ started: true, message: 'Ejecución de Playwright iniciada. Los resultados se actualizarán en la lista de casos.' });
  } catch (err) {
    next(err);
  }
}

/** Estado de la ejecución Playwright para este release */
export async function getPlaywrightRunStatus(req, res, next) {
  try {
    const { releaseId } = req.params;
    const release = await releaseService.getById(releaseId);
    if (!release) return res.status(404).json({ error: 'Release no encontrado' });
    const status = getStatus(releaseId);
    res.json(status);
  } catch (err) {
    next(err);
  }
}
