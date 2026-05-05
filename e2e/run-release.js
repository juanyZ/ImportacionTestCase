/**
 * Ejecuta con Playwright los casos de uso del release que indiques.
 * Configuración: archivo e2e/.env, variables de entorno o argumentos --app --release --url.
 */

import { readFileSync, existsSync } from 'fs';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';
import { chromium } from 'playwright';
import { runSteps } from './steps-interpreter.js';

const __dirname = dirname(fileURLToPath(import.meta.url));

// Cargar e2e/.env si existe (sin dependencia dotenv)
function loadEnv() {
  const envPath = join(__dirname, '.env');
  if (!existsSync(envPath)) return;
  const content = readFileSync(envPath, 'utf8');
  for (const line of content.split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].trim().replace(/^["']|["']$/g, '');
  }
}
loadEnv();

// Argumentos CLI: --app=id --release=id --url=... --api=... --headed
const args = process.argv.slice(2);
for (const arg of args) {
  if (arg === '--headed') continue;
  const m = arg.match(/^--(app|release|url|api)=(.+)$/);
  if (m) {
    if (m[1] === 'app') process.env.APPLICATION_ID = m[2];
    else if (m[1] === 'release') process.env.RELEASE_ID = m[2];
    else if (m[1] === 'url') process.env.APP_BASE_URL = m[2];
    else if (m[1] === 'api') process.env.QA_API_URL = m[2];
  }
}

const QA_API_URL = process.env.QA_API_URL || 'http://localhost:4000';
const APP_BASE_URL = process.env.APP_BASE_URL || 'http://localhost:5173';
const APPLICATION_ID = process.env.APPLICATION_ID;
const RELEASE_ID = process.env.RELEASE_ID;
const HEADED = process.argv.includes('--headed');

if (!APPLICATION_ID || !RELEASE_ID) {
  console.error('Indicá aplicación y release. Opciones:');
  console.error('  1) Archivo e2e/.env con APPLICATION_ID, RELEASE_ID, APP_BASE_URL');
  console.error('  2) Variables: APPLICATION_ID=... RELEASE_ID=... APP_BASE_URL=...');
  console.error('  3) Argumentos: --app=ID --release=ID --url=URL_BASE_DE_LA_APP');
  console.error('');
  console.error('Ejemplo: node run-release.js --app=673abc... --release=673def... --url=https://mi-app.com');
  console.error('Con navegador visible: node run-release.js --app=... --release=... --url=... --headed');
  process.exit(1);
}

const api = (path, options = {}) => {
  const url = path.startsWith('http') ? path : `${QA_API_URL}/api${path}`;
  return fetch(url, {
    ...options,
    headers: { 'Content-Type': 'application/json', ...options.headers },
  }).then(async (res) => {
    if (res.status === 204) return null;
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || res.statusText || res.status);
    return data;
  });
};

async function main() {
  console.log('Obteniendo ejecuciones del release...');
  const { list = [] } = await api(
    `/applications/${APPLICATION_ID}/releases/${RELEASE_ID}/executions`
  );
  if (list.length === 0) {
    console.log('No hay casos en este release. Cargá casos desde módulos en la app QA.');
    return;
  }

  console.log(`Ejecutando ${list.length} caso(s) contra ${APP_BASE_URL} (headed: ${HEADED})...\n`);

  const browser = await chromium.launch({ headless: !HEADED });
  const context = await browser.newContext({ baseURL: APP_BASE_URL });
  const page = await context.newPage();

  let passed = 0;
  let failed = 0;
  let blocked = 0;

  for (const execution of list) {
    const tc = execution.testCaseId;
    if (!tc) {
      blocked++;
      await api(`/executions/${execution._id}`, {
        method: 'PUT',
        body: JSON.stringify({ status: 'Blocked', actualResult: 'Caso de prueba no encontrado' }),
      });
      continue;
    }

    const steps = tc.steps || [];
    const title = tc.title || tc.testCaseId || execution._id;
    const testCaseId = tc.testCaseId || tc._id;

    if (steps.length === 0) {
      console.log(`⏭ ${testCaseId} - ${title}: sin pasos, marcado Blocked`);
      blocked++;
      await api(`/executions/${execution._id}`, {
        method: 'PUT',
        body: JSON.stringify({ status: 'Blocked', actualResult: 'Sin pasos definidos para automatizar' }),
      });
      continue;
    }

    try {
      await runSteps(page, steps, APP_BASE_URL, tc.testData);
      await api(`/executions/${execution._id}`, {
        method: 'PUT',
        body: JSON.stringify({ status: 'Passed', actualResult: '' }),
      });
      passed++;
      console.log(`✅ ${testCaseId} - ${title}`);
    } catch (err) {
      const msg = err.message || String(err);
      await api(`/executions/${execution._id}`, {
        method: 'PUT',
        body: JSON.stringify({ status: 'Failed', actualResult: msg.slice(0, 500) }),
      });
      failed++;
      console.log(`❌ ${testCaseId} - ${title}`);
      console.log(`   ${msg.slice(0, 120)}${msg.length > 120 ? '...' : ''}`);
    }
  }

  await browser.close();

  console.log('\n--- Resumen ---');
  console.log(`Passed: ${passed}, Failed: ${failed}, Blocked: ${blocked}`);
  console.log('Estados actualizados en la app QA.');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
