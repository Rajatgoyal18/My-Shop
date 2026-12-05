const express = require('express');
const router = express.Router();
const db = require('../models/db');
const auth = require('../middleware/auth');
const multer = require('multer');
const fs = require('fs');
const path = require('path');

const uploadDir = path.join(__dirname, '..', 'uploads');
fs.mkdirSync(uploadDir, { recursive: true });
const upload = multer({ dest: uploadDir });

function fileUrl(filename) {
  const baseUrl = process.env.BACKEND_URL || `http://localhost:${process.env.PORT || 4000}`;
  return `${baseUrl}/uploads/${filename}`;
}

router.get('/', async (req, res) => {
  try {
    const category = req.query.category;
    const search = req.query.search;
    const params = [];
    let sql = 'SELECT * FROM products';
    const clauses = [];

    if (category) {
      clauses.push('category = ?');
      params.push(category);
    }
    if (search) {
      clauses.push('(title LIKE ? OR description LIKE ? OR company LIKE ?)');
      const term = `%${search.trim()}%`;
      params.push(term, term, term);
    }
    if (clauses.length) {
      sql += ' WHERE ' + clauses.join(' AND ');
    }
    sql += ' ORDER BY created_at DESC';
    const rows = await db.all(sql, params);
    res.json(rows.map(r => ({ ...r, images: r.images ? JSON.parse(r.images) : [] })));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/:id', async (req, res) => {
  try {
    const row = await db.get('SELECT * FROM products WHERE id = ?', [req.params.id]);
    if (!row) return res.status(404).json({ error: 'Not found' });
    row.images = row.images ? JSON.parse(row.images) : [];
    res.json(row);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/', auth, upload.array('images', 5), async (req, res) => {
  try {
    const { title, description, price, category, company } = req.body;
    if (!title || !price || !category || !company) {
      return res.status(400).json({ error: 'Title, price, category, and company are required.' });
    }
    const files = req.files || [];
    const uploadResults = files.map(f => fileUrl(f.filename));
    const imagesJson = JSON.stringify(uploadResults);
    const result = await db.run(
      'INSERT INTO products (title, description, price, category, company, images) VALUES (?, ?, ?, ?, ?, ?)',
      [title, description, price, category, company, imagesJson]
    );
    const row = await db.get('SELECT * FROM products WHERE id = ?', [result.lastID]);
    row.images = row.images ? JSON.parse(row.images) : [];
    res.json(row);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.put('/:id', auth, upload.array('images', 5), async (req, res) => {
  try {
    const { title, description, price, category, company } = req.body;
    if (!title || !price || !category || !company) {
      return res.status(400).json({ error: 'Title, price, category, and company are required.' });
    }
    const files = req.files || [];
    const uploadResults = files.map(f => fileUrl(f.filename));
    const existingRow = await db.get('SELECT images FROM products WHERE id = ?', [req.params.id]);
    const existing = existingRow && existingRow.images ? JSON.parse(existingRow.images) : [];
    const images = JSON.stringify(existing.concat(uploadResults));
    await db.run(
      'UPDATE products SET title = ?, description = ?, price = ?, category = ?, company = ?, images = ? WHERE id = ?',
      [title, description, price, category, company, images, req.params.id]
    );
    const updated = await db.get('SELECT * FROM products WHERE id = ?', [req.params.id]);
    updated.images = updated.images ? JSON.parse(updated.images) : [];
    res.json(updated);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.delete('/:id', auth, async (req, res) => {
  try {
    await db.run('DELETE FROM products WHERE id = ?', [req.params.id]);
    res.json({ deletedId: req.params.id });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
