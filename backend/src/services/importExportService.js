import XLSX from 'xlsx';
import { testCaseRepository } from '../repositories/testCaseRepository.js';
import { executionRepository } from '../repositories/executionRepository.js';
import { logger } from '../utils/logger.js';

const COLUMN_MAP = {
  'test case id': 'testCaseId',
  'testcase id': 'testCaseId',
  'id': 'testCaseId',
  'titulo': 'title',
  'title': 'title',
  'descripcion': 'description',
  'description': 'description',
  'precondiciones': 'preconditions',
  'preconditions': 'preconditions',
  'pasos': 'steps',
  'steps': 'steps',
  'datos de prueba': 'testData',
  'test data': 'testData',
  'resultado esperado': 'expectedResult',
  'expected result': 'expectedResult',
  'resultado actual': 'actualResult',
  'actual result': 'actualResult',
  'estado': 'status',
  'status': 'status',
  'prioridad': 'priority',
  'priority': 'priority',
  'severidad': 'severity',
  'severity': 'severity',
  'modulo': 'moduleName',
  'module': 'moduleName',
  'release': 'releaseVersion',
  'autor': 'author',
  'author': 'author',
  'test type': 'testType',
  'tipo': 'testType',
};

function normalizeHeader(h) {
  return (h || '').toString().toLowerCase().trim();
}

function parseSteps(value) {
  if (!value) return [];
  if (Array.isArray(value)) return value;
  const str = String(value);
  const lines = str.split(/\n|;|\|/).filter(Boolean);
  return lines.map((line, i) => {
    const [action, expected] = line.split(/[-–—:]/).map((s) => s.trim());
    return { order: i + 1, action: action || line, expected: expected || '' };
  });
}

/**
 * Parsea fila de Excel/CSV a objeto caso de prueba
 */
