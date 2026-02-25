import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { api } from '../services/api';

export default function ModuleManager({ applicationId, onSuccess, modules }) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [autoGenerate, setAutoGenerate] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const handleOpen = () => {
    setName('');
    setDescription('');
    setAutoGenerate(true);
    setError(null);
    setOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      await api.modules.create(applicationId, {
        name: name.trim(),
        description,
        autoGenerateTemplates: autoGenerate,
      });
      setOpen(false);
      onSuccess?.();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <button type="button" className="btn btn-primary" onClick={handleOpen}>
        Nuevo módulo
      </button>
      {open && createPortal(
        <div className="modal-overlay" onClick={() => !loading && setOpen(false)}>
          <div className="modal-dialog card" onClick={(e) => e.stopPropagation()}>
            <h3 className="modal-title">Nuevo módulo</h3>
            <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', marginBottom: '1rem' }}>
              Se generarán automáticamente casos de prueba base (Login, Registro, Trading, etc.) si lo activas.
            </p>
            {error && <div className="error-msg">{error}</div>}
            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label>Nombre del módulo *</label>
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                  placeholder="Ej: Login, Registro, Trading, Wallet"
                />
              </div>
              <div className="form-group">
                <label>Descripción</label>
                <textarea value={description} onChange={(e) => setDescription(e.target.value)} />
              </div>
              <div className="form-group" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <input
                  type="checkbox"
                  id="autoGen"
                  checked={autoGenerate}
                  onChange={(e) => setAutoGenerate(e.target.checked)}
                />
                <label htmlFor="autoGen" style={{ marginBottom: 0 }}>Generar casos de prueba automáticamente</label>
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
    </>
  );
}
