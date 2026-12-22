import { Router } from 'express';
import { pool } from '../db/index.js';
import { config } from '../config.js';
import { logger } from '../logger.js';
import { authenticate } from '../middleware/auth.js';

const router = Router();
const VALID_PAYMENT_MODES = new Set(['success', 'failed', 'slow']);

function elapsedMs(start) {
  return Number((Number(process.hrtime.bigint() - start) / 1e6).toFixed(2));
}

async function callPaymentService(orderId, amount, mode) {
  const paymentStart = process.hrtime.bigint();
  logger.info(
    {
      event: 'payment.requested',
      order_id: orderId,
      payment_mode: mode,
    },
    'Payment requested'
  );

  try {
    const response = await fetch(`${config.paymentServiceUrl}/pay`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ orderId, amount, mode }),
      signal: AbortSignal.timeout(config.paymentTimeoutMs),
    });

    if (!response.ok) {
      logger.warn(
        {
          event: 'payment.failed',
          error_type: 'payment_service_error',
          order_id: orderId,
          payment_mode: mode,
          payment_status: 'failed',
          http_status: response.status,
          duration_ms: elapsedMs(paymentStart),
        },
        'Payment service returned non-OK status'
      );
      return { status: 'failed' };
    }

    const body = await response.json();
    const paymentStatus = body?.status === 'success' ? 'success' : 'failed';

    if (paymentStatus === 'success') {
      logger.info(
        {
          event: 'payment.completed',
          order_id: orderId,
          payment_mode: mode,
          payment_status: paymentStatus,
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
          payment_status: paymentStatus,
          duration_ms: elapsedMs(paymentStart),
        },
        'Payment failed'
      );
    }

    return { status: paymentStatus };
  } catch (err) {
    const isTimeout = err?.name === 'TimeoutError' || err?.name === 'AbortError';
    logger.error(
      {
        event: 'payment.failed',
        error_type: isTimeout ? 'payment_timeout' : 'payment_service_error',
        order_id: orderId,
        payment_mode: mode,
        payment_status: 'failed',
        duration_ms: elapsedMs(paymentStart),
        err,
      },
      isTimeout ? 'Payment service request timed out' : 'Payment service call failed'
    );
    return { status: 'failed' };
  }
}

