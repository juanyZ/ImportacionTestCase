# Guía para generar casos de prueba (para usar con IA)

Copia este texto y pásaselo a una IA para que genere casos de prueba en el formato que acepta la plataforma QA. Luego importa el resultado como CSV o Excel.

---

## Formato requerido

Genera casos de prueba en formato **CSV** o **Excel** con exactamente estas columnas (puedes usar el nombre en inglés o en español):

| Columna (EN)   | Columna (ES)     | Obligatorio | Valores permitidos / Formato |
|----------------|------------------|-------------|-----------------------------|
| testCaseId     | id               | No (se genera si falta) | Ej: TC-LOGIN-001 |
| title          | titulo           | **Sí**      | Título corto del caso |
| description    | descripcion      | No         | Qué se prueba y contexto |
| preconditions  | precondiciones   | No         | Estado del sistema antes del test |
| steps          | pasos            | No         | Ver formato de pasos abajo |
| testData       | datos de prueba  | No         | Datos usados (ej: usuario, valores) |
| expectedResult | resultado esperado | No       | Qué debe ocurrir si pasa |
| actualResult   | resultado actual | No        | Dejar vacío al crear |
| status         | estado           | No         | **Not Run** \| Passed \| Failed \| Blocked |
| priority       | prioridad        | No         | **Low** \| Medium \| High \| Critical |
| severity       | severidad        | No         | Texto libre o Critical, High, Medium, Low |
| testType       | tipo             | No         | functional \| negative \| validation \| ui \| integration \| regression |
| author         | autor            | No         | Nombre del autor |

### Formato de la columna "steps" (pasos)

- Un paso por línea, separados por **|** (barra vertical) o **;** o salto de línea.
- Cada paso puede ser solo la acción, o **acción - resultado esperado** (con guión o dos puntos).
- Ejemplo: `Ingresar email - Campo acepta el valor|Hacer clic en Login - Redirección al dashboard`

### Ejemplo de CSV (con encabezados)

```csv
testCaseId,title,description,preconditions,steps,testData,expectedResult,actualResult,status,priority,severity,testType,author
TC-LOGIN-001,Login exitoso con credenciales válidas,Verificar que un usuario puede iniciar sesión.,Usuario registrado.,"Ingresar email - Acepta|Ingresar contraseña - Acepta|Clic en Iniciar sesión - Redirección al dashboard",user@test.com / Pass123,Usuario accede al dashboard.,,Not Run,High,Critical,functional,QA
TC-LOGIN-002,Login con contraseña incorrecta,Verificar mensaje cuando la contraseña es incorrecta.,Usuario registrado.,"Ingresar email válido - Acepta|Ingresar contraseña incorrecta - Acepta|Clic en Iniciar sesión - No redirección",user@test.com / wrongpass,Mensaje: Credenciales inválidas.,,Not Run,High,High,negative,QA
```

### Ejemplo de instrucción para la IA

Puedes decirle algo así:

> "Genera 5 casos de prueba para el módulo [nombre del módulo] de una app [tipo de app]. Entrégalos en CSV con estas columnas: testCaseId, title, description, preconditions, steps, testData, expectedResult, actualResult, status, priority, severity, testType, author. Usa los valores permitidos de status y priority que te indiqué. Los pasos en la columna steps deben ir separados por | y cada paso como 'acción - resultado esperado'."

---

## Dónde importar en la plataforma

1. Entra en la aplicación y abre el **módulo** donde quieres los casos.
2. Ve a **Casos de prueba** (o Importar).
3. Elige el archivo CSV o Excel generado.
4. Selecciona **Módulo destino** y pulsa **Importar**.

El sistema mapea las columnas automáticamente (en inglés o español).
