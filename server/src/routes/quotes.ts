import { Router } from "express";
import {
  addChatMessage,
  addQuoteLine,
  deleteQuoteLine,
  getProduct,
  getQuote,
  getQuoteLine,
  listQuoteLines,
  listQuotes,
  setQuoteStatus,
  touchQuote,
  updateQuoteLine,
} from "../store.js";

export const quotesRouter = Router();

function enrichQuote(quoteId: string) {
  const quote = getQuote(quoteId);
  if (!quote) return null;
  const lines = listQuoteLines(quoteId).map((line) => ({
    ...line,
    matchedProduct: line.matchedProductId ? getProduct(line.matchedProductId) ?? null : null,
  }));
  const subtotal = Math.round(lines.reduce((sum, l) => sum + l.lineTotal, 0) * 100) / 100;
  return { ...quote, lines, subtotal };
}

quotesRouter.get("/", (_req, res) => {
  res.json({ quotes: listQuotes() });
});

quotesRouter.get("/:id", (req, res) => {
  const quote = enrichQuote(req.params.id);
  if (!quote) return res.status(404).json({ error: "Quote not found" });
  res.json({ quote });
});

quotesRouter.post("/:id/lines", (req, res) => {
  const quote = getQuote(req.params.id);
  if (!quote) return res.status(404).json({ error: "Quote not found" });

  const { matchedProductId, quantity, sourceText, notes } = req.body as {
    matchedProductId?: string;
    quantity?: number;
    sourceText?: string;
    notes?: string;
  };
  const product = matchedProductId ? getProduct(matchedProductId) : undefined;
  const qty = quantity && quantity > 0 ? quantity : 1;
  const existingLines = listQuoteLines(quote.id);
  const line = addQuoteLine({
    quoteId: quote.id,
    lineNumber: existingLines.length + 1,
    sourceText: sourceText ?? product?.name ?? "Manual line item",
    sourceQuantity: qty,
    matchedProductId: product?.id ?? null,
    matchType: product ? "manual" : "unmatched",
    confidence: product ? 100 : 0,
    explanation: product ? "Manually added by user." : "Manually added; no product selected yet.",
    unitPrice: product?.unitPrice ?? 0,
    quantity: qty,
    lineTotal: Math.round((product?.unitPrice ?? 0) * qty * 100) / 100,
    notes: notes ?? "",
  });
  touchQuote(quote.id);
  res.status(201).json({ quote: enrichQuote(quote.id), line });
});

quotesRouter.patch("/:id/lines/:lineId", (req, res) => {
  const quote = getQuote(req.params.id);
  if (!quote) return res.status(404).json({ error: "Quote not found" });
  const existingLine = getQuoteLine(req.params.lineId);
  if (!existingLine || existingLine.quoteId !== quote.id) return res.status(404).json({ error: "Line not found" });

  const { quantity, matchedProductId, notes, unitPrice } = req.body as {
    quantity?: number;
    matchedProductId?: string | null;
    notes?: string;
    unitPrice?: number;
  };

  const patch: Parameters<typeof updateQuoteLine>[1] = {};
  if (quantity !== undefined && quantity > 0) patch.quantity = quantity;
  if (notes !== undefined) patch.notes = notes;
  if (unitPrice !== undefined && unitPrice >= 0) patch.unitPrice = unitPrice;

  if (matchedProductId !== undefined) {
    if (matchedProductId === null) {
      patch.matchedProductId = null;
      patch.matchType = "unmatched";
      patch.confidence = 0;
      patch.unitPrice = 0;
      patch.explanation = "Match removed by user; needs manual review.";
    } else {
      const product = getProduct(matchedProductId);
      if (!product) return res.status(400).json({ error: "Unknown product" });
      patch.matchedProductId = product.id;
      patch.matchType = "manual";
      patch.confidence = 100;
      patch.unitPrice = product.unitPrice;
      patch.explanation = "Manually overridden by user.";
    }
  }

  const updated = updateQuoteLine(req.params.lineId, patch);
  touchQuote(quote.id);
  res.json({ quote: enrichQuote(quote.id), line: updated });
});

quotesRouter.delete("/:id/lines/:lineId", (req, res) => {
  const quote = getQuote(req.params.id);
  if (!quote) return res.status(404).json({ error: "Quote not found" });
  const existingLine = getQuoteLine(req.params.lineId);
  if (!existingLine || existingLine.quoteId !== quote.id) return res.status(404).json({ error: "Line not found" });
  deleteQuoteLine(req.params.lineId);
  touchQuote(quote.id);
  res.json({ quote: enrichQuote(quote.id) });
});

quotesRouter.post("/:id/status", (req, res) => {
  const quote = getQuote(req.params.id);
  if (!quote) return res.status(404).json({ error: "Quote not found" });
  const { status } = req.body as { status?: string };
  if (status !== "draft" && status !== "ready" && status !== "sent") {
    return res.status(400).json({ error: "Invalid status" });
  }
  if (status === "sent" && quote.status !== "ready" && quote.status !== "sent") {
    return res.status(400).json({ error: "Quote must be marked Ready before it can be sent." });
  }
  const updated = setQuoteStatus(quote.id, status);
  if (status === "sent") {
    addChatMessage({
      role: "assistant",
      text: `Quote ${quote.id.slice(0, 8)} has been marked as sent to the customer by the salesperson. (No live email integration is configured in this environment — connect one to deliver it for real.)`,
      attachmentName: null,
      quoteId: quote.id,
    });
  }
  res.json({ quote: enrichQuote(quote.id) ?? updated });
});
