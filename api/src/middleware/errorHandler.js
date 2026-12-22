import { logger } from '../logger.js';

export function notFoundHandler(_req, res) {
  res.status(404).json({
    error: { code: 'NOT_FOUND', message: 'Endpoint tidak ditemukan.' },
  });
}

function classifyError(err) {
  if (err?.name === 'TimeoutError' || err?.name === 'AbortError' || err?.code === 'ETIMEDOUT') {
    return 'timeout_error';
  }
  if (
    typeof err?.code === 'string' &&
    (/^[0-9A-Z]{5}$/.test(err.code) || err.code === 'ECONNREFUSED' || err.code === 'ECONNRESET')
  ) {
    return 'database_error';
  }
  return 'internal_error';
}

export function errorHandler(err, req, res, _next) {
  if (err?.type === 'entity.parse.failed') {
    logger.warn(
      { error_type: 'invalid_json', method: req.method, path: req.path },
      'Invalid JSON request body'
    );
    return res.status(400).json({
      error: { code: 'INVALID_JSON', message: 'Format JSON pada permintaan tidak valid.' },
    });
  }

  const errorType = classifyError(err);
  const orderId = err?.orderId ?? (Number.isInteger(req.body?.orderId) ? req.body.orderId : undefined);
  const logPayload = {
    error_type: errorType,
    method: req.method,
    path: req.path,
    err,
  };
  if (orderId !== undefined) {
    logPayload.order_id = orderId;
  }

  logger.error(logPayload, errorType === 'database_error' ? 'Database error' : 'Unhandled API error');
  return res.status(500).json({
    error: { code: 'INTERNAL_ERROR', message: 'Terjadi kesalahan pada server.' },
  });
}
