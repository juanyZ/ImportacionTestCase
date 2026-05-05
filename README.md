# Plataforma de Gestión y Generación de Casos de Prueba QA

Aplicación web full-stack para gestionar aplicaciones bajo prueba, módulos, releases y casos de prueba QA, con generación automática de templates, importación desde Excel/CSV/TXT y exportación en múltiples formatos.

## Stack

- **Backend:** Node.js, Express, MongoDB (Mongoose)
- **Frontend:** React 18, Vite, React Router
- **Arquitectura:** API REST + SPA desacoplada

## Estructura del proyecto

```
proyecto Casos de uso QA/
├── backend/
│   ├── src/
│   │   ├── config/          # Base de datos
│   │   ├── controllers/     # Controladores HTTP
│   │   ├── middleware/      # Manejo de errores
│   │   ├── models/          # Modelos MongoDB (Application, Module, Release, TestCase)
│   │   ├── repositories/    # Capa de acceso a datos
│   │   ├── routes/          # Rutas Express
│   │   ├── services/        # Lógica de negocio (incl. templateGenerator, importExport)
│   │   ├── utils/           # Logger
│   │   └── index.js         # Entrada del servidor
│   ├── .env.example
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── components/      # ApplicationManager, ModuleManager, ReleaseManager, TestCaseManager, ImportExportManager
│   │   ├── context/         # AppContext
│   │   ├── pages/           # Dashboard, ApplicationView, TestCasesPage
│   │   ├── services/        # api.js
│   │   ├── styles/
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── index.html
│   ├── vite.config.js
│   └── package.json
├── e2e/                     # Playwright: ejecuta casos de un release
│   ├── run-release.js
│   ├── steps-interpreter.js
│   ├── .env.example
│   └── package.json
├── DEPLOYMENT.md            # Guía de despliegue
└── README.md
```

## Subir a Git y clonar en otra PC

### Crear el repositorio y subir

1. **Inicializar Git** (si aún no está):
   ```bash
   cd "proyecto Casos de uso QA"
   git init
   ```

2. **Crear un repositorio nuevo** en GitHub, GitLab o Bitbucket (sin README ni .gitignore, el proyecto ya los tiene).

3. **Añadir remoto y subir** (reemplazá `TU_USUARIO` y `NOMBRE_REPO` por los tuyos):
   ```bash
   git add .
   git commit -m "Initial commit: plataforma QA casos de prueba"
   git branch -M main
   git remote add origin https://github.com/TU_USUARIO/NOMBRE_REPO.git
   git push -u origin main
   ```

### Clonar en otra PC

1. **Clonar el repo**:
   ```bash
   git clone https://github.com/TU_USUARIO/NOMBRE_REPO.git
   cd NOMBRE_REPO
   ```

2. **Dejar todo el entorno listo** (solo la primera vez):
   ```bash
   npm run setup
   ```
   Instala dependencias de raíz, backend, frontend y e2e, y descarga Chromium para Playwright.  
   Alternativa: `npm run install:all` y luego `npm run playwright:install`.

3. **Opcional:** copiar variables de entorno si querés personalizar:
   ```bash
   cp backend/.env.example backend/.env
   cp frontend/.env.example frontend/.env
   cp e2e/.env.example e2e/.env
   ```
   Completá `e2e/.env` solo si vas a ejecutar Playwright por consola (en la app web no hace falta).

4. **Arrancar el proyecto**:
   ```bash
   npm start
   ```

   - Frontend: http://localhost:5173  
   - Backend: http://localhost:4000  
   - La base de datos se crea automáticamente en `backend/data/` en la primera ejecución (no hace falta instalar MongoDB para desarrollo).

**Nota:** La carpeta `backend/data/` no se sube a Git (está en `.gitignore`). En cada PC los datos son locales. Si querés usar los mismos datos en otra máquina, tendrías que exportar/importar o usar MongoDB Atlas y configurar `MONGODB_URI` en `backend/.env`.

---

## Requisitos

- Node.js 18+
- MongoDB opcional (el proyecto usa base local en disco si no hay MongoDB)
- npm o yarn

## Desarrollo local

### Opción rápida (todo con un comando)

Desde la **raíz del proyecto** (sin necesidad de instalar MongoDB):

```bash
npm run install:all   # solo la primera vez: instala dependencias de raíz, backend y frontend
npm run dev          # inicia backend + frontend
```

- **Backend:** `http://localhost:4000` (usa base de datos **local persistente** en `backend/data/` si no hay MongoDB instalado).
- **Frontend:** `http://localhost:5173` (o 5174 si 5173 está ocupado). Abre esta URL en el navegador.

Los datos se guardan en `backend/data/mongodb/`. Al cerrar y volver a abrir el proyecto, todo persiste.

**Si un día ves la lista vacía:** no borres la carpeta `backend/data`. Cierra el backend por completo, vuelve a ejecutar `npm start` y recarga la página. Si el backend no puede abrir la base por un archivo de bloqueo, ahora reintenta hasta 3 veces y te avisa si hay datos guardados que no pudo cargar.

