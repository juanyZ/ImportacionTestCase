import React, { useState, useRef } from 'react';
import { createPortal } from 'react-dom';
import { api } from '../services/api';

export default function ImportExportManager({ applicationId, moduleId, modules, onImportSuccess }) {
  const [importOpen, setImportOpen] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const [importFile, setImportFile] = useState(null);
  const [importModuleId, setImportModuleId] = useState(moduleId || '');
  const [importLoading, setImportLoading] = useState(false);
  const [importError, setImportError] = useState(null);
  const [importResult, setImportResult] = useState(null);
  const fileInputRef = useRef(null);

  const handleImportSubmit = async (e) => {
    e.preventDefault();
    if (!importFile || !importModuleId) {
      setImportError('Selecciona archivo y módulo.');
      return;
    }
    setImportError(null);
    setImportResult(null);
    setImportLoading(true);
    try {
      const formData = new FormData();
      formData.append('file', importFile);
      formData.append('applicationId', applicationId);
      formData.append('moduleId', importModuleId);
      const result = await api.importExport.import(formData);
      onImportSuccess?.();
      setImportOpen(false);
      setImportFile(null);
      setImportResult(null);
      setImportError(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
    } catch (err) {
      setImportError(err.message);
    } finally {
      setImportLoading(false);
    }
  };

  const exportUrl = api.importExport.export(
    { applicationId, ...(moduleId && { moduleId }) },
    'xlsx'
  );

  return (
    <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
      <button type="button" className="btn btn-secondary" onClick={() => { setImportOpen(true); setImportError(null); setImportResult(null); }}>
        Importar
      </button>
      <a href={exportUrl} download className="btn btn-secondary">
        Exportar Excel
      </a>
      <a
        href={api.importExport.export({ applicationId, ...(moduleId && { moduleId }) }, 'csv')}
        download
        className="btn btn-secondary"
      >
        Exportar CSV
      </a>
      <a
        href={api.importExport.export({ applicationId, ...(moduleId && { moduleId }) }, 'json')}
        download
        className="btn btn-secondary"
      >
        Exportar JSON
      </a>

      {importOpen && createPortal(
        <div className="modal-overlay" onClick={() => !importLoading && setImportOpen(false)}>
          <div className="modal-dialog card" onClick={(e) => e.stopPropagation()}>
            <h3 className="modal-title">Importar casos de prueba</h3>
            <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', marginBottom: '1rem' }}>
              Formatos: Excel (.xlsx), CSV o TXT. Las columnas se mapean automáticamente (title, description, steps, status, priority, etc.).
            </p>
            {importError && <div className="error-msg">{importError}</div>}
            {importResult && (
              <div style={{ background: 'rgba(63,185,80,0.15)', padding: '0.75rem', borderRadius: 'var(--radius)', marginBottom: '1rem' }}>
                Importados: {importResult.imported} casos de prueba.
              </div>
            )}
            <form onSubmit={handleImportSubmit}>
              <div className="form-group">
                <label>Módulo destino *</label>
                <select
                  value={importModuleId}
                  onChange={(e) => setImportModuleId(e.target.value)}
                  required
                >
                  <option value="">Seleccionar...</option>
                  {modules?.map((m) => (
                    <option key={m._id} value={m._id}>{m.name}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label>Archivo *</label>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".xlsx,.xls,.csv,.txt"
                  onChange={(e) => setImportFile(e.target.files?.[0] || null)}
                />
              </div>
              <div style={{ display: 'flex', gap: '0.5rem', marginTop: '1rem' }}>
                <button type="submit" className="btn btn-primary" disabled={importLoading || !importFile}>
                  {importLoading ? 'Importando...' : 'Importar'}
                </button>
                <button type="button" className="btn btn-secondary" onClick={() => setImportOpen(false)} disabled={importLoading}>
                  Cerrar
                </button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}
