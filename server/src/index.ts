import "./db.js";
import cors from "cors";
import express from "express";
import { seedCatalogIfEmpty } from "./catalogSeed.js";
import { catalogRouter } from "./routes/catalog.js";
import { chatRouter } from "./routes/chat.js";
import { quotesRouter } from "./routes/quotes.js";
import { uploadRouter } from "./routes/upload.js";
import { listProducts } from "./store.js";

seedCatalogIfEmpty();

const app = express();
const PORT = process.env.PORT ? Number(process.env.PORT) : 4000;

app.use(cors());
app.use(express.json());

app.get("/api/health", (_req, res) => {
  res.json({ ok: true, aiMatchingEnabled: Boolean(process.env.ANTHROPIC_API_KEY) });
});

app.use("/api/catalog", catalogRouter);
app.use("/api/chat", chatRouter);
app.use("/api/quotes", quotesRouter);
app.use("/api/upload", uploadRouter);

app.listen(PORT, () => {
  const productCount = listProducts().length;
  console.log(`RFQ Copilot server listening on http://localhost:${PORT}`);
  console.log(`Product catalog loaded: ${productCount} products.`);
  if (!process.env.ANTHROPIC_API_KEY) {
    console.log("ANTHROPIC_API_KEY not set — ambiguous line items will use heuristic matching instead of AI inference.");
  }
});
