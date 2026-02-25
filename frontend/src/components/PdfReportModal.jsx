import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { api } from '../services/api';
import { generateReportPdf } from '../utils/pdfReport';

export default function PdfReportModal({ applicationId, appName, releases, onClose }) {
  const [selected, setSelected] = useState(new Set((releases || []).map((r) => r._id)));
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState(null);

  const toggle = (id) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleAll = () => {
    if (selected.size === (releases || []).length) {
      setSelected(new Set());
    } else {
      setSelected(new Set((releases || []).map((r) => r._id)));
    }
  };

  const handleGenerate = async () => {
    if (selected.size === 0) {
      setError('Selecciona al menos un release.');
      return;
    }
    setError(null);
    setGenerating(true);
    try {
      const releaseData = [];
      for (const r of releases) {
        if (!selected.has(r._id)) continue;
        const data = await api.releases.executions(applicationId, r._id);
        releaseData.push({ releaseId: r._id, list: data.list || [] });
      }
      const selectedReleases = releases.filter((r) => selected.has(r._id));
      generateReportPdf({
        appName,
        releases: selectedReleases,
        releaseData,
        brandName: 'FASTIME',
      });
      onClose();
    } catch (err) {
      setError(err.message || 'Error al generar el PDF');
    } finally {
      setGenerating(false);
    }
  };

  if (!releases?.length) {
    return createPortal(
      <div className="modal-overlay" onClick={onClose}>
        <div className="modal-dialog card" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 420 }}>
          <h3 className="modal-title">Informe PDF</h3>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem' }}>
            No hay releases. Crea al menos un release y carga casos para generar el informe.
          </p>
          <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '1rem' }}>
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Cerrar
            </button>
          </div>
        </div>
      </div>,
      document.body
    );
  }

  return createPortal(
    <div className="modal-overlay" onClick={() => !generating && onClose()}>
      <div className="modal-dialog card" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 440 }}>
        <h3 className="modal-title">Generar informe PDF</h3>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem', marginBottom: '1rem' }}>
          Elige los releases a incluir. Se descargará un PDF con identidad FASTIME y el resumen de casos (Passed / Failed / Blocked / Not Run) por release.
        </p>
        <div style={{ marginBottom: '1rem' }}>
          <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer', marginBottom: '0.5rem' }}>
            <input
              type="checkbox"
              checked={selected.size === releases.length}
              onChange={toggleAll}
              style={{ width: '1rem', height: '1rem' }}
            />
            <span style={{ fontWeight: 600 }}>Seleccionar todos</span>
          </label>
          <ul style={{ listStyle: 'none', maxHeight: 220, overflowY: 'auto' }}>
            {releases.map((r) => (
              <li key={r._id} style={{ padding: '0.35rem 0', borderBottom: '1px solid var(--border)' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={selected.has(r._id)}
                    onChange={() => toggle(r._id)}
                    style={{ width: '1rem', height: '1rem' }}
                  />
                  <span>Release {r.version}</span>
                  {r.description && (
                    <span style={{ color: 'var(--text-muted)', fontSize: '0.8125rem' }}>— {r.description}</span>
                  )}
                </label>
              </li>
            ))}
          </ul>
        </div>
        {error && <div className="error-msg" style={{ marginBottom: '0.75rem' }}>{error}</div>}
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
          <button type="button" className="btn btn-secondary" onClick={onClose} disabled={generating}>
            Cancelar
          </button>
          <button
            type="button"
            className="btn btn-primary"
            onClick={handleGenerate}
            disabled={generating || selected.size === 0}
          >
            {generating ? 'Generando PDF...' : `Descargar PDF (${selected.size} release${selected.size !== 1 ? 's' : ''})`}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
