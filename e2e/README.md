# Automatización de casos de uso por release (Playwright)

Este proyecto ejecuta con **Playwright** los casos de uso de un **release** que definís en la app QA: obtiene las ejecuciones desde la API, corre los pasos en el navegador y actualiza el estado (Passed/Failed/Blocked) en la misma app.

## Requisitos

- Node 18+
- Backend de la app QA corriendo (para leer ejecuciones y escribir resultados).
- Aplicación bajo prueba accesible (la URL donde Playwright hace las acciones).

## Instalación (una vez)

Desde la raíz del proyecto:

```bash
npm run playwright:install
```

O desde `e2e`:

```bash
cd e2e
npm install
npx playwright install chromium
```

## Cómo indicar qué ejecutar

Podés indicar **qué release** correr de tres maneras (en orden de prioridad):

1. **Archivo `e2e/.env`** (ideal para dejar fijo lo que usás siempre)  
   Copiá `e2e/.env.example` a `e2e/.env` y completá:
   - `APPLICATION_ID` = ID de la aplicación (está en la URL de la app QA: `/app/ESTE_ID`)
   - `RELEASE_ID` = ID del release (URL: `.../release/ESTE_ID`)
   - `APP_BASE_URL` = URL de la app que querés que Playwright pruebe
   - `QA_API_URL` = URL del backend de la app QA (por defecto `http://localhost:4000`)

2. **Argumentos en la consola** (para cambiar en cada ejecución)  
   - `--app=ID` `--release=ID` `--url=URL_DE_LA_APP` y opcionalmente `--api=URL_API` y `--headed`

3. **Variables de entorno**  
   - `APPLICATION_ID`, `RELEASE_ID`, `APP_BASE_URL`, `QA_API_URL`

## Cómo ejecutar

Desde la **raíz del proyecto** (recomendado):

```bash
# Usa e2e/.env (o variables de entorno). Headless.
npm run playwright

# Con el navegador visible
npm run playwright:headed
```

Indicando todo por argumentos (sin .env):

```bash
npm run playwright -- --app=673abc... --release=673def... --url=https://mi-app.com
npm run playwright:headed -- --app=673abc... --release=673def... --url=http://localhost:3000
```

Desde la carpeta `e2e`:

```bash
cd e2e
node run-release.js --app=673abc... --release=673def... --url=https://mi-app.com
node run-release.js --app=... --release=... --url=... --headed
```

En Windows (PowerShell), si usás variables en lugar de .env:

```powershell
$env:APPLICATION_ID="673abc..."; $env:RELEASE_ID="673def..."; $env:APP_BASE_URL="https://mi-app.com"; npm run playwright
```

Después de la ejecución, en la vista del release en la app QA vas a ver los estados actualizados (Passed/Failed/Blocked) y el resultado actual cuando falla.

## Cómo escribir pasos que Playwright pueda ejecutar

Los **pasos** de cada caso de uso deben usar un mini-lenguaje (DSL) para que el script los interprete. En la app QA, en cada paso tenés **Acción** y **Resultado esperado**. Podés poner en cada uno una línea con uno de estos comandos:

| Comando | Ejemplo | Descripción |
|---------|---------|-------------|
| `goto <url o path>` | `goto /login` | Navega a la URL (path se concatena con `APP_BASE_URL`). |
| `click <selector>` | `click [data-testid=submit]` | Clic en elemento. Selector CSS o `text=Texto del botón`. |
| `fill <selector> <valor>` | `fill [name=email] usuario@test.com` | Escribe en un input. |
| `select <selector> <valor>` | `select [name=rol] admin` | Selecciona opción en un `<select>`. |
| `check <selector>` | `check [name=acepto]` | Marca checkbox. |
| `uncheck <selector>` | `uncheck [name=acepto]` | Desmarca checkbox. |
| `assert text <selector> contains <texto>` | `assert text h1 contains Bienvenido` | Comprueba que el texto del elemento contenga el texto. |
| `assert url contains <texto>` | `assert url contains dashboard` | Comprueba que la URL contenga el texto. |
| `assert visible <selector>` | `assert visible [data-testid=form]` | Comprueba que el elemento sea visible. |
| `wait <ms>` | `wait 1000` | Espera N milisegundos (máx. 10000). |

### Ejemplo de caso de uso automatizable

- **Paso 1**  
  - Acción: `goto /login`  
  - Resultado esperado: `assert url contains login`  
- **Paso 2**  
  - Acción: `fill [name=email] test@ejemplo.com`  
  - Resultado esperado: (vacío o otro assert)  
- **Paso 3**  
  - Acción: `fill [name=password] miPassword123`  
  - Resultado esperado: (vacío)  
- **Paso 4**  
  - Acción: `click button[type=submit]`  
  - Resultado esperado: `assert url contains dashboard`  

Si en **Datos de prueba** ponés líneas `clave=valor`, en los pasos podés usar `{{clave}}` y se reemplazará por `valor` (por ejemplo `fill [name=email] {{email}}`).

Los casos que no tengan pasos en este formato quedarán como **Blocked** y podés ejecutarlos manualmente y marcar el estado en la app QA.

## Resumen

- **Playwright** automatiza los casos del **release** que indiques.
- Los pasos deben estar escritos con el DSL anterior para que se ejecuten solos.
- Los resultados se guardan en la misma app QA (estado y resultado actual por ejecución).
