const express = require('express');
const fs = require('fs');
const path = require('path');
const { pool } = require('../db');

const router = express.Router();

function formatOrder(order, itemsData) {
  const items = itemsData.map((item) => ({
    id: Number(item.id),
    orderId: Number(item.order_id),
    productId: Number(item.product_id),
    productName: item.product_name,
    productPrice: Number(item.product_price),
    quantity: Number(item.quantity),
    totalPrice: Number(item.total_price),
    category: item.category,
    customColor: item.custom_color,
    customNotes: item.custom_notes,
  }));

  return {
    id: Number(order.id),
    userId: order.user_id ? Number(order.user_id) : null,
    orderRef: order.order_ref,
    firstName: order.first_name,
    lastName: order.last_name,
    email: order.email,
    phone: order.phone,
    address: order.address,
    city: order.city,
    baranggay: order.baranggay,
    zipCode: order.zip_code,
    notes: order.notes,
    customizationNotes: order.notes,
    shippingMethod: order.shipping_method,
    paymentMethod: order.payment_method,
    proofOfPayment: order.proof_of_payment,
    orderStatus: order.order_status,
    subtotal: Number(order.subtotal),
    shippingCost: Number(order.shipping_cost),
    tax: Number(order.tax),
    totalAmount: Number(order.total_amount),
    items,
    createdAt: order.created_at,
    updatedAt: order.updated_at,
  };
}

// POST /api/orders
router.post('/', async (req, res) => {
  const data = req.body;
  if (!data?.contact?.email || !data?.contact?.firstName) {
    return res.status(400).json({ error: 'Missing required contact information' });
  }

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const now = new Date();
    const pad = (n) => String(n).padStart(2, '0');
    const stamp = `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}`;
    const rand = Math.floor(1000 + Math.random() * 9000);
    const orderRef = `AKJ-${stamp}${rand}`;

    let proofOfPayment = null;
    if (data.payment?.proofFile) {
      let base64Data = String(data.payment.proofFile);
      base64Data = base64Data.replace(/^data:image\/\w+;base64,/i, '');
      const uploadsDir = path.join(__dirname, '..', '..', 'uploads', 'proofs');
      fs.mkdirSync(uploadsDir, { recursive: true });
      const rawName = data.payment.proofFileName || `proof_${Date.now()}.jpg`;
      const fileName = rawName.replace(/[^a-zA-Z0-9._-]/g, '_');
      fs.writeFileSync(path.join(uploadsDir, fileName), Buffer.from(base64Data, 'base64'));
      proofOfPayment = `uploads/proofs/${fileName}`;
    }

    const notesArray = [];
    if (data.shipping?.notes) notesArray.push(data.shipping.notes);
    if (data.customizationNotes) notesArray.push(data.customizationNotes);
    const combinedNotes = notesArray.join('\n---\n');

    const num = (v) => Number(String(v ?? 0).replace(/,/g, '')) || 0;

    const [result] = await conn.query(
      `INSERT INTO orders (
        order_ref, user_id, first_name, last_name, email, phone,
        address, city, baranggay, zip_code, notes,
        shipping_method, payment_method, proof_of_payment,
        subtotal, shipping_cost, tax, total_amount, order_status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        orderRef,
        data.userId ? Number(data.userId) : null,
        data.contact.firstName || '',
        data.contact.lastName || '',
        data.contact.email,
        data.contact.phone || '',
        data.shipping?.address || '',
        data.shipping?.city || '',
        data.shipping?.baranggay || '',
        data.shipping?.zip || '',
        combinedNotes,
        data.shipping?.method || 'standard',
        data.payment?.method || 'gcash',
        proofOfPayment,
        num(data.totals?.subtotal),
        num(data.totals?.shipping),
        num(data.totals?.tax),
        num(data.totals?.total),
        'pending',
      ]
    );

    const orderId = result.insertId;

    if (Array.isArray(data.items)) {
      for (const item of data.items) {
        const price = Number(item.price || 0);
        const qty = Number(item.qty || 1);
        await conn.query(
          `INSERT INTO order_items (
            order_id, product_id, product_name, product_price,
            quantity, total_price, category, custom_color, custom_notes
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            orderId,
            Number(item.id || item.productId || 0),
            item.name || 'Unknown Product',
            price,
            qty,
            price * qty,
            item.category || 'clay',
            item.customColor || null,
            item.customNotes || null,
          ]
        );
      }
    }

    await conn.commit();
    res.status(201).json({
      success: true,
      orderId,
      orderRef,
      message: 'Order created successfully',
    });
  } catch (err) {
    await conn.rollback();
    res.status(500).json({ error: `Failed to create order: ${err.message}` });
  } finally {
    conn.release();
  }
});

// GET /api/orders
router.get('/', async (req, res) => {
  try {
    const userId = req.query.userId ? Number(req.query.userId) : null;
    const email = req.query.email ? String(req.query.email).trim() : null;
    const orderRef = req.query.orderRef ? String(req.query.orderRef).trim() : null;

    let rows;
    if (userId) {
      [rows] = await pool.query('SELECT * FROM orders WHERE user_id = ? ORDER BY created_at DESC', [userId]);
    } else if (email && orderRef) {
      [rows] = await pool.query('SELECT * FROM orders WHERE email = ? AND order_ref = ?', [email, orderRef]);
    } else if (email) {
      [rows] = await pool.query('SELECT * FROM orders WHERE email = ? ORDER BY created_at DESC', [email]);
    } else {
      [rows] = await pool.query('SELECT * FROM orders ORDER BY created_at DESC');
    }

    const orders = await Promise.all(
      rows.map(async (order) => {
        const [items] = await pool.query('SELECT * FROM order_items WHERE order_id = ?', [order.id]);
        return formatOrder(order, items);
      })
    );
    res.json(orders);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/orders/:id
router.get('/:id', async (req, res) => {
  try {
    const id = Number(req.params.id);
    const [rows] = await pool.query('SELECT * FROM orders WHERE id = ?', [id]);
    if (rows.length === 0) return res.status(404).json({ error: 'Order not found' });
    const [items] = await pool.query('SELECT * FROM order_items WHERE order_id = ?', [id]);
    res.json(formatOrder(rows[0], items));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT /api/orders/:id
router.put('/:id', async (req, res) => {
  try {
    const id = Number(req.params.id);
    const status = req.body.orderStatus || req.body.status;
    const allowed = ['pending', 'confirmed', 'shipped', 'delivered', 'cancelled'];
    if (!allowed.includes(status)) {
      return res.status(400).json({ error: 'Invalid order status' });
    }
    await pool.query('UPDATE orders SET order_status = ? WHERE id = ?', [status, id]);
    const [rows] = await pool.query('SELECT * FROM orders WHERE id = ?', [id]);
    if (rows.length === 0) return res.status(404).json({ error: 'Order not found' });
    const [items] = await pool.query('SELECT * FROM order_items WHERE order_id = ?', [id]);
    res.json(formatOrder(rows[0], items));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
