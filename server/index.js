const path = require('path');
const express = require('express');
const dotenv = require('dotenv');
const { getPool, pingDb } = require('./db');
const { paypalCreateOrder, paypalCaptureOrder } = require('./paypal');

dotenv.config();

const app = express();
app.use(express.json({ limit: '1mb' }));

const PORT = Number(process.env.PORT || 3000);
const FRONTEND_DIR = path.join(__dirname, '..', 'frontend');

app.use(express.static(FRONTEND_DIR));

app.get('/', (_req, res) => {
  res.redirect('/comp7780_home.html');
});

app.get('/api/health', async (_req, res) => {
  try {
    await pingDb();
    res.json({ ok: true, db: 'ok' });
  } catch (e) {
    res.status(500).json({ ok: false, db: 'error', message: e.message });
  }
});

app.get('/api/config', (_req, res) => {
  res.json({
    paypalClientId: process.env.PAYPAL_CLIENT_ID || '',
    currency: 'HKD',
  });
});

app.get('/api/products', async (_req, res) => {
  try {
    const pool = getPool();
    const [rows] = await pool.execute(
      `SELECT sku, name, grade, price, image_file AS img
       FROM products
       WHERE active = 1
       ORDER BY id ASC`
    );
    res.json({ products: rows || [] });
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

function requireNonEmptyString(value, fieldName) {
  if (typeof value !== 'string' || value.trim() === '') {
    const err = new Error(`Invalid ${fieldName}`);
    err.statusCode = 400;
    throw err;
  }
  return value.trim();
}

function requireArray(value, fieldName) {
  if (!Array.isArray(value) || value.length === 0) {
    const err = new Error(`Invalid ${fieldName}`);
    err.statusCode = 400;
    throw err;
  }
  return value;
}

function toMoney(n) {
  const num = Number(n);
  if (!Number.isFinite(num) || num < 0) {
    const err = new Error('Invalid amount');
    err.statusCode = 400;
    throw err;
  }
  return Math.round(num * 100) / 100;
}

app.post('/api/orders', async (req, res) => {
  try {
    const items = requireArray(req.body?.items, 'items');
    const customer = req.body?.customer || {};

    const customerName = requireNonEmptyString(customer.name, 'customer.name');
    const customerEmail = requireNonEmptyString(customer.email, 'customer.email');
    const customerPhone = String(customer.phone || '').trim();
    const customerAddress = String(customer.address || '').trim();
    const fulfillment = String(customer.fulfillment || 'delivery').trim();

    const normalizedItems = items.map((it, idx) => {
      const name = requireNonEmptyString(it?.name, `items[${idx}].name`);
      const grade = String(it?.grade || '').trim();
      const unitPrice = toMoney(it?.price);
      const qtyRaw = it?.qty ?? 1;
      const qty = Number(qtyRaw);
      if (!Number.isInteger(qty) || qty <= 0 || qty > 99) {
        const err = new Error(`Invalid items[${idx}].qty`);
        err.statusCode = 400;
        throw err;
      }
      return { name, grade, unitPrice, qty };
    });

    const subtotal = normalizedItems.reduce((sum, it) => sum + it.unitPrice * it.qty, 0);
    const totalAmount = toMoney(subtotal);

    const pool = getPool();
    const conn = await pool.getConnection();
    try {
      await conn.beginTransaction();

      const [orderResult] = await conn.execute(
        `INSERT INTO orders
          (customer_name, customer_email, customer_phone, customer_address, fulfillment, currency, total_amount, status)
         VALUES (?, ?, ?, ?, ?, 'HKD', ?, 'CREATED')`,
        [customerName, customerEmail, customerPhone, customerAddress, fulfillment, totalAmount]
      );

      const orderId = orderResult.insertId;

      for (const it of normalizedItems) {
        await conn.execute(
          `INSERT INTO order_items
            (order_id, product_name, product_grade, unit_price, quantity, line_total)
           VALUES (?, ?, ?, ?, ?, ?)`,
          [orderId, it.name, it.grade, it.unitPrice, it.qty, toMoney(it.unitPrice * it.qty)]
        );
      }

      await conn.commit();
      res.json({ orderId, currency: 'HKD', totalAmount });
    } catch (e) {
      await conn.rollback();
      throw e;
    } finally {
      conn.release();
    }
  } catch (e) {
    res.status(e.statusCode || 500).json({ message: e.message });
  }
});

app.post('/api/paypal/create-order', async (req, res) => {
  try {
    const orderId = Number(req.body?.orderId);
    if (!Number.isInteger(orderId) || orderId <= 0) {
      return res.status(400).json({ message: 'Invalid orderId' });
    }

    const pool = getPool();
    const [rows] = await pool.execute('SELECT id, total_amount, currency FROM orders WHERE id = ?', [orderId]);
    if (!rows || rows.length === 0) {
      return res.status(404).json({ message: 'Order not found' });
    }
    const order = rows[0];

    const paypalOrder = await paypalCreateOrder({
      amountHKD: order.total_amount,
      referenceId: order.id,
    });

    await pool.execute(
      `UPDATE orders SET paypal_order_id = ?, status = 'PAYPAL_CREATED' WHERE id = ?`,
      [paypalOrder.id, orderId]
    );

    res.json({ paypalOrderId: paypalOrder.id });
  } catch (e) {
    res.status(e.statusCode || 500).json({ message: e.message, details: e.details || undefined });
  }
});

app.post('/api/paypal/capture-order', async (req, res) => {
  try {
    const paypalOrderId = requireNonEmptyString(req.body?.paypalOrderId, 'paypalOrderId');
    const capture = await paypalCaptureOrder(paypalOrderId);

    const pool = getPool();
    await pool.execute(
      `UPDATE orders SET status = 'PAID', paypal_capture_json = ? WHERE paypal_order_id = ?`,
      [JSON.stringify(capture), paypalOrderId]
    );

    res.json({ ok: true, capture });
  } catch (e) {
    res.status(e.statusCode || 500).json({ message: e.message, details: e.details || undefined });
  }
});

app.listen(PORT, () => {
  // eslint-disable-next-line no-console
  console.log(`GreenWorld server running on http://localhost:${PORT}`);
});