router.post('/', authenticate, async (req, res, next) => {
  const rawItems = req.body?.items;
  const paymentMode = req.body?.paymentMode;

  if (!Array.isArray(rawItems) || rawItems.length === 0) {
    return res.status(400).json({
      error: { code: 'EMPTY_ITEMS', message: 'Daftar item pesanan tidak boleh kosong.' },
    });
  }

  if (typeof paymentMode !== 'string' || !VALID_PAYMENT_MODES.has(paymentMode)) {
    return res.status(400).json({
      error: { code: 'INVALID_PAYMENT_MODE', message: 'paymentMode harus success, failed, atau slow.' },
    });
  }

  const aggregated = new Map();
  for (const item of rawItems) {
    const productId = Number(item?.productId);
    const qty = Number(item?.qty);
    if (!Number.isInteger(productId) || productId <= 0 || !Number.isInteger(qty) || qty < 1) {
      return res.status(400).json({
        error: { code: 'INVALID_ITEM', message: 'Setiap item membutuhkan productId dan qty minimal 1.' },
      });
    }
    aggregated.set(productId, (aggregated.get(productId) || 0) + qty);
  }

  const productIds = Array.from(aggregated.keys());
  const checkoutStart = process.hrtime.bigint();
  let order;

  logger.info(
    {
      event: 'checkout.started',
      payment_mode: paymentMode,
    },
    'Checkout started'
  );

  try {
    const productResult = await pool.query(
      `SELECT id, name, price, stock, is_active
       FROM products
       WHERE id = ANY($1::int[])`,
      [productIds]
    );

    const productMap = new Map(productResult.rows.map((p) => [p.id, p]));
    let total = 0;
    const verifiedItems = [];

    for (const [productId, qty] of aggregated.entries()) {
      const product = productMap.get(productId);
      if (!product || !product.is_active) {
        return res.status(400).json({
          error: { code: 'PRODUCT_UNAVAILABLE', message: `Produk dengan ID ${productId} tidak tersedia.` },
        });
      }
      if (product.stock < qty) {
        return res.status(409).json({
          error: {
            code: 'INSUFFICIENT_STOCK',
            message: `Stok "${product.name}" tidak mencukupi (tersisa ${product.stock}).`,
          },
        });
      }
      total += product.price * qty;
      verifiedItems.push({ productId, name: product.name, qty, price: product.price });
    }

    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      const orderInsert = await client.query(
        `INSERT INTO orders (user_id, total, status)
         VALUES ($1, $2, 'pending')
         RETURNING id, user_id, total, status, created_at`,
        [req.user.id, total]
      );
      order = orderInsert.rows[0];

      for (const item of verifiedItems) {
        await client.query(
          `INSERT INTO order_items (order_id, product_id, qty, price)
           VALUES ($1, $2, $3, $4)`,
          [order.id, item.productId, item.qty, item.price]
        );
      }
      await client.query('COMMIT');
      logger.info(
        {
          event: 'order.created',
          order_id: order.id,
          payment_mode: paymentMode,
          payment_status: order.status,
          duration_ms: elapsedMs(checkoutStart),
        },
        'Order created'
      );
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }

    const paymentResult = await callPaymentService(order.id, total, paymentMode);

    if (paymentResult.status === 'success') {
      const txClient = await pool.connect();
      try {
        await txClient.query('BEGIN');

        // Atomic conditional update prevents negative stock under concurrent checkouts.
        for (const item of verifiedItems) {
          const stockUpdate = await txClient.query(
            `UPDATE products
             SET stock = stock - $1
             WHERE id = $2 AND stock >= $1 AND is_active = TRUE
             RETURNING id`,
            [item.qty, item.productId]
          );
          if (stockUpdate.rowCount === 0) {
            await txClient.query('ROLLBACK');
            await pool.query(`UPDATE orders SET status = 'failed' WHERE id = $1`, [order.id]);
            logger.warn(
              {
                event: 'checkout.completed',
                order_id: order.id,
                payment_mode: paymentMode,
                payment_status: 'failed',
                duration_ms: elapsedMs(checkoutStart),
              },
              'Checkout failed due to insufficient stock'
            );
            return res.status(409).json({
              error: {
                code: 'INSUFFICIENT_STOCK',
                message: `Stok "${item.name}" sudah habis saat transaksi diproses. Pesanan ditandai gagal.`,
              },
            });
          }
        }

        const paidUpdate = await txClient.query(
          `UPDATE orders SET status = 'paid' WHERE id = $1 RETURNING id, user_id, total, status, created_at`,
          [order.id]
        );
        await txClient.query('COMMIT');
        order = paidUpdate.rows[0];
      } catch (err) {
        await txClient.query('ROLLBACK');
        throw err;
      } finally {
        txClient.release();
      }
    } else {
      const failedUpdate = await pool.query(
        `UPDATE orders SET status = 'failed' WHERE id = $1 RETURNING id, user_id, total, status, created_at`,
        [order.id]
      );
      order = failedUpdate.rows[0];
    }

    logger.info(
      {
        event: 'checkout.completed',
        order_id: order.id,
        payment_mode: paymentMode,
        payment_status: order.status,
        duration_ms: elapsedMs(checkoutStart),
      },
      'Checkout completed'
    );

    return res.status(201).json({
      order: {
        ...order,
        items: verifiedItems,
      },
      status: order.status,
    });
  } catch (err) {
    if (order?.id && err && typeof err === 'object') {
      err.orderId = order.id;
    }
    return next(err);
  }
});

router.get('/', authenticate, async (req, res, next) => {
  try {
    const isAdmin = req.user.role === 'admin';
    const orderQuery = isAdmin
      ? `SELECT o.id, o.user_id, u.name AS user_name, u.email AS user_email, o.total, o.status, o.created_at
         FROM orders o
         JOIN users u ON u.id = o.user_id
         ORDER BY o.created_at DESC, o.id DESC`
      : `SELECT o.id, o.user_id, u.name AS user_name, u.email AS user_email, o.total, o.status, o.created_at
         FROM orders o
         JOIN users u ON u.id = o.user_id
         WHERE o.user_id = $1
         ORDER BY o.created_at DESC, o.id DESC`;

    const orderResult = await pool.query(orderQuery, isAdmin ? [] : [req.user.id]);
    const orders = orderResult.rows;

    if (orders.length === 0) {
      return res.status(200).json({ data: [] });
    }

    const orderIds = orders.map((o) => o.id);
    const itemsResult = await pool.query(
      `SELECT oi.order_id, oi.product_id, p.name AS product_name, oi.qty, oi.price
       FROM order_items oi
       JOIN products p ON p.id = oi.product_id
       WHERE oi.order_id = ANY($1::int[])
       ORDER BY oi.id ASC`,
      [orderIds]
    );

    const itemsByOrder = new Map();
    for (const row of itemsResult.rows) {
      const list = itemsByOrder.get(row.order_id) || [];
      list.push({
        productId: row.product_id,
        productName: row.product_name,
        qty: row.qty,
        price: row.price,
      });
      itemsByOrder.set(row.order_id, list);
    }

    const data = orders.map((o) => ({
      ...o,
      items: itemsByOrder.get(o.id) || [],
    }));

    return res.status(200).json({ data });
  } catch (err) {
    return next(err);
  }
});

export default router;
