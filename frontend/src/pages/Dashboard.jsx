import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import ApplicationManager from '../components/ApplicationManager';
import { api } from '../services/api';

export default function Dashboard() {
  const navigate = useNavigate();
  const { applications, loadApplications, error, setError } = useApp();
  const [seeding, setSeeding] = useState(false);

  useEffect(() => {
    loadApplications();
  }, [loadApplications]);

  const handleCreateDemoPlaywright = async () => {
    setSeeding(true);
    setError(null);
    try {
      const data = await api.seed.createDemoPlaywright();
      await loadApplications();
      if (data?.appId) navigate(`/app/${data.appId}`);
    } catch (err) {
      setError(err.message);
    } finally {
      setSeeding(false);
    }
  };

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem', marginBottom: '1.5rem' }}>
        <div>
          <h2 className="page-title">Aplicaciones</h2>
          <p className="page-subtitle">Gestiona tus proyectos y casos de prueba</p>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          <button type="button" className="btn btn-secondary" onClick={handleCreateDemoPlaywright} disabled={seeding} title="Crea la aplicación Demo Playwright con 5 casos listos para ejecutar con Playwright">
            {seeding ? 'Creando...' : 'Crear Demo Playwright'}
          </button>
          <ApplicationManager mode="create" onSuccess={loadApplications} />
        </div>
      </div>

      {error && (
        <div className="error-msg" role="alert">
          {error}
          <button type="button" className="btn btn-sm btn-secondary" style={{ marginLeft: '0.5rem' }} onClick={() => setError(null)}>
            Cerrar
          </button>
        </div>
      )}

      <div className="grid-cards">
        {applications.length === 0 && !error && (
          <div className="card" style={{ gridColumn: '1 / -1' }}>
            <div className="empty-state">
              <p>No hay aplicaciones. Crea una para comenzar.</p>
            </div>
          </div>
        )}
        {applications.map((app) => (
          <div key={app._id} className="card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.75rem' }}>
              <h3 style={{ fontSize: '1.1rem', fontWeight: 600 }}>
                <Link to={`/app/${app._id}`} className="link-card">{app.name}</Link>
              </h3>
              <span className={`badge badge-${app.status === 'active' ? 'success' : 'info'}`}>{app.status}</span>
            </div>
            {app.description && <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem', marginBottom: '0.75rem' }}>{app.description}</p>}
            <div className="card-stats">
              <span>{app.modulesCount ?? 0} módulos</span>
              <span>{app.releasesCount ?? 0} releases</span>
              <span>{app.testCasesCount ?? 0} casos</span>
            </div>
            <div style={{ marginTop: '1rem', display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
              <Link to={`/app/${app._id}`} className="btn btn-sm btn-primary">Abrir</Link>
              <ApplicationManager mode="edit" application={app} onSuccess={loadApplications} />
              <ApplicationManager mode="delete" application={app} onSuccess={loadApplications} />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
