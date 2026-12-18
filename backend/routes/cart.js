const express = require('express');
const { pool, normalizeImagePath } = require('../db');

const router = express.Router();

async function ensureCart(email) {
  const [rows] = await pool.query('SELECT id FROM carts WHERE user_email = ?', [email]);
  if (rows.length > 0) return rows[0].id;
  const [result] = await pool.query('INSERT INTO carts (user_email) VALUES (?)', [email]);
  return result.insertId;
}

function formatCartItem(row) {
  return {
    productId: String(row.product_id),
    qty: Number(row.qty),
    name: row.name,
    price: Number(row.price),
    image: normalizeImagePath(row.image),
    category: row.category,
    desc: row.desc,
    inStock: Boolean(row.in_stock),
    customColor: row.custom_color || null,
    customNotes: row.custom_notes || null,
  };
}

// GET /api/cart/custom-orders
router.get('/custom-orders', async (_req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT ci.product_id, ci.qty, ci.custom_color, ci.custom_notes,
              c.user_email, p.name, p.price, p.image, p.category
       FROM cart_items ci
       JOIN carts c ON c.id = ci.cart_id
       JOIN products p ON p.id = ci.product_id
       WHERE ci.custom_color IS NOT NULL
          OR (ci.custom_notes IS NOT NULL AND ci.custom_notes != '')
       ORDER BY ci.cart_id DESC`
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/cart/:email
router.get('/:email', async (req, res) => {
  try {
    const email = (req.params.email || '').trim().toLowerCase();
    if (!email) return res.status(400).json({ error: 'Email required' });

    const [rows] = await pool.query(
      `SELECT ci.product_id, ci.qty, ci.custom_color, ci.custom_notes,
              p.name, p.price, p.image, p.category, p.\`desc\`, p.in_stock
       FROM carts c
       JOIN cart_items ci ON ci.cart_id = c.id
       JOIN products p ON p.id = ci.product_id
       WHERE c.user_email = ?`,
      [email]
    );
    res.json(rows.map(formatCartItem));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/cart/:email/add
router.post('/:email/add', async (req, res) => {
  try {
    const email = (req.params.email || '').trim().toLowerCase();
    const productId = Number(req.body.productId || 0);
    const qty = Math.max(1, Number(req.body.qty || 1));
    const customColor = req.body.customColor ? String(req.body.customColor).trim() : null;
    const customNotes = req.body.customNotes ? String(req.body.customNotes).trim() : null;

    if (!email) return res.status(400).json({ error: 'Email required' });
    if (!productId) return res.status(400).json({ error: 'productId required' });

    const [products] = await pool.query('SELECT id, in_stock FROM products WHERE id = ?', [productId]);
    if (products.length === 0) return res.status(404).json({ error: 'Product not found' });
    if (!products[0].in_stock) return res.status(400).json({ error: 'Product out of stock' });

    const cartId = await ensureCart(email);
    await pool.query(
      `INSERT INTO cart_items (cart_id, product_id, qty, custom_color, custom_notes)
       VALUES (?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE qty = qty + VALUES(qty),
         custom_color = COALESCE(VALUES(custom_color), custom_color),
         custom_notes = COALESCE(VALUES(custom_notes), custom_notes)`,
      [cartId, productId, qty, customColor, customNotes]
    );

    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT /api/cart/:email/item/:productId
router.put('/:email/item/:productId', async (req, res) => {
  try {
    const email = (req.params.email || '').trim().toLowerCase();
    const productId = Number(req.params.productId);
    const qty = Number(req.body.qty || 0);

    const [carts] = await pool.query('SELECT id FROM carts WHERE user_email = ?', [email]);
    if (carts.length === 0) return res.status(404).json({ error: 'Cart not found' });

    if (qty <= 0) {
      await pool.query('DELETE FROM cart_items WHERE cart_id = ? AND product_id = ?', [carts[0].id, productId]);
    } else {
      await pool.query('UPDATE cart_items SET qty = ? WHERE cart_id = ? AND product_id = ?', [qty, carts[0].id, productId]);
    }
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE /api/cart/:email/item/:productId
router.delete('/:email/item/:productId', async (req, res) => {
  try {
    const email = (req.params.email || '').trim().toLowerCase();
    const productId = Number(req.params.productId);

    const [carts] = await pool.query('SELECT id FROM carts WHERE user_email = ?', [email]);
    if (carts.length === 0) return res.status(404).json({ error: 'Cart not found' });

    await pool.query('DELETE FROM cart_items WHERE cart_id = ? AND product_id = ?', [carts[0].id, productId]);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE /api/cart/:email
router.delete('/:email', async (req, res) => {
  try {
    const email = (req.params.email || '').trim().toLowerCase();
    const [carts] = await pool.query('SELECT id FROM carts WHERE user_email = ?', [email]);
    if (carts.length > 0) {
      await pool.query('DELETE FROM cart_items WHERE cart_id = ?', [carts[0].id]);
    }
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
