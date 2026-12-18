const express = require('express');
const { pool, normalizeImagePath } = require('../db');

const router = express.Router();

function formatProduct(row) {
  let tags = [];
  if (Array.isArray(row.tags)) {
    tags = row.tags;
  } else if (typeof row.tags === 'string') {
    try {
      tags = JSON.parse(row.tags || '[]');
    } catch {
      tags = [];
    }
  }
  return {
    id: String(row.id),
    name: row.name,
    desc: row.desc,
    price: Number(row.price),
    category: row.category,
    image: normalizeImagePath(row.image),
    inStock: Boolean(row.in_stock),
    customizable: Boolean(row.customizable),
    tags,
    createdAt: row.created_at,
  };
}

// GET /api/products
router.get('/', async (_req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM products ORDER BY created_at DESC');
    res.json(rows.map(formatProduct));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/products/:id
router.get('/:id', async (req, res) => {
  try {
    const id = Number(req.params.id);
    const [rows] = await pool.query('SELECT * FROM products WHERE id = ?', [id]);
    if (rows.length === 0) return res.status(404).json({ error: 'Product not found' });
    res.json(formatProduct(rows[0]));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/products
router.post('/', async (req, res) => {
  try {
    const d = req.body;
    if (!d.name || !d.desc || d.price === undefined || !d.image) {
      return res.status(400).json({ error: 'name, desc, price, and image are required' });
    }
    const category = ['clay', 'crochet'].includes(d.category) ? d.category : 'clay';
    const inStock = d.inStock !== undefined ? (d.inStock ? 1 : 0) : 1;
    const customizable = d.customizable !== undefined ? (d.customizable ? 1 : 0) : 0;
    const tags = JSON.stringify(Array.isArray(d.tags) ? d.tags.filter(Boolean) : []);

    const [result] = await pool.query(
      'INSERT INTO products (name, `desc`, price, category, image, in_stock, customizable, tags) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      [d.name, d.desc, Number(d.price), category, d.image, inStock, customizable, tags]
    );
    const [rows] = await pool.query('SELECT * FROM products WHERE id = ?', [result.insertId]);
    res.status(201).json(formatProduct(rows[0]));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT /api/products/:id
router.put('/:id', async (req, res) => {
  try {
    const id = Number(req.params.id);
    const [existing] = await pool.query('SELECT id FROM products WHERE id = ?', [id]);
    if (existing.length === 0) return res.status(404).json({ error: 'Product not found' });

    const d = req.body;
    const map = {
      name: 'name',
      desc: '`desc`',
      price: 'price',
      category: 'category',
      image: 'image',
      inStock: 'in_stock',
      customizable: 'customizable',
      tags: 'tags',
    };

    const fields = [];
    const params = [];
    for (const [jsKey, col] of Object.entries(map)) {
      if (!(jsKey in d)) continue;
      fields.push(`${col} = ?`);
      let val = d[jsKey];
      if (jsKey === 'tags') val = JSON.stringify(Array.isArray(val) ? val.filter(Boolean) : []);
      if (jsKey === 'inStock' || jsKey === 'customizable') val = val ? 1 : 0;
      params.push(val);
    }

    if (fields.length === 0) return res.status(400).json({ error: 'Nothing to update' });
    params.push(id);
    await pool.query(`UPDATE products SET ${fields.join(', ')} WHERE id = ?`, params);

    const [rows] = await pool.query('SELECT * FROM products WHERE id = ?', [id]);
    res.json(formatProduct(rows[0]));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE /api/products/:id
router.delete('/:id', async (req, res) => {
  try {
    const id = Number(req.params.id);
    const [existing] = await pool.query('SELECT id FROM products WHERE id = ?', [id]);
    if (existing.length === 0) return res.status(404).json({ error: 'Product not found' });

    await pool.query('DELETE FROM products WHERE id = ?', [id]);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
