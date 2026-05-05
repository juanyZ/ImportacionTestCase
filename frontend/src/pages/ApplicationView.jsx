import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../services/api';
import ModuleManager from '../components/ModuleManager';
import ReleaseManager from '../components/ReleaseManager';
import ImportExportManager from '../components/ImportExportManager';
import PdfReportModal from '../components/PdfReportModal';

export default function ApplicationView() {
  const { applicationId } = useParams();
  const [app, setApp] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [pdfModalOpen, setPdfModalOpen] = useState(false);
  const [modulesOpen, setModulesOpen] = useState(true);
  const [modulesOpenInitialized, setModulesOpenInitialized] = useState(false);

  const load = async () => {
    setError(null);
    try {
      const data = await api.applications.get(applicationId);
      setApp(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteModule = async (moduleId, moduleName) => {
    if (!window.confirm(`¿Eliminar el módulo "${moduleName}" y todos sus casos de prueba?`)) return;
    try {
      await api.modules.delete(applicationId, moduleId);
      load();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDeleteRelease = async (releaseId, version) => {
    if (!window.confirm(`¿Eliminar el release "${version}"? Los casos de este release quedarán sin asignar.`)) return;
    try {
      await api.releases.delete(applicationId, releaseId);
      load();
    } catch (err) {
      setError(err.message);
    }
  };

  useEffect(() => {
    load();
  }, [applicationId]);

  useEffect(() => {
    if (modulesOpenInitialized) return;
    const count = app?.modules?.length ?? 0;
    // Si hay muchos módulos, arranca colapsado para no incomodar el layout.
    if (app) {
      setModulesOpen(count <= 8);
      setModulesOpenInitialized(true);
    }
  }, [app, modulesOpenInitialized]);

  if (loading) return <div className="loading">Cargando...</div>;
  if (error || !app) return <div className="error-msg">{error || 'Aplicación no encontrada'}</div>;

  return (
    <div>
      <div style={{ marginBottom: '1.5rem' }}>
        <Link to="/" style={{ color: 'var(--text-secondary)', fontSize: '0.875rem', marginBottom: '0.5rem', display: 'inline-block' }}>
          ← Dashboard
        </Link>
        <h2 className="page-title">{app.name}</h2>
        {app.description && <p className="page-subtitle" style={{ marginBottom: 0 }}>{app.description}</p>}
      </div>

      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <h3 className="section-title">Módulos</h3>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem', marginBottom: '1rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => setModulesOpen((v) => !v)}
              aria-expanded={modulesOpen}
              title={modulesOpen ? 'Ocultar lista de módulos' : 'Mostrar lista de módulos'}
            >
              <span aria-hidden style={{ display: 'inline-flex', transform: modulesOpen ? 'rotate(0deg)' : 'rotate(-90deg)', transition: 'transform 0.2s' }}>▼</span>
              {modulesOpen ? 'Ocultar' : 'Mostrar'}
            </button>
            <span style={{ color: 'var(--text-secondary)', fontSize: '0.875rem' }}>{app.modules?.length ?? 0} módulos</span>
          </div>
          <ModuleManager applicationId={applicationId} onSuccess={load} />
        </div>
        {modulesOpen && (
          <div className="modules-list">
            <ul style={{ listStyle: 'none' }}>
              {(!app.modules || app.modules.length === 0) && (
                <li style={{ color: 'var(--text-secondary)', padding: '0.5rem 0' }}>No hay módulos. Crea uno para generar casos de prueba automáticamente.</li>
              )}
              {app.modules?.map((m) => (
                <li key={m._id} className="list-row-with-actions">
                  <Link to={`/app/${applicationId}/testcases?moduleId=${m._id}`}>{m.name}</Link>
                  {m.description && <span style={{ color: 'var(--text-secondary)', fontSize: '0.875rem', marginLeft: '0.5rem' }}>— {m.description}</span>}
                  <button type="button" className="btn btn-sm btn-danger" style={{ marginLeft: 'auto' }} onClick={() => handleDeleteModule(m._id, m.name)} title="Eliminar módulo">
                    Eliminar
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <h3 className="section-title">Releases</h3>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem', marginBottom: '1rem' }}>
          <span style={{ color: 'var(--text-secondary)', fontSize: '0.875rem' }}>{app.releases?.length ?? 0} releases</span>
          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => setPdfModalOpen(true)}
              disabled={!app.releases?.length}
              title="Generar informe PDF con resumen por release (estilo FASTIME)"
            >
              Informe PDF
            </button>
            <ReleaseManager applicationId={applicationId} releases={app.releases} onSuccess={load} />
          </div>
        </div>
        {pdfModalOpen && (
          <PdfReportModal
            applicationId={applicationId}
            appName={app.name}
            releases={app.releases}
            onClose={() => setPdfModalOpen(false)}
          />
        )}
        <ul style={{ listStyle: 'none' }}>
          {(!app.releases || app.releases.length === 0) && (
            <li style={{ color: 'var(--text-secondary)', padding: '0.5rem 0' }}>No hay releases. Crea uno (ej: 0.01, 1.0.0) y entra para cargar casos y marcarlos Passed/Failed.</li>
          )}
          {app.releases?.map((r) => (
            <li key={r._id} className="list-row-with-actions">
              <Link to={`/app/${applicationId}/release/${r._id}`} style={{ fontWeight: 600 }}>Release {r.version}</Link>
              {r.description && <span style={{ color: 'var(--text-secondary)', fontSize: '0.875rem', marginLeft: '0.5rem' }}>— {r.description}</span>}
              <span style={{ marginLeft: '0.5rem', fontSize: '0.8125rem', color: 'var(--text-muted)' }}>→ ejecutar y marcar casos</span>
              <button type="button" className="btn btn-sm btn-danger" style={{ marginLeft: 'auto' }} onClick={() => handleDeleteRelease(r._id, r.version)} title="Eliminar release">
                Eliminar
              </button>
            </li>
          ))}
        </ul>
      </div>

      <div className="card" style={{ marginTop: '1rem' }}>
        <h3 className="section-title">Ver todos los casos (por módulo)</h3>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem', marginBottom: '0.75rem' }}>
          Para trabajar por release (cargar casos, marcar Passed/Failed, exportar), entra en un release arriba. Para ver o editar por módulo:
        </p>
        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          <ImportExportManager applicationId={applicationId} modules={app.modules} onImportSuccess={load} />
          <Link to={`/app/${applicationId}/testcases`} className="btn btn-secondary">
            Ver todos los casos
          </Link>
        </div>
      </div>
    </div>
  );
}
