import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import morgan from 'morgan';
import { connectDatabase } from './config/database.js';
import { errorHandler } from './middleware/errorHandler.js';
import applicationRoutes from './routes/applicationRoutes.js';
import moduleRoutes from './routes/moduleRoutes.js';
import releaseRoutes from './routes/releaseRoutes.js';
import testCaseRoutes from './routes/testCaseRoutes.js';
import executionRoutes from './routes/executionRoutes.js';
import importExportRoutes from './routes/importExportRoutes.js';
import { seedPlaywright } from './controllers/seedController.js';

const app = express();
const PORT = process.env.PORT || 4000;

app.use(cors({ origin: process.env.CORS_ORIGIN || true, credentials: true }));
app.use(morgan('dev'));
app.use(express.json({ limit: '2mb' }));

app.use('/api/applications', applicationRoutes);
app.use('/api/applications/:applicationId/modules', moduleRoutes);
app.use('/api/applications/:applicationId/releases', releaseRoutes);
app.use('/api/testcases', testCaseRoutes);
app.use('/api/executions', executionRoutes);
app.use('/api', importExportRoutes);

app.get('/api/health', (req, res) => res.json({ ok: true, timestamp: new Date().toISOString() }));
app.post('/api/seed/playwright', seedPlaywright);

// Rutas /api no definidas → 404 en JSON (evita que el cliente vea "Not Found" genérico)
app.use('/api', (req, res) => {
  res.status(404).json({ error: 'Ruta no encontrada', path: req.originalUrl });
});

app.use(errorHandler);

connectDatabase()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`Servidor escuchando en http://localhost:${PORT}`);
    });
  })
  .catch((err) => {
    console.error('No se pudo iniciar el servidor:', err);
    process.exit(1);
  });
