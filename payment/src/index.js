import 'dotenv/config';
import express from 'express';
import { logger } from './logger.js';

const PORT = Number(process.env.PORT || 4000);
const SLOW_DELAY_MS = Number(process.env.SLOW_DELAY_MS || 3000);
const VALID_MODES = new Set(['success', 'failed', 'slow']);

const app = express();
app.use(express.json());

app.use((req, res, next) => {
  const start = process.hrtime.bigint();
  res.on('finish', () => {
    const durationMs = Number(process.hrtime.bigint() - start) / 1e6;
    logger.info({
      method: req.method,
      path: req.path,
      status: res.statusCode,
      duration_ms: Number(durationMs.toFixed(2)),
    });
  });
  next();
});

app.get('/health', (_req, res) => {
  res.status(200).json({ status: 'ok' });
});

app.post('/pay', async (req, res) => {
  const { orderId, amount, mode } = req.body ?? {};

  if (!Number.isInteger(orderId) || orderId <= 0) {
    return res.status(400).json({
      error: { code: 'INVALID_ORDER_ID', message: 'orderId harus berupa bilangan bulat positif.' },
    });
  }

  if (!Number.isInteger(amount) || amount <= 0) {
    return res.status(400).json({
      error: { code: 'INVALID_AMOUNT', message: 'amount harus berupa bilangan bulat positif.' },
    });
  }

  if (typeof mode !== 'string' || !VALID_MODES.has(mode)) {
    return res.status(400).json({
      error: { code: 'INVALID_MODE', message: 'mode harus berupa success, failed, atau slow.' },
    });
  }

  if (mode === 'slow') {
    await new Promise((resolve) => setTimeout(resolve, SLOW_DELAY_MS));
    return res.status(200).json({ orderId, status: 'success' });
  }

  const status = mode === 'success' ? 'success' : 'failed';
  return res.status(200).json({ orderId, status });
});

app.use((_req, res) => {
  res.status(404).json({
    error: { code: 'NOT_FOUND', message: 'Endpoint tidak ditemukan.' },
  });
});

app.use((err, _req, res, _next) => {
  logger.error({ err: err.message }, 'Unhandled error');
  res.status(500).json({
    error: { code: 'INTERNAL_ERROR', message: 'Terjadi kesalahan pada layanan pembayaran.' },
  });
});

app.listen(PORT, () => {
  logger.info({ port: PORT }, 'Payment service started');
});
