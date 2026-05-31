const express = require('express');
const router = express.Router();
const { db } = require('../db');

router.get('/', (req, res) => {
  const { client_id, status } = req.query;
  let query = `
    SELECT p.*, c.name as client_name,
      (SELECT COUNT(*) FROM files f WHERE f.project_id = p.id) as file_count,
      (SELECT COUNT(*) FROM files f WHERE f.project_id = p.id AND f.type = 'receipt') as receipt_count,
      (SELECT COUNT(*) FROM files f WHERE f.project_id = p.id AND f.type = 'image') as image_count,
      (SELECT COUNT(*) FROM files f WHERE f.project_id = p.id AND f.type = 'voice') as voice_count,
      (SELECT COALESCE(SUM(f.amount), 0) FROM files f WHERE f.project_id = p.id AND f.type = 'receipt') as total_receipts
    FROM projects p
    LEFT JOIN clients c ON c.id = p.client_id
  `;
  const params = [];
  const conditions = [];
  if (client_id) { conditions.push('p.client_id = ?'); params.push(client_id); }
  if (status) { conditions.push('p.status = ?'); params.push(status); }
  if (conditions.length) query += ' WHERE ' + conditions.join(' AND ');
  query += ' ORDER BY p.created_at DESC';
  res.json(db.prepare(query).all(...params));
});

router.get('/:id', (req, res) => {
  const project = db.prepare(`
    SELECT p.*, c.name as client_name, c.email as client_email, c.phone as client_phone
    FROM projects p LEFT JOIN clients c ON c.id = p.client_id
    WHERE p.id = ?
  `).get(req.params.id);
  if (!project) return res.status(404).json({ error: 'Project not found' });
  res.json(project);
});

router.post('/', (req, res) => {
  const { client_id, name, description, status } = req.body;
  if (!name) return res.status(400).json({ error: 'Name is required' });
  const result = db.prepare(
    'INSERT INTO projects (client_id, name, description, status) VALUES (?, ?, ?, ?)'
  ).run(client_id || null, name, description || null, status || 'active');
  res.json(db.prepare('SELECT * FROM projects WHERE id = ?').get(result.lastInsertRowid));
});

router.put('/:id', (req, res) => {
  const { client_id, name, description, status } = req.body;
  db.prepare(
    'UPDATE projects SET client_id=?, name=?, description=?, status=? WHERE id=?'
  ).run(client_id || null, name, description || null, status || 'active', req.params.id);
  res.json(db.prepare('SELECT * FROM projects WHERE id = ?').get(req.params.id));
});

router.delete('/:id', (req, res) => {
  db.prepare('DELETE FROM projects WHERE id = ?').run(req.params.id);
  res.json({ success: true });
});

module.exports = router;
