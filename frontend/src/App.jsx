import React from 'react';
import { BrowserRouter, Routes, Route, NavLink } from 'react-router-dom';
import { AppProvider } from './context/AppContext';
import Dashboard from './pages/Dashboard';
import ApplicationView from './pages/ApplicationView';
import ReleaseView from './pages/ReleaseView';
import TestCasesPage from './pages/TestCasesPage';

function Layout({ children }) {
  return (
    <div className="app-layout">
      <header className="app-header">
        <h1>QA Test Cases</h1>
        <nav className="app-nav">
          <NavLink to="/" end>Dashboard</NavLink>
        </nav>
      </header>
      <main className="main-content">{children}</main>
    </div>
  );
}

export default function App() {
  return (
    <AppProvider>
      <BrowserRouter>
        <Layout>
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/app/:applicationId" element={<ApplicationView />} />
            <Route path="/app/:applicationId/release/:releaseId" element={<ReleaseView />} />
            <Route path="/app/:applicationId/testcases" element={<TestCasesPage />} />
          </Routes>
        </Layout>
      </BrowserRouter>
    </AppProvider>
  );
}
