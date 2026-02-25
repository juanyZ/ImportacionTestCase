import { logger } from '../utils/logger.js';

export function errorHandler(err, req, res, _next) {
  logger.error(err.message || err);
  const status = err.statusCode || err.status || 500;
  const message = process.env.NODE_ENV === 'production' && status === 500
    ? 'Error interno del servidor'
    : (err.message || 'Error interno del servidor');
  res.status(status).json({ error: message });
}
