import 'dotenv/config';
import express from 'express';
import { logger } from './logger.js';

const PORT = Number(process.env.PORT || 4000);
const SLOW_DELAY_MS = Number(process.env.SLOW_DELAY_MS || 3000);
const VALID_MODES = new Set(['success', 'failed', 'slow']);

const app = express();
app.use(express.json());

function elapsedMs(start) {
  return Number((Number(process.hrtime.bigint() - start) / 1e6).toFixed(2));
}

app.use((req, res, next) => {
  const start = process.hrtime.bigint();
  res.on('finish', () => {
    const entry = {
      method: req.method,
      path: req.path,
      status: res.statusCode,
      duration_ms: elapsedMs(start),
    };
    if (res.statusCode >= 500) {
      logger.error(entry);
    } else if (res.statusCode >= 400) {
      logger.warn(entry);
    } else {
      logger.info(entry);
    }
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

  const paymentStart = process.hrtime.bigint();
  logger.info(
    {
      event: 'payment.requested',
      order_id: orderId,
      payment_mode: mode,
    },
    'Payment requested'
  );

  if (mode === 'slow') {
    await new Promise((resolve) => setTimeout(resolve, SLOW_DELAY_MS));
    logger.info(
      {
        event: 'payment.completed',
        order_id: orderId,
        payment_mode: mode,
        payment_status: 'success',
        duration_ms: elapsedMs(paymentStart),
      },
      'Payment completed'
    );
    return res.status(200).json({ orderId, status: 'success' });
  }

  const status = mode === 'success' ? 'success' : 'failed';
  if (status === 'success') {
    logger.info(
      {
        event: 'payment.completed',
        order_id: orderId,
        payment_mode: mode,
        payment_status: status,
        duration_ms: elapsedMs(paymentStart),
      },
      'Payment completed'
    );
  } else {
    logger.warn(
      {
        event: 'payment.failed',
        order_id: orderId,
        payment_mode: mode,
        payment_status: status,
        duration_ms: elapsedMs(paymentStart),
      },
      'Payment failed'
    );
  }
  return res.status(200).json({ orderId, status });
});

app.use((_req, res) => {
  res.status(404).json({
    error: { code: 'NOT_FOUND', message: 'Endpoint tidak ditemukan.' },
  });
});

app.use((err, req, res, _next) => {
  const orderId = Number.isInteger(req.body?.orderId) ? req.body.orderId : undefined;
  const logPayload = {
    error_type: err?.name === 'TimeoutError' || err?.name === 'AbortError' ? 'payment_timeout' : 'internal_error',
    method: req.method,
    path: req.path,
    err,
  };
  if (orderId !== undefined) {
    logPayload.order_id = orderId;
  }

  logger.error(logPayload, 'Unhandled payment service error');
  res.status(500).json({
    error: { code: 'INTERNAL_ERROR', message: 'Terjadi kesalahan pada layanan pembayaran.' },
  });
});

app.listen(PORT, () => {
  logger.info({ port: PORT }, 'Payment service started');
});