function rowToTestCase(row, applicationId, moduleId, releaseId) {
  const statusEnum = ['Not Run', 'Passed', 'Failed', 'Blocked'];
  const priorityEnum = ['Low', 'Medium', 'High', 'Critical'];
  const tc = {
    applicationId,
    moduleId,
    releaseId: releaseId || null,
    testCaseId: row.testCaseId || `TC-IMP-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    title: row.title || 'Sin título',
    description: row.description || '',
    preconditions: row.preconditions || '',
    steps: parseSteps(row.steps),
    testData: row.testData || '',
    expectedResult: row.expectedResult || '',
    actualResult: row.actualResult || '',
    status: statusEnum.includes(row.status) ? row.status : 'Not Run',
    priority: priorityEnum.includes(row.priority) ? row.priority : 'Medium',
    severity: row.severity || '',
    testType: row.testType || '',
    author: row.author || '',
  };
  return tc;
}

/**
 * Parsea buffer Excel (.xlsx)
 */
function parseExcel(buffer) {
  const workbook = XLSX.read(buffer, { type: 'buffer' });
  const sheet = workbook.Sheets[workbook.SheetNames[0]];
  const data = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: '' });
  if (data.length < 2) return [];
  const headers = data[0].map(normalizeHeader);
  const rows = [];
  for (let i = 1; i < data.length; i++) {
    const row = {};
    headers.forEach((h, j) => {
      const key = COLUMN_MAP[h] || h;
      if (key && data[i][j] !== undefined && data[i][j] !== '') row[key] = data[i][j];
    });
    if (Object.keys(row).length) rows.push(row);
  }
  return rows;
}

/**
 * Parsea texto CSV o TXT (separado por coma o tab)
 */
function parseCsvOrTxt(text) {
  const lines = text.split(/\r?\n/).filter(Boolean);
  if (lines.length < 2) return [];
  const sep = lines[0].includes('\t') ? '\t' : ',';
  const headers = lines[0].split(sep).map((h) => COLUMN_MAP[normalizeHeader(h)] || normalizeHeader(h));
  const rows = [];
  for (let i = 1; i < lines.length; i++) {
    const values = lines[i].split(sep);
    const row = {};
    headers.forEach((h, j) => {
      if (h && values[j] !== undefined) row[h] = values[j].trim();
    });
    if (Object.keys(row).length) rows.push(row);
  }
  return rows;
}

export const importExportService = {
  async importFromFile(buffer, options = {}) {
    const { applicationId, moduleId, releaseId, format } = options;
    if (!applicationId || !moduleId) throw new Error('applicationId y moduleId son requeridos');

    let rows = [];
    if (format === 'xlsx' || (buffer && buffer.length > 0 && buffer[0] === 80)) {
      rows = parseExcel(Buffer.isBuffer(buffer) ? buffer : Buffer.from(buffer));
    } else {
      const text = Buffer.isBuffer(buffer) ? buffer.toString('utf8') : String(buffer);
      rows = parseCsvOrTxt(text);
    }

    const toInsert = rows.map((row) => rowToTestCase(row, applicationId, moduleId, releaseId));
    const inserted = await testCaseRepository.createMany(toInsert);
    logger.info(`Importados ${inserted.length} casos de prueba`);
    return { imported: inserted.length, rows: inserted };
  },

  async exportTestCases(filters = {}, format = 'xlsx') {
    let list;
    if (filters.releaseId) {
      const executions = await executionRepository.findByReleaseId(filters.releaseId, { sort: { createdAt: 1 } });
      list = executions.map((ex) => {
        const tc = ex.testCaseId && typeof ex.testCaseId === 'object' ? ex.testCaseId : {};
        return {
          ...tc,
          status: ex.status,
          actualResult: ex.actualResult ?? tc.actualResult,
        };
      });
    } else {
      list = await testCaseRepository.find(filters, { limit: 10000 });
    }
    if (format === 'json') {
      return { contentType: 'application/json', data: JSON.stringify(list, null, 2), extension: 'json' };
    }
    const headers = [
      'testCaseId', 'title', 'description', 'preconditions', 'steps', 'testData',
      'expectedResult', 'actualResult', 'status', 'priority', 'severity', 'testType', 'author',
    ];
    const rows = list.map((tc) => {
      const stepsStr = (tc.steps || []).map((s) => `${s.action} - ${s.expected}`).join(' | ');
      return headers.map((h) => (h === 'steps' ? stepsStr : tc[h] ?? ''));
    });
    const data = [headers, ...rows];

    if (format === 'csv') {
      const csv = data.map((row) => row.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n');
      return { contentType: 'text/csv', data: '\uFEFF' + csv, extension: 'csv' };
    }

    const wb = XLSX.utils.book_new();

    if (filters.releaseId && list.length > 0) {
      // Export por release: una hoja por módulo
      const byModule = new Map();
      for (const tc of list) {
        const moduleId = tc.moduleId?._id?.toString?.() ?? tc.moduleId?.toString?.() ?? '_sin_modulo_';
        const moduleName = tc.moduleId?.name ?? 'Sin modulo';
        if (!byModule.has(moduleId)) byModule.set(moduleId, { name: moduleName, rows: [] });
        const stepsStr = (tc.steps || []).map((s) => `${s.action} - ${s.expected}`).join(' | ');
        byModule.get(moduleId).rows.push(headers.map((h) => (h === 'steps' ? stepsStr : tc[h] ?? '')));
      }
      const sheetNameSanitize = (name) => String(name).replace(/[:\\/?*[\]]/g, '').substring(0, 31) || 'Hoja';
      const usedNames = new Set();
      for (const [, { name, rows }] of byModule) {
        let sheetName = sheetNameSanitize(name);
        if (usedNames.has(sheetName)) {
          let n = 1;
          while (usedNames.has(sheetName + n)) n++;
          sheetName = sheetNameSanitize(sheetName.substring(0, 28) + '-' + n);
        }
        usedNames.add(sheetName);
        const sheetData = [headers, ...rows];
        const ws = XLSX.utils.aoa_to_sheet(sheetData);
        XLSX.utils.book_append_sheet(wb, ws, sheetName);
      }
    } else {
      const ws = XLSX.utils.aoa_to_sheet(data);
      XLSX.utils.book_append_sheet(wb, ws, 'TestCases');
    }

    const xlsxBuffer = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });
    return { contentType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', data: xlsxBuffer, extension: 'xlsx' };
  },
};
