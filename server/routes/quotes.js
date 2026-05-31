const express = require('express');
const router = express.Router();
const { db } = require('../db');

function nextQuoteNumber() {
  const year = new Date().getFullYear();
  const last = db.prepare(
    "SELECT quote_number FROM quotes WHERE quote_number LIKE ? ORDER BY id DESC LIMIT 1"
  ).get(`Q-${year}-%`);
  if (!last) return `Q-${year}-0001`;
  const n = parseInt(last.quote_number.split('-')[2], 10) + 1;
  return `Q-${year}-${String(n).padStart(4, '0')}`;
}

function getQuoteWithItems(id) {
  const quote = db.prepare(`
    SELECT q.*, c.name as client_name, c.email as client_email,
           c.phone as client_phone, c.address as client_address,
           p.name as project_name
    FROM quotes q
    LEFT JOIN clients c ON c.id = q.client_id
    LEFT JOIN projects p ON p.id = q.project_id
    WHERE q.id = ?
  `).get(id);
  if (!quote) return null;
  quote.items = db.prepare(
    'SELECT * FROM quote_items WHERE quote_id = ? ORDER BY id'
  ).all(id);
  const subtotal = quote.items.reduce((s, i) => s + i.quantity * i.unit_price, 0);
  quote.subtotal = subtotal;
  quote.gst_amount = subtotal * quote.gst_rate;
  quote.total = subtotal + quote.gst_amount;
  return quote;
}

router.get('/', (req, res) => {
  const quotes = db.prepare(`
    SELECT q.*, c.name as client_name, p.name as project_name,
      (SELECT COALESCE(SUM(qi.quantity * qi.unit_price), 0)
       FROM quote_items qi WHERE qi.quote_id = q.id) as subtotal
    FROM quotes q
    LEFT JOIN clients c ON c.id = q.client_id
    LEFT JOIN projects p ON p.id = q.project_id
    ORDER BY q.created_at DESC
  `).all();
  res.json(quotes.map(q => ({
    ...q,
    total: q.subtotal * (1 + q.gst_rate)
  })));
});

router.get('/:id', (req, res) => {
  const quote = getQuoteWithItems(req.params.id);
  if (!quote) return res.status(404).json({ error: 'Quote not found' });
  res.json(quote);
});

router.post('/', (req, res) => {
  const { client_id, project_id, notes, gst_rate, valid_days, items } = req.body;
  const quote_number = nextQuoteNumber();
  const result = db.prepare(`
    INSERT INTO quotes (client_id, project_id, quote_number, notes, gst_rate, valid_days)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(
    client_id || null, project_id || null, quote_number,
    notes || null, gst_rate != null ? gst_rate : 0.10,
    valid_days || 30
  );
  const quoteId = result.lastInsertRowid;
  if (items && items.length) {
    const insertItem = db.prepare(
      'INSERT INTO quote_items (quote_id, price_item_id, description, quantity, unit, unit_price) VALUES (?, ?, ?, ?, ?, ?)'
    );
    const insertAll = db.transaction(() => {
      for (const item of items) {
        insertItem.run(quoteId, item.price_item_id || null, item.description, item.quantity, item.unit || null, item.unit_price);
      }
    });
    insertAll();
  }
  res.json(getQuoteWithItems(quoteId));
});

router.put('/:id', (req, res) => {
  const { client_id, project_id, status, notes, gst_rate, valid_days, items } = req.body;
  db.prepare(`
    UPDATE quotes SET client_id=?, project_id=?, status=?, notes=?, gst_rate=?, valid_days=? WHERE id=?
  `).run(
    client_id || null, project_id || null, status || 'draft',
    notes || null, gst_rate != null ? gst_rate : 0.10,
    valid_days || 30, req.params.id
  );
  if (items !== undefined) {
    db.prepare('DELETE FROM quote_items WHERE quote_id = ?').run(req.params.id);
    if (items.length) {
      const insertItem = db.prepare(
        'INSERT INTO quote_items (quote_id, price_item_id, description, quantity, unit, unit_price) VALUES (?, ?, ?, ?, ?, ?)'
      );
      const insertAll = db.transaction(() => {
        for (const item of items) {
          insertItem.run(req.params.id, item.price_item_id || null, item.description, item.quantity, item.unit || null, item.unit_price);
        }
      });
      insertAll();
    }
  }
  res.json(getQuoteWithItems(req.params.id));
});

router.delete('/:id', (req, res) => {
  db.prepare('DELETE FROM quotes WHERE id = ?').run(req.params.id);
  res.json({ success: true });
});

module.exports = router;
