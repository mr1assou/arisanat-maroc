# file_ai

Next.js app that extracts Moroccan artisanat data from PDF files using ChatGPT and displays it in tables.

## Run

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000), upload a PDF, then click **Extraire les données**.

## API

`POST /api/extract` — multipart form field `file` (PDF). Returns JSON with `summary` and `tables`.
