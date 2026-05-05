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
  const [removingModuleId, setRemovingModuleId] = useState(null);
  const [playwrightBaseUrl, setPlaywrightBaseUrl] = useState('');
  const [playwrightRunning, setPlaywrightRunning] = useState(false);
  const [playwrightError, setPlaywrightError] = useState(null);

  const groups = useMemo(() => groupCasesByModule(testCases.list), [testCases.list]);

  // Al entrar a la sección, todos los módulos empiezan colapsados.
  // Solo inicializamos una vez: si el usuario ya abrió/cerró algo, respetamos su preferencia.
  useEffect(() => {
    if (!groups.length) return;
    setCollapsedModules((prev) => {
      if (prev.size > 0) return prev;
      return new Set(groups.map((g) => g.id));
    });
  }, [groups]);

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

  // Polling: estado de Playwright y lista de ejecuciones mientras corre
  useEffect(() => {
    if (!playwrightRunning || !releaseId || !applicationId) return;
    const interval = setInterval(async () => {
      try {
        const status = await api.releases.runPlaywrightStatus(applicationId, releaseId);
        if (!status.running) {
          setPlaywrightRunning(false);
          loadTestCases();
          return;
        }
        loadTestCases();
      } catch (_) {}
    }, 2500);
    return () => clearInterval(interval);
  }, [playwrightRunning, releaseId, applicationId]);

  const handleRunPlaywright = async () => {
    if (!applicationId || !releaseId) {
      setPlaywrightError('No se pudo obtener la aplicación o el release. Entrá al release desde el Dashboard.');
      return;
    }
    let baseUrl = playwrightBaseUrl.trim();
    if (!baseUrl) {
      setPlaywrightError('Indicá la URL de la aplicación bajo prueba (ej. https://www.ejemplo.com)');
      return;
    }
    if (!/^https?:\/\//i.test(baseUrl)) baseUrl = 'https://' + baseUrl;
    setPlaywrightError(null);
    try {
      await api.releases.runPlaywright(applicationId, releaseId, { baseUrl });
      setPlaywrightRunning(true);
    } catch (err) {
      const msg = err.message || '';
      setPlaywrightError(
        msg.includes('No encontrado') || msg.includes('Not Found')
          ? 'Release no encontrado. Entrá al release desde la aplicación (Dashboard → aplicación → release).'
          : msg
      );
    }
  };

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

  const handleRemoveModuleFromRelease = async (moduleId) => {
    if (moduleId === '_sin_modulo_') return;
    if (!window.confirm('¿Quitar este módulo de este release? Se eliminarán solo las ejecuciones de este release para ese módulo.')) return;
    setRemovingModuleId(moduleId);
    setError(null);
    try {
      await api.releases.removeModuleFromRelease(applicationId, releaseId, moduleId);
      loadTestCases();
    } catch (err) {
      setError(err.message);
    } finally {
      setRemovingModuleId(null);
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

      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <h3 className="section-title">Ejecutar con Playwright</h3>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem', marginBottom: '1rem' }}>
          Ejecutá todos los casos de este release en el navegador contra la URL que indiques. Los resultados se actualizarán en la lista de abajo.
        </p>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem', alignItems: 'center' }}>
          <input
            type="url"
            placeholder="URL de la app bajo prueba (ej. http://localhost:3000)"
            value={playwrightBaseUrl}
            onChange={(e) => setPlaywrightBaseUrl(e.target.value)}
            disabled={playwrightRunning}
            style={{
              padding: '0.55rem 0.85rem',
              minWidth: 280,
              background: 'rgba(15, 23, 42, 0.8)',
              border: '1px solid var(--border)',
              color: 'var(--text-primary)',
              borderRadius: 'var(--radius-sm)',
              fontSize: '0.9375rem',
            }}
          />
          <button
            type="button"
            className="btn btn-primary"
            onClick={handleRunPlaywright}
            disabled={playwrightRunning || testCases.list.length === 0}
            title={testCases.list.length === 0 ? 'Cargá casos desde módulos primero' : 'Ejecutar todos los casos con Playwright'}
          >
            {playwrightRunning ? 'Ejecutando…' : 'Ejecutar todo con Playwright'}
          </button>
          {playwrightRunning && (
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', color: 'var(--accent)', fontSize: '0.875rem' }}>
              <span className="playwright-spinner" aria-hidden>⟳</span>
              La lista se actualiza automáticamente.
            </span>
          )}
        </div>
        {playwrightError && <div className="error-msg" style={{ marginTop: '0.75rem' }}>{playwrightError}</div>}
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
                  {id !== '_sin_modulo_' && (
                    <button
                      type="button"
                      className="btn btn-sm btn-danger"
                      onClick={(e) => { e.stopPropagation(); handleRemoveModuleFromRelease(id); }}
                      disabled={removingModuleId === id}
                      title="Quitar este módulo de este release"
                    >
                      {removingModuleId === id ? 'Quitando...' : 'Quitar de este release'}
                    </button>
                  )}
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
