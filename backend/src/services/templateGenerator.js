/**
 * Generador automático de templates de casos de prueba QA
 * basado en buenas prácticas y tipo de testing.
 */

const TEST_TYPES = {
  functional: 'Testing funcional',
  negative: 'Testing negativo',
  validation: 'Testing de validaciones',
  ui: 'Testing de UI',
  integration: 'Testing de integración',
  regression: 'Testing de regresión',
};

const MODULE_TEMPLATES = {
  login: [
    { title: 'Login exitoso con credenciales válidas', type: 'functional', priority: 'Critical' },
    { title: 'Login con contraseña incorrecta', type: 'negative', priority: 'High' },
    { title: 'Login con usuario inexistente', type: 'negative', priority: 'High' },
    { title: 'Login con campos vacíos', type: 'validation', priority: 'High' },
    { title: 'Validación de formato de email en login', type: 'validation', priority: 'Medium' },
    { title: 'Cierre de sesión correcto', type: 'functional', priority: 'High' },
    { title: 'Persistencia de sesión', type: 'functional', priority: 'Medium' },
  ],
  registro: [
    { title: 'Registro exitoso con datos válidos', type: 'functional', priority: 'Critical' },
    { title: 'Registro con email duplicado', type: 'negative', priority: 'High' },
    { title: 'Validación de campos obligatorios en registro', type: 'validation', priority: 'High' },
    { title: 'Validación de formato de contraseña', type: 'validation', priority: 'High' },
    { title: 'Confirmación de contraseña no coincide', type: 'validation', priority: 'Medium' },
  ],
  trading: [
    { title: 'Compra exitosa de activo', type: 'functional', priority: 'Critical' },
    { title: 'Venta exitosa de activo', type: 'functional', priority: 'Critical' },
    { title: 'Validación de saldo insuficiente', type: 'negative', priority: 'High' },
    { title: 'Validación de montos mínimos y máximos', type: 'validation', priority: 'High' },
    { title: 'Cálculo correcto de comisiones', type: 'functional', priority: 'High' },
  ],
  wallet: [
    { title: 'Visualización correcta del balance', type: 'functional', priority: 'Critical' },
    { title: 'Historial de transacciones', type: 'functional', priority: 'High' },
    { title: 'Validación de direcciones de wallet', type: 'validation', priority: 'High' },
  ],
  transferencias: [
    { title: 'Transferencia exitosa entre cuentas', type: 'functional', priority: 'Critical' },
    { title: 'Transferencia con monto inválido', type: 'negative', priority: 'High' },
    { title: 'Validación de límites de transferencia', type: 'validation', priority: 'High' },
  ],
  api: [
    { title: 'Endpoint responde correctamente', type: 'integration', priority: 'Critical' },
    { title: 'Autenticación de API con token válido', type: 'integration', priority: 'High' },
    { title: 'Respuesta 401 con token inválido', type: 'negative', priority: 'High' },
    { title: 'Validación de payload requerido', type: 'validation', priority: 'High' },
  ],
  default: [
    { title: 'Caso de prueba funcional base', type: 'functional', priority: 'Medium' },
    { title: 'Caso de prueba negativo base', type: 'negative', priority: 'Medium' },
    { title: 'Validación de datos de entrada', type: 'validation', priority: 'Medium' },
  ],
};

function normalizeModuleName(name) {
  return (name || '').toLowerCase().trim().replace(/\s+/g, '');
}

function getTemplatesForModule(moduleName) {
  const key = normalizeModuleName(moduleName);
  for (const [templateKey, cases] of Object.entries(MODULE_TEMPLATES)) {
    if (key.includes(templateKey) || templateKey.includes(key)) {
      return cases;
    }
  }
  return MODULE_TEMPLATES.default;
}

/**
 * Genera casos de prueba base para un módulo
 * @param {Object} params
 * @param {string} params.moduleName - Nombre del módulo
 * @param {string} params.moduleId - ID del módulo
 * @param {string} params.applicationId - ID de la aplicación
 * @param {string} [params.releaseId] - ID del release (opcional)
 * @param {string} [params.prefix] - Prefijo para testCaseId (ej: LOGIN -> TC-LOGIN-001)
 * @param {string} [params.author] - Autor
 * @param {number} [params.startIndex=1] - Número inicial para testCaseId (evita duplicados en la misma aplicación)
 * @returns {Array} Array de objetos listos para insertar como TestCase
 */
export function generateTemplatesForModule({ moduleName, moduleId, applicationId, releaseId = null, prefix, author = '', startIndex = 1 }) {
  const templates = getTemplatesForModule(moduleName);
  const idPrefix = (prefix || moduleName.replace(/\s+/g, '').toUpperCase().substring(0, 8)) + '-';
  const cases = [];
  templates.forEach((t, index) => {
    const num = String(startIndex + index).padStart(3, '0');
    cases.push({
      testCaseId: `TC-${idPrefix}${num}`,
      title: t.title,
      description: `${TEST_TYPES[t.type] || t.type}. ${t.title}`,
      preconditions: 'Sistema en estado inicial definido.',
      steps: [
        { order: 1, action: 'Acceder al módulo correspondiente.', expected: 'Pantalla/módulo cargado.' },
        { order: 2, action: 'Ejecutar la acción según el caso.', expected: 'Comportamiento según especificación.' },
      ],
      testData: 'Datos de prueba según caso.',
      expectedResult: 'Resultado esperado según especificación.',
      actualResult: '',
      status: 'Not Run',
      priority: t.priority,
      severity: t.priority === 'Critical' ? 'Critical' : t.priority === 'High' ? 'High' : 'Medium',
      testType: t.type,
      moduleId,
      releaseId,
      applicationId,
      author,
    });
  });
  return cases;
}

/**
 * Genera un único template estándar (para creación manual)
 */
export function generateStandardTemplate(overrides = {}) {
  return {
    testCaseId: overrides.testCaseId || '',
    title: overrides.title || '',
    description: overrides.description || '',
    preconditions: overrides.preconditions || '',
    steps: overrides.steps || [{ order: 1, action: '', expected: '' }],
    testData: overrides.testData || '',
    expectedResult: overrides.expectedResult || '',
    actualResult: overrides.actualResult || '',
    status: overrides.status || 'Not Run',
    priority: overrides.priority || 'Medium',
    severity: overrides.severity || '',
    testType: overrides.testType || 'functional',
    ...overrides,
  };
}

export { TEST_TYPES, MODULE_TEMPLATES };
