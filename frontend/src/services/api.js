const BASE = (import.meta.env.VITE_API_URL || '') + '/api';

async function request(path, options = {}) {
  const url = path.startsWith('http') ? path : `${BASE}${path}`;
  const res = await fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
  });
  if (res.status === 204) return null;
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg = data?.error || (res.status === 404 ? 'No encontrado' : res.statusText) || 'Error en la petición';
    throw new Error(String(msg));
  }
  return data;
}

export const api = {
  applications: {
    list: (params) => request(`/applications${params ? `?${new URLSearchParams(params)}` : ''}`),
    get: (id) => request(`/applications/${id}`),
    create: (body) => request('/applications', { method: 'POST', body: JSON.stringify(body) }),
    update: (id, body) => request(`/applications/${id}`, { method: 'PUT', body: JSON.stringify(body) }),
    delete: (id) => request(`/applications/${id}`, { method: 'DELETE' }),
  },
  modules: {
    list: (applicationId) => request(`/applications/${applicationId}/modules`),
    get: (applicationId, id) => request(`/applications/${applicationId}/modules/${id}`),
    create: (applicationId, body) =>
      request(`/applications/${applicationId}/modules`, { method: 'POST', body: JSON.stringify(body) }),
    update: (applicationId, id, body) =>
      request(`/applications/${applicationId}/modules/${id}`, { method: 'PUT', body: JSON.stringify(body) }),
    delete: (applicationId, id) =>
      request(`/applications/${applicationId}/modules/${id}`, { method: 'DELETE' }),
  },
  releases: {
    list: (applicationId) => request(`/applications/${applicationId}/releases`),
    get: (applicationId, id) => request(`/applications/${applicationId}/releases/${id}`),
    create: (applicationId, body) =>
      request(`/applications/${applicationId}/releases`, { method: 'POST', body: JSON.stringify(body) }),
    update: (applicationId, id, body) =>
      request(`/applications/${applicationId}/releases/${id}`, { method: 'PUT', body: JSON.stringify(body) }),
    delete: (applicationId, id) =>
      request(`/applications/${applicationId}/releases/${id}`, { method: 'DELETE' }),
    cloneTestCases: (applicationId, body) =>
      request(`/applications/${applicationId}/releases/clone`, {
        method: 'POST',
        body: JSON.stringify(body),
      }),
    seedFromModules: (applicationId, releaseId) =>
      request(`/applications/${applicationId}/releases/${releaseId}/seed-from-modules`, {
        method: 'POST',
      }),
    removeModuleFromRelease: (applicationId, releaseId, moduleId) =>
      request(`/applications/${applicationId}/releases/${releaseId}/modules/${moduleId}`, {
        method: 'DELETE',
      }),
    executions: (applicationId, releaseId) =>
      request(`/applications/${applicationId}/releases/${releaseId}/executions`),
    runPlaywright: (applicationId, releaseId, body) =>
      request(`/applications/${applicationId}/releases/${releaseId}/run-playwright`, {
        method: 'POST',
        body: JSON.stringify(body),
      }),
    runPlaywrightStatus: (applicationId, releaseId) =>
      request(`/applications/${applicationId}/releases/${releaseId}/run-playwright/status`),
  },
  executions: {
    update: (id, body) => request(`/executions/${id}`, { method: 'PUT', body: JSON.stringify(body) }),
  },
  testCases: {
    list: (params) => request(`/testcases?${new URLSearchParams(params)}`),
    get: (id) => request(`/testcases/${id}`),
    create: (body) => request('/testcases', { method: 'POST', body: JSON.stringify(body) }),
    update: (id, body) => request(`/testcases/${id}`, { method: 'PUT', body: JSON.stringify(body) }),
    delete: (id) => request(`/testcases/${id}`, { method: 'DELETE' }),
  },
  seed: {
    createDemoPlaywright: () => request('/seed/playwright', { method: 'POST' }),
  },
  importExport: {
    import: (formData) => {
      return fetch(`${BASE}/import/testcases`, {
        method: 'POST',
        body: formData,
      }).then(async (res) => {
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.error || res.statusText);
        return data;
      });
    },
    export: (params, format = 'xlsx') => {
      const qs = new URLSearchParams({ ...params, format });
      return `${BASE}/export/testcases?${qs}`;
    },
  },
};
