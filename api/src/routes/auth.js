import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { pool } from '../db/index.js';
import { config } from '../config.js';

const router = Router();

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

router.post('/register', async (req, res, next) => {
  try {
    const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (name.length < 2 || name.length > 120) {
      return res.status(400).json({
        error: { code: 'INVALID_NAME', message: 'Nama wajib diisi (2 hingga 120 karakter).' },
      });
    }

    if (!EMAIL_RE.test(email)) {
      return res.status(400).json({
        error: { code: 'INVALID_EMAIL', message: 'Format email tidak valid.' },
      });
    }

    if (password.length < 8) {
      return res.status(400).json({
        error: { code: 'WEAK_PASSWORD', message: 'Password minimal 8 karakter.' },
      });
    }

    const passwordHash = await bcrypt.hash(password, 10);

    // Role is always forced to 'user' regardless of request body.
    const result = await pool.query(
      `INSERT INTO users (name, email, password_hash, role)
       VALUES ($1, $2, $3, 'user')
       RETURNING id, name, email, role, created_at`,
      [name, email, passwordHash]
    );

    return res.status(201).json({ user: result.rows[0] });
  } catch (err) {
    if (err.code === '23505') {
      return res.status(409).json({
        error: { code: 'EMAIL_TAKEN', message: 'Email sudah terdaftar.' },
      });
    }
    return next(err);
  }
});

router.post('/login', async (req, res, next) => {
  try {
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (!EMAIL_RE.test(email) || password.length === 0) {
      return res.status(400).json({
        error: { code: 'INVALID_INPUT', message: 'Email dan password wajib diisi.' },
      });
    }

    const result = await pool.query(
      `SELECT id, name, email, password_hash, role, created_at
       FROM users
       WHERE email = $1`,
      [email]
    );

    const user = result.rows[0];
    const match = user ? await bcrypt.compare(password, user.password_hash) : false;

    if (!user || !match) {
      return res.status(401).json({
        error: { code: 'INVALID_CREDENTIALS', message: 'Email atau password salah.' },
      });
    }

    const token = jwt.sign(
      { sub: String(user.id), email: user.email, name: user.name, role: user.role },
      config.jwtSecret,
      { expiresIn: '1d' }
    );

    return res.status(200).json({
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        created_at: user.created_at,
      },
    });
  } catch (err) {
    return next(err);
  }
});

export default router;
