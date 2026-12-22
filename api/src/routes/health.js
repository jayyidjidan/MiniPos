import { Router } from 'express';
import { pool } from '../db/index.js';
import { logger } from '../logger.js';

const router = Router();

router.get('/', async (_req, res) => {
  try {
    await pool.query('SELECT 1');
    return res.status(200).json({ status: 'ok' });
  } catch (err) {
    logger.error({ error_type: 'database_error', err }, 'Database health check failed');
    return res.status(503).json({
      error: { code: 'DATABASE_UNAVAILABLE', message: 'Koneksi database sedang terputus.' },
    });
  }
});

export default router;
