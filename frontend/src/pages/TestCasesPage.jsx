import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { api } from '../services/api';
import TestCaseManager from '../components/TestCaseManager';
import ImportExportManager from '../components/ImportExportManager';

export default function TestCasesPage() {
  const { applicationId } = useParams();
  const [searchParams] = useSearchParams();
  const moduleIdParam = searchParams.get('moduleId');
  const [app, setApp] = useState(null);
  const [testCases, setTestCases] = useState({ list: [], total: 0 });
  const [filters, setFilters] = useState({
    applicationId,
    moduleId: moduleIdParam || '',
    releaseId: '',
    status: '',
    priority: '',
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [updatingStatusId, setUpdatingStatusId] = useState(null);
  const [page, setPage] = useState(0);
  const limit = 25;

  const handleStatusChange = async (tcId, newStatus) => {
    setUpdatingStatusId(tcId);
    try {
      await api.testCases.update(tcId, { status: newStatus });
      loadTestCases();
    } catch (err) {
      setError(err.message);
    } finally {
      setUpdatingStatusId(null);
    }
  };

  const loadApp = async () => {
    try {
      const data = await api.applications.get(applicationId);
      setApp(data);
    } catch (_) {}
  };

  const loadTestCases = async () => {
    setError(null);
    try {
      const params = { applicationId, skip: page * limit, limit };
      if (filters.moduleId) params.moduleId = filters.moduleId;
      if (filters.releaseId) params.releaseId = filters.releaseId;
      if (filters.status) params.status = filters.status;
      if (filters.priority) params.priority = filters.priority;
      const data = await api.testCases.list(params);
      setTestCases(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadApp();
  }, [applicationId]);

  useEffect(() => {
    setLoading(true);
    loadTestCases();
  }, [applicationId, filters.moduleId, filters.releaseId, filters.status, filters.priority, page]);

  useEffect(() => {
    if (moduleIdParam) setFilters((f) => ({ ...f, moduleId: moduleIdParam }));
  }, [moduleIdParam]);

  const handleDelete = async (id) => {
    if (!window.confirm('¿Eliminar este caso de prueba?')) return;
    try {
      await api.testCases.delete(id);
      loadTestCases();
    } catch (err) {
      setError(err.message);
    }
  };

  if (!app && !error) return <div className="loading">Cargando...</div>;

  return (
    <div>
      <div style={{ marginBottom: '1rem' }}>
        <Link to={`/app/${applicationId}`} style={{ color: 'var(--text-secondary)', fontSize: '0.875rem' }}>← {app?.name || 'Aplicación'}</Link>
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem', marginBottom: '1rem' }}>
        <div>
          <h2 className="page-title">Casos de prueba</h2>
          <p className="page-subtitle">Filtra, crea e importa casos</p>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          <TestCaseManager
            applicationId={applicationId}
            moduleId={filters.moduleId || undefined}
            releaseId={filters.releaseId || undefined}
            modules={app?.modules}
            releases={app?.releases}
            onSuccess={loadTestCases}
          />
          <ImportExportManager
            applicationId={applicationId}
            moduleId={filters.moduleId || undefined}
            modules={app?.modules}
            onImportSuccess={loadTestCases}
          />
        </div>
      </div>

      {error && <div className="error-msg">{error}</div>}

      <div className="card" style={{ marginBottom: '1rem' }}>
        <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', marginBottom: '1rem' }}>
          <select
            value={filters.moduleId}
            onChange={(e) => setFilters((f) => ({ ...f, moduleId: e.target.value }))}
            style={{ padding: '0.4rem 0.6rem', minWidth: 140 }}
          >
            <option value="">Todos los módulos</option>
            {app?.modules?.map((m) => (
              <option key={m._id} value={m._id}>{m.name}</option>
            ))}
          </select>
          <select
            value={filters.releaseId}
            onChange={(e) => setFilters((f) => ({ ...f, releaseId: e.target.value }))}
            style={{ padding: '0.4rem 0.6rem', minWidth: 120 }}
          >
            <option value="">Todos los releases</option>
            {app?.releases?.map((r) => (
              <option key={r._id} value={r._id}>{r.version}</option>
            ))}
          </select>
          <select
            value={filters.status}
            onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value }))}
            style={{ padding: '0.4rem 0.6rem', minWidth: 120 }}
          >
            <option value="">Todos los estados</option>
            <option value="Not Run">Not Run</option>
            <option value="Passed">Passed</option>
            <option value="Failed">Failed</option>
            <option value="Blocked">Blocked</option>
          </select>
          <select
            value={filters.priority}
            onChange={(e) => setFilters((f) => ({ ...f, priority: e.target.value }))}
            style={{ padding: '0.4rem 0.6rem', minWidth: 120 }}
          >
            <option value="">Todas las prioridades</option>
            <option value="Low">Low</option>
            <option value="Medium">Medium</option>
            <option value="High">High</option>
            <option value="Critical">Critical</option>
          </select>
        </div>
      </div>

      {loading ? (
        <div className="loading">Cargando casos de prueba...</div>
      ) : (
        <>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Título</th>
                  <th>Módulo</th>
                  <th>Estado</th>
                  <th>Prioridad</th>
                  <th>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {testCases.list.length === 0 && (
                  <tr>
                    <td colSpan={6} style={{ textAlign: 'center', color: 'var(--text-secondary)', padding: '2rem' }}>
                      No hay casos de prueba. Crea uno o importa desde Excel/CSV.
                    </td>
                  </tr>
                )}
                {testCases.list.map((tc) => (
                  <tr key={tc._id}>
                    <td style={{ fontFamily: 'var(--font-mono)', fontSize: '0.8125rem' }}>{tc.testCaseId}</td>
                    <td>{tc.title}</td>
                    <td>{tc.moduleId?.name ?? tc.moduleId ?? '-'}</td>
                    <td>
                      <select
                        value={tc.status}
                        onChange={(e) => handleStatusChange(tc._id, e.target.value)}
                        disabled={updatingStatusId === tc._id}
                        className={`status-select status-${(tc.status || '').replace(/\s/g, '-').toLowerCase()}`}
                        title="Cambiar estado (se guarda al elegir)"
                      >
                        <option value="Not Run">Not Run</option>
                        <option value="Passed">Passed</option>
                        <option value="Failed">Failed</option>
                        <option value="Blocked">Blocked</option>
                      </select>
                    </td>
                    <td>
                      <span className={`badge badge-${tc.priority === 'Critical' ? 'danger' : tc.priority === 'High' ? 'warning' : 'info'}`}>
                        {tc.priority}
                      </span>
                    </td>
                    <td>
                      <button type="button" className="btn btn-sm btn-secondary" onClick={() => setEditingId(tc._id)}>Editar</button>
                      {' '}
                      <button type="button" className="btn btn-sm btn-danger" onClick={() => handleDelete(tc._id)}>Eliminar</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {testCases.total > limit && (
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '1rem' }}>
              <span style={{ color: 'var(--text-secondary)', fontSize: '0.875rem' }}>
                {page * limit + 1}-{Math.min((page + 1) * limit, testCases.total)} de {testCases.total}
              </span>
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <button type="button" className="btn btn-sm btn-secondary" disabled={page === 0} onClick={() => setPage((p) => p - 1)}>Anterior</button>
                <button type="button" className="btn btn-sm btn-secondary" disabled={(page + 1) * limit >= testCases.total} onClick={() => setPage((p) => p + 1)}>Siguiente</button>
              </div>
            </div>
          )}
        </>
      )}

      {editingId && createPortal(
        <TestCaseEditModal
          id={editingId}
          onClose={() => setEditingId(null)}
          onSuccess={() => { setEditingId(null); loadTestCases(); }}
        />,
        document.body
      )}
    </div>
  );
}

