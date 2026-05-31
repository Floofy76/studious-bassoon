# GardenPro

A business management app for gardening businesses. Capture receipts, photos, and voice recordings per project. Build quotes from a master price list and export professional PDFs.

## Features

- **Projects** – create project folders per client job; track status (active / quoted / completed)
- **Clients** – manage client contact details linked to projects
- **Receipts** – upload and annotate receipts (JPG, PNG, PDF) with amounts; see totals per project
- **Photos** – attach before/after site photos to any project
- **Voice Notes** – record voice memos in-browser and save them to a project
- **Price List** – maintain a master list of labour, materials and equipment rates by category
- **Quote Builder** – pull items from the price list, adjust quantities, add custom lines, calculate GST, export a professional PDF quote
- **Settings** – configure your business name, ABN, contact details and quote terms (printed on PDFs)

## Tech Stack

- **Backend**: Node.js + Express + SQLite (better-sqlite3)
- **Frontend**: React 18 + Vite + Tailwind CSS
- **PDF generation**: jsPDF + jspdf-autotable

## Setup

```bash
# Install all dependencies
npm run install:all

# Run in development (starts both server on :3001 and client on :5173)
npm run dev
```

Open [http://localhost:5173](http://localhost:5173) in your browser.

## Production

```bash
npm run build          # builds client to client/dist/
NODE_ENV=production npm start   # serves everything from port 3001
```

## Data storage

- Database: `data/gardenpro.db` (SQLite, auto-created on first run)
- Uploaded files: `uploads/` directory
- Both are excluded from git — back them up separately.

## Quote PDF

Quotes export as A4 PDFs with your business header, client details, itemised table, GST breakdown, and your custom terms & conditions. Quote numbers are auto-generated in the format `Q-YYYY-NNNN`.
