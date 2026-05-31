const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { v4: uuidv4 } = require('uuid');
const { db } = require('../db');

const uploadsDir = path.join(__dirname, '../../uploads');
fs.mkdirSync(uploadsDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadsDir),
  filename: (req, file, cb) => cb(null, `${uuidv4()}${path.extname(file.originalname)}`)
});

const upload = multer({
  storage,
  limits: { fileSize: 100 * 1024 * 1024 }
});

router.get('/', (req, res) => {
  const { project_id, type } = req.query;
  const conditions = [];
  const params = [];
  if (project_id) { conditions.push('project_id = ?'); params.push(project_id); }
  if (type) { conditions.push('type = ?'); params.push(type); }
  let query = 'SELECT * FROM files';
  if (conditions.length) query += ' WHERE ' + conditions.join(' AND ');
  query += ' ORDER BY created_at DESC';
  res.json(db.prepare(query).all(...params));
});

router.post('/upload', upload.single('file'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No file uploaded' });
  const { project_id, type, description, amount } = req.body;
  const result = db.prepare(`
    INSERT INTO files (project_id, type, filename, original_name, description, amount)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(
    project_id || null,
    type || 'image',
    req.file.filename,
    req.file.originalname,
    description || null,
    amount ? parseFloat(amount) : null
  );
  res.json(db.prepare('SELECT * FROM files WHERE id = ?').get(result.lastInsertRowid));
});

router.put('/:id', (req, res) => {
  const { description, amount, project_id } = req.body;
  db.prepare(
    'UPDATE files SET description=?, amount=?, project_id=? WHERE id=?'
  ).run(
    description || null,
    amount != null ? parseFloat(amount) : null,
    project_id || null,
    req.params.id
  );
  res.json(db.prepare('SELECT * FROM files WHERE id = ?').get(req.params.id));
});

router.delete('/:id', (req, res) => {
  const file = db.prepare('SELECT * FROM files WHERE id = ?').get(req.params.id);
  if (!file) return res.status(404).json({ error: 'File not found' });
  const filePath = path.join(uploadsDir, file.filename);
  if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
  db.prepare('DELETE FROM files WHERE id = ?').run(req.params.id);
  res.json({ success: true });
});

module.exports = router;
