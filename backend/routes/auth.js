const express = require('express');
const { pool } = require('../db');

const router = express.Router();

// GET /api/auth/user/:email
router.get('/user/:email', async (req, res) => {
  try {
    const email = (req.params.email || '').trim().toLowerCase();
    if (!email) return res.status(400).json({ error: 'Email required' });

    const [rows] = await pool.query(
      'SELECT id, name, email, created_at FROM users WHERE email = ?',
      [email]
    );
    if (rows.length === 0) return res.status(404).json({ error: 'User not found' });
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/auth/login
router.post('/login', async (req, res) => {
  try {
    const email = (req.body.email || '').trim().toLowerCase();
    const name = (req.body.name || '').trim();
    if (!email) return res.status(400).json({ error: 'Email required' });

    const [rows] = await pool.query(
      'SELECT id, name, email, created_at FROM users WHERE email = ?',
      [email]
    );
    if (rows.length > 0) {
      return res.json(rows[0]);
    }

    if (!name) return res.status(400).json({ error: 'Name required for new users' });

    const [result] = await pool.query(
      'INSERT INTO users (name, email) VALUES (?, ?)',
      [name, email]
    );
    res.status(201).json({ id: result.insertId, name, email });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT /api/auth/profile/:userId
router.put('/profile/:userId', async (req, res) => {
  try {
    const userId = Number(req.params.userId || 0);
    const name = (req.body.name || '').trim();
    if (!userId) return res.status(400).json({ error: 'User ID required' });
    if (!name) return res.status(400).json({ error: 'Name required' });

    await pool.query('UPDATE users SET name = ? WHERE id = ?', [name, userId]);
    const [rows] = await pool.query(
      'SELECT id, name, email, created_at FROM users WHERE id = ?',
      [userId]
    );
    if (rows.length === 0) return res.status(404).json({ error: 'User not found' });
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
