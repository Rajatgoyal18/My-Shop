const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const db = require('../models/db');

// POST /api/auth/login
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ error: 'Missing credentials' });

    const row = await db.get('SELECT * FROM admins WHERE email = ?', [email]);
    if (!row) return res.status(401).json({ error: 'Invalid credentials' });

    const match = bcrypt.compareSync(password, row.password_hash);
    if (!match) return res.status(401).json({ error: 'Invalid credentials' });

    const token = jwt.sign({ id: row.id, email: row.email }, process.env.JWT_SECRET || 'devsecret', { expiresIn: '8h' });
    res.json({ token });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/auth/setup - Create default admin (dev only)
router.post('/setup', async (req, res) => {
  try {
    const email = 'admin@example.com';
    const password = 'admin123';
    
    // Check if admin already exists
    const existing = await db.get('SELECT * FROM admins WHERE email = ?', [email]);
    if (existing) {
      return res.json({ message: 'Admin already exists' });
    }

    const passwordHash = bcrypt.hashSync(password, 10);
    await db.run('INSERT INTO admins (email, password_hash) VALUES (?, ?)', [email, passwordHash]);
    
    res.json({ message: 'Admin created', email, password });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
