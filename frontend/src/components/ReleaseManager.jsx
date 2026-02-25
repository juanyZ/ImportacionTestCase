import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { api } from '../services/api';

export default function ReleaseManager({ applicationId, onSuccess, releases }) {
  const [open, setOpen] = useState(false);
  const [version, setVersion] = useState('');
  const [description, setDescription] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [cloneOpen, setCloneOpen] = useState(false);
  const [sourceReleaseId, setSourceReleaseId] = useState('');
  const [targetReleaseId, setTargetReleaseId] = useState('');

  const handleOpen = () => {
    setVersion('');
    setDescription('');
    setError(null);
    setOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      await api.releases.create(applicationId, { version: version.trim(), description });
      setOpen(false);
      onSuccess?.();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleClone = async (e) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      await api.releases.cloneTestCases(applicationId, { sourceReleaseId, targetReleaseId });
      setCloneOpen(false);
      setSourceReleaseId('');
      setTargetReleaseId('');
      onSuccess?.();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
        <button type="button" className="btn btn-primary" onClick={handleOpen}>
          Nuevo release
        </button>
        <button type="button" className="btn btn-secondary" onClick={() => { setError(null); setCloneOpen(true); }}>
          Clonar casos entre releases
        </button>
      </div>

      {open && createPortal(
        <div className="modal-overlay" onClick={() => !loading && setOpen(false)}>
          <div className="modal-dialog card" onClick={(e) => e.stopPropagation()}>
            <h3 className="modal-title">Nuevo release</h3>
            {error && <div className="error-msg">{error}</div>}
            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label>Versión *</label>
                <input value={version} onChange={(e) => setVersion(e.target.value)} required placeholder="Ej: 1.0.0, 2.0.0" />
              </div>
              <div className="form-group">
                <label>Descripción</label>
                <textarea value={description} onChange={(e) => setDescription(e.target.value)} />
              </div>
              <div style={{ display: 'flex', gap: '0.5rem', marginTop: '1rem' }}>
                <button type="submit" className="btn btn-primary" disabled={loading}>
                  {loading ? 'Creando...' : 'Crear'}
                </button>
                <button type="button" className="btn btn-secondary" onClick={() => setOpen(false)} disabled={loading}>
                  Cancelar
                </button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}

      {cloneOpen && createPortal(
        <div className="modal-overlay" onClick={() => !loading && setCloneOpen(false)}>
          <div className="modal-dialog card" onClick={(e) => e.stopPropagation()}>
            <h3 className="modal-title">Clonar casos de prueba entre releases</h3>
            {error && <div className="error-msg">{error}</div>}
            <form onSubmit={handleClone}>
              <div className="form-group">
                <label>Release origen (ID)</label>
                <select value={sourceReleaseId} onChange={(e) => setSourceReleaseId(e.target.value)} required>
                  <option value="">Seleccionar...</option>
                  {releases?.map((r) => (
                    <option key={r._id} value={r._id}>{r.version}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label>Release destino (ID)</label>
                <select value={targetReleaseId} onChange={(e) => setTargetReleaseId(e.target.value)} required>
                  <option value="">Seleccionar...</option>
                  {releases?.map((r) => (
                    <option key={r._id} value={r._id}>{r.version}</option>
                  ))}
                </select>
              </div>
              <div style={{ display: 'flex', gap: '0.5rem', marginTop: '1rem' }}>
                <button type="submit" className="btn btn-primary" disabled={loading}>
                  {loading ? 'Clonando...' : 'Clonar'}
                </button>
                <button type="button" className="btn btn-secondary" onClick={() => setCloneOpen(false)} disabled={loading}>
                  Cancelar
                </button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}
    </>
  );
}
