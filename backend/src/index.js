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
