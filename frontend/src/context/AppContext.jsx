import React, { createContext, useContext, useState, useCallback } from 'react';
import { api } from '../services/api';

const AppContext = createContext(null);

export function AppProvider({ children }) {
  const [applications, setApplications] = useState([]);
  const [selectedApp, setSelectedApp] = useState(null);
  const [error, setError] = useState(null);

  const loadApplications = useCallback(async () => {
    setError(null);
    try {
      const list = await api.applications.list();
      setApplications(list);
      return list;
    } catch (err) {
      setError(err.message);
      return [];
    }
  }, []);

  const loadApplication = useCallback(async (id) => {
    setError(null);
    try {
      const app = await api.applications.get(id);
      setSelectedApp(app);
      return app;
    } catch (err) {
      setError(err.message);
      return null;
    }
  }, []);

  const value = {
    applications,
    selectedApp,
    error,
    setError,
    loadApplications,
    loadApplication,
    setSelectedApp,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp debe usarse dentro de AppProvider');
  return ctx;
}
