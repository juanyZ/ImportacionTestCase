import React, { useEffect, useState, useMemo } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import { api } from '../services/api';

/** Normaliza ejecución a forma { _id, testCaseId, title, status, priority, moduleId } para tabla y agrupación */
function executionToRow(exec) {
  const tc = exec.testCaseId && typeof exec.testCaseId === 'object' ? exec.testCaseId : {};
  return {
    _id: exec._id,
    testCaseId: tc.testCaseId || '',
    title: tc.title || '',
    status: exec.status,
    priority: tc.priority,
    moduleId: tc.moduleId,
  };
}

function groupCasesByModule(list) {
  const byModule = new Map();
  for (const tc of list) {
    const key = tc.moduleId?._id || tc.moduleId || '_sin_modulo_';
    const name = tc.moduleId?.name || 'Sin módulo';
    if (!byModule.has(key)) byModule.set(key, { name, cases: [] });
    byModule.get(key).cases.push(tc);
  }
  return Array.from(byModule.entries()).map(([id, { name, cases }]) => ({ id, name, cases }));
}

export default function ReleaseView() {
  const { applicationId, releaseId } = useParams();
  const navigate = useNavigate();
  const [app, setApp] = useState(null);
  const [release, setRelease] = useState(null);
  const [testCases, setTestCases] = useState({ list: [], total: 0 });
  const [loading, setLoading] = useState(true);
  const [seeding, setSeeding] = useState(false);
  const [updatingStatusId, setUpdatingStatusId] = useState(null);
  const [error, setError] = useState(null);
  const [collapsedModules, setCollapsedModules] = useState(new Set());

  const groups = useMemo(() => groupCasesByModule(testCases.list), [testCases.list]);

  const loadApp = async () => {
    try {
      const data = await api.applications.get(applicationId);
      setApp(data);
    } catch (_) {}
  };

  const loadRelease = async () => {
    try {
      const data = await api.releases.get(applicationId, releaseId);
      setRelease(data);
    } catch (_) {
      setRelease(null);
    }
  };

  const loadTestCases = async () => {
    setError(null);
    try {
      const data = await api.releases.executions(applicationId, releaseId);
      const list = (data.list || []).map(executionToRow);
      setTestCases({ list, total: list.length });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadApp();
    loadRelease();
  }, [applicationId, releaseId]);

  useEffect(() => {
    setLoading(true);
    loadTestCases();
  }, [applicationId, releaseId]);

  const handleSeedFromModules = async () => {
    setSeeding(true);
    setError(null);
    try {
      await api.releases.seedFromModules(applicationId, releaseId);
      loadTestCases();
      loadRelease();
    } catch (err) {
      setError(err.message);
    } finally {
      setSeeding(false);
    }
  };

  const handleStatusChange = async (executionId, newStatus) => {
    setUpdatingStatusId(executionId);
    try {
      await api.executions.update(executionId, { status: newStatus });
      loadTestCases();
    } catch (err) {
      setError(err.message);
    } finally {
      setUpdatingStatusId(null);
    }
  };

  const toggleModule = (moduleId) => {
    setCollapsedModules((prev) => {
      const next = new Set(prev);
      if (next.has(moduleId)) next.delete(moduleId);
      else next.add(moduleId);
      return next;
    });
  };

  const handleDeleteRelease = async () => {
    if (!window.confirm(`¿Eliminar el release "${release?.version}"? Los casos de este release quedarán sin asignar.`)) return;
    try {
      await api.releases.delete(applicationId, releaseId);
      navigate(`/app/${applicationId}`);
    } catch (err) {
      setError(err.message);
    }
  };

  if (!release) return <div className="loading">Cargando release...</div>;

  return (
    <div>
      <div style={{ marginBottom: '1.5rem' }}>
        <Link to={`/app/${applicationId}`} style={{ color: 'var(--text-secondary)', fontSize: '0.875rem', marginBottom: '0.5rem', display: 'inline-block' }}>
          ← {app?.name || 'Aplicación'}
        </Link>
        <div className="release-actions-bar">
          <h2 className="page-title" style={{ marginBottom: 0 }}>Release {release.version}</h2>
          <button type="button" className="btn btn-sm btn-danger" onClick={handleDeleteRelease} title="Eliminar este release">
            Eliminar release
          </button>
        </div>
        {release.description && <p className="page-subtitle" style={{ marginBottom: 0, marginTop: '0.25rem' }}>{release.description}</p>}
      </div>

      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <h3 className="section-title">Casos de prueba de este release</h3>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem', marginBottom: '1rem' }}>
          Carga los casos desde los módulos (una vez por release) y márcalos como Passed/Failed según ejecutes.
        </p>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem', alignItems: 'center' }}>
          <button
            type="button"
            className="btn btn-primary"
            onClick={handleSeedFromModules}
            disabled={seeding}
          >
            {seeding ? 'Cargando...' : 'Cargar casos desde módulos'}
          </button>
          <a
            href={api.importExport.export({ applicationId, releaseId }, 'xlsx')}
            download
            className="btn btn-secondary"
          >
            Exportar Excel (este release)
          </a>
          <a
            href={api.importExport.export({ applicationId, releaseId }, 'csv')}
            download
            className="btn btn-secondary"
          >
            Exportar CSV
          </a>
        </div>
      </div>

      {error && <div className="error-msg">{error}</div>}

      {loading ? (
        <div className="loading">Cargando casos de prueba...</div>
      ) : testCases.list.length === 0 ? (
        <div className="card">
          <div className="empty-state">
            <p>No hay casos en este release.</p>
            <p style={{ marginTop: '0.5rem', fontSize: '0.9rem' }}>Pulsa &quot;Cargar casos desde módulos&quot; para reutilizar los casos de prueba de todos los módulos en este release (cada release tiene su propio estado).</p>
          </div>
        </div>
      ) : (
        <div className="release-by-module">
          {groups.map(({ id, name, cases }) => {
            const isCollapsed = collapsedModules.has(id);
            return (
              <div key={id} className="release-module-group">
                <div
                  className="release-module-header"
                  onClick={() => toggleModule(id)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => e.key === 'Enter' && toggleModule(id)}
                  aria-expanded={!isCollapsed}
                >
                  <span className={`chevron ${isCollapsed ? 'collapsed' : ''}`} aria-hidden>▼</span>
                  <span>{name}</span>
                  <span className="count">{cases.length} caso{cases.length !== 1 ? 's' : ''}</span>
                </div>
                {!isCollapsed && (
                  <div className="release-module-content">
                    <div className="table-wrap">
                      <table>
                        <thead>
                          <tr>
                            <th>ID</th>
                            <th>Título</th>
                            <th>Estado</th>
                            <th>Prioridad</th>
                          </tr>
                        </thead>
                        <tbody>
                          {cases.map((tc) => (
                            <tr key={tc._id}>
                              <td style={{ fontFamily: 'var(--font-mono)', fontSize: '0.8125rem' }}>{tc.testCaseId}</td>
                              <td>{tc.title}</td>
                              <td>
                                <select
                                  value={tc.status}
                                  onChange={(e) => handleStatusChange(tc._id, e.target.value)}
                                  disabled={updatingStatusId === tc._id}
                                  aria-label={`Estado de ${tc.testCaseId}`}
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
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
