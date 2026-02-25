/**
 * Elimina los archivos de lock de la base MongoDB persistente.
 * Ejecutar con el backend DETENIDO para poder borrar los locks y que al reiniciar cargue tus datos.
 *
 * npm run clean-locks
 */
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const LOCAL_DB_PATH = path.join(__dirname, '..', 'data', 'mongodb');
const LOCKS = ['WiredTiger.lock', 'mongod.lock'];

console.log('Carpeta de datos:', LOCAL_DB_PATH);

if (!fs.existsSync(LOCAL_DB_PATH)) {
  console.log('No existe la carpeta de datos. Nada que limpiar.');
  process.exit(0);
}

let ok = true;
for (const file of LOCKS) {
  const full = path.join(LOCAL_DB_PATH, file);
  if (fs.existsSync(full)) {
    try {
      fs.unlinkSync(full);
      console.log('Eliminado:', file);
    } catch (e) {
      console.error('No se pudo eliminar', file, '-', e.message);
      console.error('Asegurate de tener el backend DETENIDO (Ctrl+C) y volvé a ejecutar: npm run clean-locks');
      ok = false;
    }
  }
}

if (ok) {
  console.log('Listo. Iniciá el backend de nuevo (npm start o npm run dev) para que cargue tus datos.');
}

process.exit(ok ? 0 : 1);
