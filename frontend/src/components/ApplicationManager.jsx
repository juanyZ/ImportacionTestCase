import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { api } from '../services/api';

export default function ApplicationManager({ mode = 'create', application, onSuccess }) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState(application?.name ?? '');
  const [description, setDescription] = useState(application?.description ?? '');
  const [status, setStatus] = useState(application?.status ?? 'active');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const handleOpen = () => {
    setName(application?.name ?? '');
    setDescription(application?.description ?? '');
    setStatus(application?.status ?? 'active');
    setError(null);
    setOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      if (mode === 'create') {
        await api.applications.create({ name: name.trim(), description, status });
      } else {
        await api.applications.update(application._id, { name: name.trim(), description, status });
      }
      setOpen(false);
      onSuccess?.();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!window.confirm(`¿Eliminar la aplicación "${application?.name}" y todo su contenido?`)) return;
    setLoading(true);
    try {
      await api.applications.delete(application._id);
      setOpen(false);
      onSuccess?.();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  if (mode === 'delete') {
    return (
      <button type="button" className="btn btn-sm btn-danger" onClick={handleDelete}>
        Eliminar
      </button>
    );
  }

  return (
    <>
      <button type="button" className="btn btn-primary" onClick={handleOpen}>
        {mode === 'create' ? 'Nueva aplicación' : 'Editar'}
      </button>
      {open && createPortal(
        <div className="modal-overlay" onClick={() => !loading && setOpen(false)}>
          <div className="modal-dialog card" onClick={(e) => e.stopPropagation()}>
            <h3 className="modal-title">{mode === 'create' ? 'Nueva aplicación' : 'Editar aplicación'}</h3>
            {error && <div className="error-msg">{error}</div>}
            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label>Nombre *</label>
                <input value={name} onChange={(e) => setName(e.target.value)} required placeholder="Ej: Exchange Crypto" />
              </div>
              <div className="form-group">
                <label>Descripción</label>
                <textarea value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Descripción de la aplicación" />
              </div>
              {mode === 'edit' && (
                <div className="form-group">
                  <label>Estado</label>
                  <select value={status} onChange={(e) => setStatus(e.target.value)}>
                    <option value="active">Activa</option>
                    <option value="inactive">Inactiva</option>
                    <option value="archived">Archivada</option>
                  </select>
                </div>
              )}
              <div style={{ display: 'flex', gap: '0.5rem', marginTop: '1rem' }}>
                <button type="submit" className="btn btn-primary" disabled={loading}>
                  {loading ? 'Guardando...' : 'Guardar'}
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
