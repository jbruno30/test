# RFQ Copilot

A chat-based assistant for processing complex B2B request-for-quote (RFQ) documents. Upload a customer's spreadsheet of requested products and quantities, and it will:

1. Parse the file line by line.
2. Match each line to your product catalog — exact SKU/name matches are automatic; ambiguous lines get an AI-inferred (or heuristic, if no AI key is configured) match with a 1–100 confidence score and a plain-language explanation.
3. Turn the results into an editable draft quote.
4. Keep the quote private until a salesperson explicitly marks it Ready and clicks **Send to customer** — nothing goes out automatically.

## Stack

- **Server**: Node.js, TypeScript, Express, better-sqlite3, Multer (uploads), ExcelJS (spreadsheet parsing), Anthropic SDK (optional AI-assisted matching).
- **Client**: React, TypeScript, Vite.

## Getting started

```bash
npm install        # installs both server and client workspaces
npm run seed        # seed the sample product catalog (auto-runs on first server start too)
npm run dev          # runs the API server (port 4000) and the Vite dev server (port 5173) together
```

Then open http://localhost:5173.

### Enabling AI-assisted matching

By default, line items that don't have an exact SKU or name match are scored with a built-in heuristic (keyword/token overlap). To use real AI inference for ambiguous matches instead, set an API key before starting the server:

```bash
export ANTHROPIC_API_KEY=sk-ant-...
npm run dev
```

With the key set, the matcher shortlists the top heuristic candidates and asks Claude to pick the best one, returning a confidence score (1–100) and a short explanation for the salesperson to review.

## Trying it out

A sample RFQ file is included at `sample-data/sample-rfq.csv`. Attach it from the chat panel's paperclip button to see the matching pipeline end-to-end — it includes exact SKU matches, fuzzy-description lines, and one line with no catalog match at all.

## Project structure

```
/
├── server/            # Express API, SQLite storage, matching engine, file parsing
│   └── src/
│       ├── catalogSeed.ts   # seed product catalog
│       ├── matching.ts      # exact / AI / heuristic matching engine
│       ├── parseFile.ts     # .xlsx / .csv line-item parsing
│       ├── store.ts         # SQLite data access
│       └── routes/          # upload, quotes, chat, catalog endpoints
├── client/            # React + Vite chat UI and quote editor
│   └── src/
│       ├── App.tsx
│       └── components/      # ChatPanel, QuotePanel, MatchBadge, ProductPicker
└── sample-data/
    └── sample-rfq.csv
```

## Notes / known limitations

- The product catalog is a small seeded sample (`server/src/catalogSeed.ts`) — replace it with your real catalog data as needed.
- "Send to customer" flips the quote's status and records the action in the chat log; no email/delivery integration is wired up, so nothing actually leaves the system yet.
- Data is stored locally in `server/data/rfq.sqlite` (gitignored).
