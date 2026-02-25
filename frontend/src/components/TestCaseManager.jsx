import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { api } from '../services/api';

const STATUS_OPTIONS = ['Not Run', 'Passed', 'Failed', 'Blocked'];
const PRIORITY_OPTIONS = ['Low', 'Medium', 'High', 'Critical'];

export default function TestCaseManager({ applicationId, moduleId, releaseId, modules, releases, onSuccess }) {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    moduleId: moduleId || '',
    title: '',
    description: '',
    preconditions: '',
    expectedResult: '',
    status: 'Not Run',
    priority: 'Medium',
    severity: '',
    testType: 'functional',
    author: '',
    steps: [{ order: 1, action: '', expected: '' }],
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const update = (key, value) => setForm((f) => ({ ...f, [key]: value }));

  const addStep = () => {
    setForm((f) => ({
      ...f,
      steps: [...f.steps, { order: f.steps.length + 1, action: '', expected: '' }],
    }));
  };

  const updateStep = (index, field, value) => {
    setForm((f) => ({
      ...f,
      steps: f.steps.map((s, i) => (i === index ? { ...s, [field]: value } : s)),
    }));
  };

  const handleOpen = () => {
    setForm({
      moduleId: moduleId || (modules?.[0]?._id) || '',
      title: '',
      description: '',
      preconditions: '',
      expectedResult: '',
      status: 'Not Run',
      priority: 'Medium',
      severity: '',
      testType: 'functional',
      author: '',
      steps: [{ order: 1, action: '', expected: '' }],
    });
    setError(null);
    setOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.title.trim()) return;
    setError(null);
    setLoading(true);
    try {
      const mid = form.moduleId || moduleId || (modules?.[0]?._id);
      if (!mid) throw new Error('Selecciona un módulo');
      await api.testCases.create({
        applicationId,
        moduleId: mid,
        releaseId: releaseId || null,
        title: form.title.trim(),
        description: form.description,
        preconditions: form.preconditions,
        steps: form.steps.filter((s) => s.action.trim()),
        expectedResult: form.expectedResult,
        status: form.status,
        priority: form.priority,
        severity: form.severity,
        testType: form.testType,
        author: form.author,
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
        Nuevo caso de prueba
      </button>
      {open && createPortal(
        <div className="modal-overlay" onClick={() => !loading && setOpen(false)}>
          <div className="modal-dialog card" style={{ maxWidth: 560 }} onClick={(e) => e.stopPropagation()}>
            <h3 className="modal-title">Nuevo caso de prueba</h3>
            {error && <div className="error-msg">{error}</div>}
            <form onSubmit={handleSubmit}>
              {!moduleId && modules?.length > 1 && (
                <div className="form-group">
                  <label>Módulo *</label>
                  <select
                    value={form.moduleId}
                    onChange={(e) => update('moduleId', e.target.value)}
                    required
                  >
                    {modules?.map((m) => (
                      <option key={m._id} value={m._id}>{m.name}</option>
                    ))}
                  </select>
                </div>
              )}
              <div className="form-group">
                <label>Título *</label>
                <input value={form.title} onChange={(e) => update('title', e.target.value)} required />
              </div>
              <div className="form-group">
                <label>Descripción</label>
                <textarea value={form.description} onChange={(e) => update('description', e.target.value)} />
              </div>
              <div className="form-group">
                <label>Precondiciones</label>
                <textarea value={form.preconditions} onChange={(e) => update('preconditions', e.target.value)} />
              </div>
              <div className="form-group">
                <label>Pasos</label>
                {form.steps.map((step, i) => (
                  <div key={i} style={{ display: 'flex', gap: '0.5rem', marginBottom: '0.5rem' }}>
                    <input
                      placeholder="Acción"
                      value={step.action}
                      onChange={(e) => updateStep(i, 'action', e.target.value)}
                      style={{ flex: 1 }}
                    />
                    <input
                      placeholder="Resultado esperado"
                      value={step.expected}
                      onChange={(e) => updateStep(i, 'expected', e.target.value)}
                      style={{ flex: 1 }}
                    />
                  </div>
                ))}
                <button type="button" className="btn btn-sm btn-secondary" onClick={addStep}>
                  + Paso
                </button>
              </div>
              <div className="form-group">
                <label>Resultado esperado</label>
                <textarea value={form.expectedResult} onChange={(e) => update('expectedResult', e.target.value)} />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div className="form-group">
                  <label>Estado</label>
                  <select value={form.status} onChange={(e) => update('status', e.target.value)}>
                    {STATUS_OPTIONS.map((o) => (
                      <option key={o} value={o}>{o}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label>Prioridad</label>
                  <select value={form.priority} onChange={(e) => update('priority', e.target.value)}>
                    {PRIORITY_OPTIONS.map((o) => (
                      <option key={o} value={o}>{o}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="form-group">
                <label>Tipo de prueba</label>
                <select value={form.testType} onChange={(e) => update('testType', e.target.value)}>
                  <option value="functional">Funcional</option>
                  <option value="negative">Negativo</option>
                  <option value="validation">Validaciones</option>
                  <option value="ui">UI</option>
                  <option value="integration">Integración</option>
                  <option value="regression">Regresión</option>
                </select>
              </div>
              <div className="form-group">
                <label>Autor</label>
                <input value={form.author} onChange={(e) => update('author', e.target.value)} />
              </div>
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