function TestCaseEditModal({ id, onClose, onSuccess }) {
  const [tc, setTc] = useState(null);
  const [form, setForm] = useState({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    api.testCases.get(id).then((data) => {
      setTc(data);
      setForm({
        title: data.title,
        description: data.description || '',
        preconditions: data.preconditions || '',
        expectedResult: data.expectedResult || '',
        actualResult: data.actualResult || '',
        status: data.status || 'Not Run',
        priority: data.priority || 'Medium',
        severity: data.severity || '',
        testType: data.testType || '',
        author: data.author || '',
      });
    }).catch(() => setError('No se pudo cargar')).finally(() => setLoading(false));
  }, [id]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      await api.testCases.update(id, form);
      onSuccess();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="loading">Cargando...</div>;

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-dialog card" style={{ maxWidth: 520 }} onClick={(e) => e.stopPropagation()}>
        <h3 className="modal-title">Editar caso de prueba</h3>
        {error && <div className="error-msg">{error}</div>}
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Título *</label>
            <input value={form.title || ''} onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))} required />
          </div>
          <div className="form-group">
            <label>Descripción</label>
            <textarea value={form.description || ''} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} />
          </div>
          <div className="form-group">
            <label>Precondiciones</label>
            <textarea value={form.preconditions || ''} onChange={(e) => setForm((f) => ({ ...f, preconditions: e.target.value }))} />
          </div>
          <div className="form-group">
            <label>Resultado esperado</label>
            <textarea value={form.expectedResult || ''} onChange={(e) => setForm((f) => ({ ...f, expectedResult: e.target.value }))} />
          </div>
          <div className="form-group">
            <label>Resultado actual</label>
            <textarea value={form.actualResult || ''} onChange={(e) => setForm((f) => ({ ...f, actualResult: e.target.value }))} />
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
            <div className="form-group">
              <label>Estado</label>
              <select value={form.status || ''} onChange={(e) => setForm((f) => ({ ...f, status: e.target.value }))}>
                <option value="Not Run">Not Run</option>
                <option value="Passed">Passed</option>
                <option value="Failed">Failed</option>
                <option value="Blocked">Blocked</option>
              </select>
            </div>
            <div className="form-group">
              <label>Prioridad</label>
              <select value={form.priority || ''} onChange={(e) => setForm((f) => ({ ...f, priority: e.target.value }))}>
                <option value="Low">Low</option>
                <option value="Medium">Medium</option>
                <option value="High">High</option>
                <option value="Critical">Critical</option>
              </select>
            </div>
          </div>
          <div style={{ display: 'flex', gap: '0.5rem', marginTop: '1rem' }}>
            <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Guardando...' : 'Guardar'}</button>
            <button type="button" className="btn btn-secondary" onClick={onClose}>Cancelar</button>
          </div>
        </form>
      </div>
    </div>
  );
}
