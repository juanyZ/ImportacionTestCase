import path from 'path';
import fs from 'fs';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { fileURLToPath } from 'url';
import { logger } from '../utils/logger.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
let memoryServer = null;

const DEFAULT_URI = 'mongodb://localhost:27017/qa-testcases';

/** Carpeta donde se persiste la base de datos local (dentro del proyecto) */
const LOCAL_DB_PATH = path.join(__dirname, '..', '..', 'data', 'mongodb');

/** Indica si ya hay datos guardados en la carpeta (para no usar memoria y "perder" datos) */
function hasExistingData() {
  try {
    if (!fs.existsSync(LOCAL_DB_PATH)) return false;
    const files = fs.readdirSync(LOCAL_DB_PATH);
    return files.some((f) => f.startsWith('WiredTiger') || f === 'storage.bson');
  } catch {
    return false;
  }
}

/** Quita archivos de bloqueo si quedaron de un cierre brusco. Devuelve true si no había locks o se eliminaron. */
function tryRemoveLockFiles() {
  try {
    const lockPath = path.join(LOCAL_DB_PATH, 'WiredTiger.lock');
    const mongodLock = path.join(LOCAL_DB_PATH, 'mongod.lock');
    if (fs.existsSync(lockPath)) {
      fs.unlinkSync(lockPath);
      logger.info('WiredTiger.lock eliminado.');
    }
    if (fs.existsSync(mongodLock)) {
      fs.unlinkSync(mongodLock);
      logger.info('mongod.lock eliminado.');
    }
    return true;
  } catch (e) {
    logger.warn('No se pudo eliminar locks:', e.message);
    return false;
  }
}

function createPersistentServer() {
  return MongoMemoryServer.create({
    instance: {
      dbPath: LOCAL_DB_PATH,
      storageEngine: 'wiredTiger',
    },
  });
}

export async function connectDatabase() {
  try {
    const envUri = process.env.MONGODB_URI || '';

    if (envUri && envUri !== DEFAULT_URI) {
      await mongoose.connect(envUri);
      logger.info('MongoDB conectado correctamente (URI configurada)');
      return;
    }

    try {
      await mongoose.connect(DEFAULT_URI);
      logger.info('MongoDB conectado (localhost)');
      return;
    } catch (_) {
      logger.warn('MongoDB local no disponible, usando base de datos local persistente...');
    }

    fs.mkdirSync(LOCAL_DB_PATH, { recursive: true });
    const existingData = hasExistingData();
    let locksRemoved = true;
    if (existingData) {
      locksRemoved = tryRemoveLockFiles();
    }

    // Si hay locks que no se pudieron quitar, no usar dbPath (evita errores de mongodb-memory-server)
    const usePersistentPath = existingData && locksRemoved;

    const maxTries = usePersistentPath ? 3 : 2;
    let lastErr = null;

    for (let attempt = 1; attempt <= maxTries; attempt++) {
      try {
        memoryServer = usePersistentPath
          ? await createPersistentServer()
          : await MongoMemoryServer.create();
        if (usePersistentPath) {
          logger.info('MongoDB local persistente conectado en: ' + LOCAL_DB_PATH);
        } else {
          logger.warn(
            locksRemoved === false
              ? 'Base de datos persistente bloqueada (archivo en uso). Usando memoria. Cierra lo que use data/mongodb y reinicia para persistir.'
              : 'Usando MongoDB en memoria.'
          );
        }
        break;
      } catch (err) {
        lastErr = err;
        const isLockOrBusy =
          /lock|locked|EACCES|EPERM|busy|in use|otro proceso|SyntaxError|JSON|fassert|Mongod internal error/i.test(err.message || '') ||
          err.code === 'EPERM' ||
          err.code === 'EACCES';
        if (isLockOrBusy && attempt < maxTries && usePersistentPath) {
          tryRemoveLockFiles();
          await new Promise((r) => setTimeout(r, 500));
        } else if (usePersistentPath && !isLockOrBusy) {
          logger.error('No se pudo abrir la base de datos local. Error: ' + err.message);
          throw new Error(
            'No se pudo abrir la base de datos local. Cierra otros programas que usen el proyecto y vuelve a iniciar el backend.'
          );
        } else {
          logger.warn('Persistencia no disponible, usando memoria: ' + (err.message || ''));
          memoryServer = await MongoMemoryServer.create();
          break;
        }
      }
    }

    if (!memoryServer) {
      if (usePersistentPath) throw lastErr;
      memoryServer = await MongoMemoryServer.create();
    }

    const memoryUri = memoryServer.getUri();
    await mongoose.connect(memoryUri);
  } catch (error) {
    logger.error('Error conectando a MongoDB:', error);
    throw error;
  }
}

mongoose.connection.on('disconnected', () => {
  logger.warn('MongoDB desconectado');
});

process.on('SIGINT', async () => {
  if (memoryServer) await memoryServer.stop(false);
});
