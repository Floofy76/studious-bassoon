const express = require('express');
const router = express.Router();
const { db } = require('../db');

router.get('/', (req, res) => {
  const items = db.prepare(
    'SELECT * FROM price_items WHERE active = 1 ORDER BY category, name'
  ).all();
  res.json(items);
});

router.get('/all', (req, res) => {
  const items = db.prepare('SELECT * FROM price_items ORDER BY category, name').all();
  res.json(items);
});

router.post('/', (req, res) => {
  const { category, name, unit, price, description } = req.body;
  if (!category || !name || price == null) {
    return res.status(400).json({ error: 'category, name and price are required' });
  }
  const result = db.prepare(
    'INSERT INTO price_items (category, name, unit, price, description) VALUES (?, ?, ?, ?, ?)'
  ).run(category, name, unit || null, parseFloat(price), description || null);
  res.json(db.prepare('SELECT * FROM price_items WHERE id = ?').get(result.lastInsertRowid));
});

router.put('/:id', (req, res) => {
  const { category, name, unit, price, description, active } = req.body;
  db.prepare(
    'UPDATE price_items SET category=?, name=?, unit=?, price=?, description=?, active=? WHERE id=?'
  ).run(
    category, name, unit || null, parseFloat(price),
    description || null, active != null ? active : 1, req.params.id
  );
  res.json(db.prepare('SELECT * FROM price_items WHERE id = ?').get(req.params.id));
});

router.delete('/:id', (req, res) => {
  db.prepare('UPDATE price_items SET active = 0 WHERE id = ?').run(req.params.id);
  res.json({ success: true });
});

module.exports = router;
