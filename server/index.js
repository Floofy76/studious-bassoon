const express = require('express');
const cors = require('cors');
const path = require('path');
const { initDb } = require('./db');

const clientsRouter = require('./routes/clients');
const projectsRouter = require('./routes/projects');
const filesRouter = require('./routes/files');
const pricesRouter = require('./routes/prices');
const quotesRouter = require('./routes/quotes');
const settingsRouter = require('./routes/settings');

const app = express();
const PORT = process.env.PORT || 3001;

initDb();

app.use(cors());
app.use(express.json());
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

app.use('/api/clients', clientsRouter);
app.use('/api/projects', projectsRouter);
app.use('/api/files', filesRouter);
app.use('/api/prices', pricesRouter);
app.use('/api/quotes', quotesRouter);
app.use('/api/settings', settingsRouter);

if (process.env.NODE_ENV === 'production') {
  const distPath = path.join(__dirname, '../client/dist');
  app.use(express.static(distPath));
  app.get('*', (req, res) => res.sendFile(path.join(distPath, 'index.html')));
}

app.listen(PORT, () => console.log(`GardenPro server running on http://localhost:${PORT}`));
