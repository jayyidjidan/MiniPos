import { Router } from 'express';
import { pool } from '../db/index.js';

const router = Router();

router.get('/', async (_req, res) => {
  try {
    await pool.query('SELECT 1');
    return res.status(200).json({ status: 'ok' });
  } catch {
    return res.status(503).json({
      error: { code: 'DATABASE_UNAVAILABLE', message: 'Koneksi database sedang terputus.' },
    });
  }
});

export default router;
