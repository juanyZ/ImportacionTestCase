import { jsPDF } from 'jspdf';

// Identidad FASTIME: azul oscuro, cyan/teal en todo el documento
const COLORS = {
  bgDark: [23, 36, 51],       // #172433 fondo completo
  bgSection: [30, 41, 59],    // #1e293b secciones/tabla
  accent: [0, 201, 201],      // #00C9C9 teal
  accentLight: [0, 255, 255], // cyan
  text: [241, 245, 249],      // #f1f5f9
  textMuted: [148, 163, 184], // #94a3b8
  success: [52, 211, 153],    // Passed
  danger: [248, 113, 113],    // Failed
  warning: [251, 191, 36],    // Blocked
  muted: [100, 116, 139],     // Not Run
  rowAlt: [30, 41, 59],
  rowAlt2: [51, 65, 85],      // fila alternada un poco más clara
};

const MARGIN = 20;
const PAGE_W = 210;
const PAGE_H = 297;
const CONTENT_W = PAGE_W - MARGIN * 2;

/** Asegura un valor numérico válido para jsPDF (evita NaN/undefined) */
function num(v) {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
}

/** Número entero para coordenadas/tamaños (jsPDF 4.x puede ser estricto) */
function int(v) {
  return Math.round(num(v));
}

/** Elimina caracteres que jsPDF puede rechazar (control chars, etc.) */
function sanitizeText(s) {
  if (s == null || typeof s !== 'string') return '';
  return s
    .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Asegura string seguro para doc.text() - sin caracteres problemáticos */
function str(v, maxLen = 200) {
  const s = sanitizeText(v == null ? '' : String(v));
  return s.substring(0, maxLen) || ' ';
}

/** Pinta el fondo de la página con color de marca */
function fillPageBackground(doc) {
  doc.setFillColor(...COLORS.bgDark);
  doc.rect(num(0), num(0), num(PAGE_W), num(PAGE_H), 'F');
}

function addHeader(doc, appName, brandName = 'FASTIME') {
  const safeBrand = str(brandName, 50);
  const appStr = str(appName || 'Aplicacion', 60);
  doc.setFillColor(...COLORS.bgSection);
  doc.rect(num(0), num(0), num(PAGE_W), num(38), 'F');
  doc.setTextColor(...COLORS.accentLight);
  doc.setFontSize(int(22));
  doc.setFont('helvetica', 'bold');
  doc.text(safeBrand, num(MARGIN), num(22));
  doc.setTextColor(...COLORS.text);
  doc.setFontSize(int(10));
  doc.setFont('helvetica', 'normal');
  doc.text('INFORME DE CASOS DE PRUEBA', num(MARGIN), num(31));
  doc.setTextColor(...COLORS.textMuted);
  doc.setFontSize(int(9));
  const tw = typeof doc.getTextWidth === 'function' ? doc.getTextWidth(appStr) : 0;
  const xApp = num(PAGE_W - MARGIN - (Number.isFinite(tw) ? tw : 0));
  doc.text(appStr, num(xApp), num(31));
}

/** Cabecera reducida para páginas siguientes (identidad de marca) */
function addPageHeader(doc, brandName = 'FASTIME') {
  const safeBrand = str(brandName, 50);
  doc.setFillColor(...COLORS.bgSection);
  doc.rect(num(0), num(0), num(PAGE_W), num(14), 'F');
  doc.setTextColor(...COLORS.accent);
  doc.setFontSize(int(11));
  doc.setFont('helvetica', 'bold');
  doc.text(safeBrand + ' - Informe de casos de prueba', num(MARGIN), num(9));
  doc.setFont('helvetica', 'normal');
}

function addReleaseSection(doc, yStart, release, summary, executions, options = {}) {
  const { brandName = 'FASTIME', isFirstSection } = options;
  let y = yStart;

  const ensureSpace = (needed) => {
    if (y + needed > PAGE_H - 15) {
      doc.addPage();
      fillPageBackground(doc);
      addPageHeader(doc, brandName);
      y = 18;
    }
  };

  ensureSpace(50);
  const releaseVersion = str(release?.version ?? '');
  const yNum = num(y);
  doc.setFillColor(...COLORS.bgSection);
  doc.rect(num(0), num(yNum - 4), num(PAGE_W), num(12), 'F');
  doc.setTextColor(...COLORS.accent);
  doc.setFontSize(int(12));
  doc.setFont('helvetica', 'bold');
  doc.text('Release ' + (releaseVersion || '-'), num(MARGIN), num(yNum + 3));
  doc.setTextColor(...COLORS.textMuted);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(int(9));
  const summaryLine =
    'Passed: ' + num(summary.passed) + ' | Failed: ' + num(summary.failed) +
    ' | Blocked: ' + num(summary.blocked) + ' | Not Run: ' + num(summary.notRun) +
    ' | Total: ' + num(summary.total);
  doc.text(summaryLine, num(MARGIN), num(yNum + 7));
  y += 16;

  if (executions.length === 0) {
    doc.setTextColor(...COLORS.textMuted);
    doc.setFontSize(int(9));
    doc.text('Sin casos cargados en este release.', num(MARGIN), num(y));
    return y + 12;
  }

  const colW = [24, CONTENT_W - 24 - 30, 30];
  const headY = num(y);
  ensureSpace(20);
  doc.setFillColor(...COLORS.bgSection);
  doc.rect(num(MARGIN), headY, num(CONTENT_W), num(8), 'F');
  doc.setTextColor(...COLORS.text);
  doc.setFontSize(int(8));
  doc.setFont('helvetica', 'bold');
  doc.text('ID', num(MARGIN + 2), num(headY + 5.2));
  doc.text('Caso de prueba', num(MARGIN + colW[0] + 2), num(headY + 5.2));
  doc.text('Estado', num(MARGIN + colW[0] + colW[1] + 2), num(headY + 5.2));
  y += 8;

  doc.setFont('helvetica', 'normal');
  const rowH = 6;
  for (let i = 0; i < executions.length; i++) {
    const row = executions[i];
    ensureSpace(7);
    y = num(y);
    doc.setFillColor(i % 2 === 0 ? COLORS.rowAlt : COLORS.rowAlt2);
    doc.rect(num(MARGIN), num(y - 3.5), num(CONTENT_W), num(rowH), 'F');
    const statusColor =
      row.status === 'Passed' ? COLORS.success :
        row.status === 'Failed' ? COLORS.danger :
          row.status === 'Blocked' ? COLORS.warning : COLORS.muted;
    const statusStr = str(row.status || 'Not Run', 20);
    doc.setTextColor(...COLORS.text);
    doc.text(str(row.testCaseId, 12), num(MARGIN + 2), num(y + 1.5));
    doc.text(str(row.title, 48), num(MARGIN + colW[0] + 2), num(y + 1.5));
    doc.setTextColor(...statusColor);
    doc.text(statusStr, num(MARGIN + colW[0] + colW[1] + 2), num(y + 1.5));
    y += rowH;
  }

  return y + 10;
}

/**
 * Genera y descarga un PDF con identidad FASTIME en todo el documento y todos los casos por release.
 */
export function generateReportPdf({ appName, releases, releaseData, brandName = 'FASTIME' }) {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });

  fillPageBackground(doc);
  addHeader(doc, appName, brandName);
  let y = 46;

  doc.setTextColor(...COLORS.textMuted);
  doc.setFontSize(int(9));
  let dateStr;
  try {
    dateStr = new Date().toLocaleDateString('es-AR', { dateStyle: 'long' });
  } catch (_) {
    dateStr = new Date().toISOString().slice(0, 10);
  }
  doc.text('Resumen por release - ' + str(dateStr, 40), num(MARGIN), num(y));
  y += 12;

  const releaseMap = new Map((releaseData || []).map((r) => [r.releaseId, r.list || []]));
  const releasesList = Array.isArray(releases) ? releases : [];

  for (let r = 0; r < releasesList.length; r++) {
    const release = releasesList[r];
    const list = releaseMap.get(release._id) || [];
    const passed = list.filter((e) => e.status === 'Passed').length;
    const failed = list.filter((e) => e.status === 'Failed').length;
    const blocked = list.filter((e) => e.status === 'Blocked').length;
    const notRun = list.filter((e) => !e.status || e.status === 'Not Run').length;
    const summary = { passed, failed, blocked, notRun, total: list.length };

    const rows = list.map((ex) => {
      const tc = ex.testCaseId && typeof ex.testCaseId === 'object' ? ex.testCaseId : {};
      return {
        testCaseId: tc.testCaseId != null ? String(tc.testCaseId) : (ex.testCaseId != null ? String(ex.testCaseId) : '-'),
        title: tc.title != null ? String(tc.title) : '-',
        status: ex.status != null ? String(ex.status) : 'Not Run',
      };
    });

    y = addReleaseSection(doc, y, release, summary, rows, { brandName });
  }

  const safeName = str(appName || 'App', 30).replace(/\s+/g, '-') || 'App';
  const fileName = 'Informe-Casos-Prueba-' + safeName + '-' + Date.now() + '.pdf';
  doc.save(fileName);
}
