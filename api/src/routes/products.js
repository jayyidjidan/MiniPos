import { Router } from 'express';
import { pool } from '../db/index.js';
import { logger } from '../logger.js';
import { authenticate, requireAdmin } from '../middleware/auth.js';

const router = Router();
const PAGE_SIZE = 12;

function validateProductPayload(body) {
  const name = typeof body?.name === 'string' ? body.name.trim() : '';
  const description = typeof body?.description === 'string' ? body.description.trim() : '';
  const price = Number(body?.price);
  const stock = Number(body?.stock);
  const imageUrl = typeof body?.image_url === 'string'
    ? body.image_url.trim()
    : typeof body?.imageUrl === 'string'
      ? body.imageUrl.trim()
      : '';

  if (name.length < 2 || name.length > 150) {
    return { error: { code: 'INVALID_NAME', message: 'Nama produk wajib diisi (2 hingga 150 karakter).' } };
  }
  if (!Number.isInteger(price) || price < 0) {
    return { error: { code: 'INVALID_PRICE', message: 'Harga harus berupa bilangan bulat rupiah (>= 0).' } };
  }
  if (!Number.isInteger(stock) || stock < 0) {
    return { error: { code: 'INVALID_STOCK', message: 'Stok harus berupa bilangan bulat minimal 0.' } };
  }
  if (imageUrl && !/^(https?:\/\/|\/)/i.test(imageUrl)) {
    return { error: { code: 'INVALID_IMAGE_URL', message: 'URL gambar harus diawali http://, https://, atau /.' } };
  }

  return {
    data: { name, description, price, stock, imageUrl },
  };
}

router.get('/', async (req, res, next) => {
  try {
    const rawPage = req.query.page ?? '1';
    const page = Number(rawPage);
    if (!Number.isInteger(page) || page < 1) {
      return res.status(400).json({
        error: { code: 'INVALID_PAGE', message: 'Parameter page harus berupa bilangan bulat minimal 1.' },
      });
    }

    const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
    const offset = (page - 1) * PAGE_SIZE;

    const whereClauses = ['is_active = TRUE'];
    const params = [];

    if (search.length > 0) {
      params.push(`%${search}%`);
      whereClauses.push(`name ILIKE $${params.length}`);
    }

    const whereSql = whereClauses.join(' AND ');

    const countResult = await pool.query(
      `SELECT COUNT(*)::int AS total FROM products WHERE ${whereSql}`,
      params
    );

    const dataParams = [...params, PAGE_SIZE, offset];
    const dataResult = await pool.query(
      `SELECT id, name, description, price, stock, image_url, is_active, created_at
       FROM products
       WHERE ${whereSql}
       ORDER BY id ASC
       LIMIT $${dataParams.length - 1} OFFSET $${dataParams.length}`,
      dataParams
    );

    return res.status(200).json({
      data: dataResult.rows,
      total: countResult.rows[0].total,
      page,
      pageSize: PAGE_SIZE,
    });
  } catch (err) {
    return next(err);
  }
});

router.post('/', authenticate, requireAdmin, async (req, res, next) => {
  try {
    const parsed = validateProductPayload(req.body);
    if (parsed.error) {
      return res.status(400).json({ error: parsed.error });
    }

    const { name, description, price, stock, imageUrl } = parsed.data;
    const result = await pool.query(
      `INSERT INTO products (name, description, price, stock, image_url, is_active)
       VALUES ($1, $2, $3, $4, $5, TRUE)
       RETURNING id, name, description, price, stock, image_url, is_active, created_at`,
      [name, description, price, stock, imageUrl]
    );

    const product = result.rows[0];

    logger.info({
      event: 'product.created',
      product_id: product.id,
      product_name: product.name,
      price: product.price,
      stock: product.stock,
      created_by_id: req.user.id,
      created_by_role: req.user.role,
    }, 'Product created');

    return res.status(201).json({ product });
  } catch (err) {
    return next(err);
  }
});

router.put('/:id', authenticate, requireAdmin, async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({
        error: { code: 'INVALID_ID', message: 'ID produk tidak valid.' },
      });
    }

    const parsed = validateProductPayload(req.body);
    if (parsed.error) {
      return res.status(400).json({ error: parsed.error });
    }

    const { name, description, price, stock, imageUrl } = parsed.data;
    const result = await pool.query(
      `UPDATE products
       SET name = $1, description = $2, price = $3, stock = $4, image_url = $5
       WHERE id = $6 AND is_active = TRUE
       RETURNING id, name, description, price, stock, image_url, is_active, created_at`,
      [name, description, price, stock, imageUrl, id]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({
        error: { code: 'NOT_FOUND', message: 'Produk tidak ditemukan.' },
      });
    }

    return res.status(200).json({ product: result.rows[0] });
  } catch (err) {
    return next(err);
  }
});

router.delete('/:id', authenticate, requireAdmin, async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({
        error: { code: 'INVALID_ID', message: 'ID produk tidak valid.' },
      });
    }

    // Soft delete preserves historical order_items references.
    const result = await pool.query(
      `UPDATE products SET is_active = FALSE WHERE id = $1 AND is_active = TRUE RETURNING id`,
      [id]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({
        error: { code: 'NOT_FOUND', message: 'Produk tidak ditemukan.' },
      });
    }

    return res.status(204).send();
  } catch (err) {
    return next(err);
  }
});

export default router;