### Opción por partes

**1. Backend**

```bash
cd backend
# Opcional: cp .env.example .env y definir MONGODB_URI para MongoDB real
npm install
npm run dev
```

Si no hay `MONGODB_URI` ni MongoDB local, el backend usa una **base de datos local persistente** en la carpeta `backend/data/mongodb/`. Todo lo que cargues (aplicaciones, módulos, casos de prueba) se conserva al cerrar y reabrir el proyecto.

**2. Frontend**

```bash
cd frontend
npm install
npm run dev
```

La app quedará en `http://localhost:5173`. El proxy de Vite redirige `/api` al backend.

### 3. Variables de entorno (backend)

| Variable     | Descripción                    | Por defecto                    |
|-------------|---------------------------------|--------------------------------|
| PORT        | Puerto del servidor             | 4000                           |
| MONGODB_URI | URI de MongoDB                  | mongodb://localhost:27017/qa-testcases |
| CORS_ORIGIN | Origen permitido para CORS     | http://localhost:5173          |
| NODE_ENV    | development / production        | development                    |

## API principal

| Método | Ruta | Descripción |
|--------|------|-------------|
| GET    | /api/applications | Listar aplicaciones |
| POST   | /api/applications | Crear aplicación |
| GET    | /api/applications/:id | Obtener aplicación (con módulos, releases, conteos) |
| PUT    | /api/applications/:id | Actualizar aplicación |
| DELETE | /api/applications/:id | Eliminar aplicación |
| GET    | /api/applications/:appId/modules | Listar módulos |
| POST   | /api/applications/:appId/modules | Crear módulo (opción de generar casos automáticos) |
| GET    | /api/applications/:appId/releases | Listar releases |
| POST   | /api/applications/:appId/releases | Crear release |
| POST   | /api/applications/:appId/releases/clone | Clonar casos entre releases |
| GET    | /api/testcases | Listar casos (query: applicationId, moduleId, releaseId, status, priority, skip, limit) |
| POST   | /api/testcases | Crear caso de prueba |
| PUT    | /api/testcases/:id | Actualizar caso |
| DELETE | /api/testcases/:id | Eliminar caso |
| POST   | /api/import/testcases | Importar casos (multipart: file, applicationId, moduleId, [releaseId]) |
| GET    | /api/export/testcases | Exportar casos (query: applicationId, moduleId?, releaseId?, status?, priority?, format=xlsx|csv|json) |

## Funcionalidades

- **Gestión de aplicaciones:** CRUD de aplicaciones con nombre, descripción y estado.
- **Módulos por aplicación:** Crear módulos; al crear un módulo se pueden generar automáticamente casos de prueba base (Login, Registro, Trading, Wallet, Transferencias, API) según el nombre del módulo.
- **Releases:** Crear versiones (ej. 1.0.0, 2.0.0) y clonar casos de un release a otro.
- **Casos de prueba:** Campos estándar (ID, título, descripción, precondiciones, pasos, resultado esperado/actual, estado, prioridad, severidad, tipo de prueba, módulo, release).
- **Importación:** Excel (.xlsx), CSV o TXT; mapeo automático de columnas al modelo interno.
- **Exportación:** Excel, CSV o JSON con filtros por aplicación, módulo, release, estado y prioridad.

## Generación automática de templates

Al crear un módulo con la opción activada, el sistema genera casos de prueba según el nombre del módulo, por ejemplo:

- **Login:** login exitoso, contraseña incorrecta, usuario inexistente, campos vacíos, validación de formato, cierre de sesión.
- **Registro:** registro exitoso, email duplicado, validación de campos y contraseña.
- **Trading:** compra/venta exitosa, saldo insuficiente, montos mínimos/máximos, comisiones.
- **Wallet, Transferencias, API:** casos funcionales, negativos y de validación asociados.

Los templates se definen en `backend/src/services/templateGenerator.js` y pueden extenderse.

## Ejecutar casos con Playwright

Podés automatizar los casos de uso de un release con Playwright. El proyecto ya está preparado para que indiques **qué release** ejecutar y corra los pasos en el navegador y actualice los estados en la app.

1. **Instalación (una vez):** `npm run playwright:install`
2. **Indicá qué ejecutar** con `e2e/.env` (copiá `e2e/.env.example` a `e2e/.env` y completá `APPLICATION_ID`, `RELEASE_ID`, `APP_BASE_URL`) o con argumentos: `--app=ID --release=ID --url=URL_APP`
3. **Ejecutar:** `npm run playwright` (headless) o `npm run playwright:headed` (con navegador visible)

Detalle de comandos y del mini-DSL para los pasos en [e2e/README.md](./e2e/README.md).

## Despliegue

Ver [DEPLOYMENT.md](./DEPLOYMENT.md) para desplegar en VPS, AWS, Render, Railway, Vercel (frontend) y MongoDB Atlas.

## Licencia

Uso interno / educativo.
