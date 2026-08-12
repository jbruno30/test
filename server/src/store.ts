import { randomUUID } from "node:crypto";
import { db } from "./db.js";
import type { ChatMessage, Product, Quote, QuoteLine, QuoteStatus } from "./types.js";

export function listProducts(): Product[] {
  return db.prepare("SELECT * FROM products ORDER BY category, name").all() as Product[];
}

export function searchProducts(query: string): Product[] {
  const like = `%${query.toLowerCase()}%`;
  return db
    .prepare(
      `SELECT * FROM products
       WHERE lower(name) LIKE ? OR lower(sku) LIKE ? OR lower(description) LIKE ? OR lower(category) LIKE ?
       ORDER BY name LIMIT 25`
    )
    .all(like, like, like, like) as Product[];
}

export function getProduct(id: string): Product | undefined {
  return db.prepare("SELECT * FROM products WHERE id = ?").get(id) as Product | undefined;
}

export function createQuote(sourceFilename: string | null): Quote {
  const now = new Date().toISOString();
  const quote: Quote = { id: randomUUID(), status: "draft", sourceFilename, customerName: null, createdAt: now, updatedAt: now };
  db.prepare(
    `INSERT INTO quotes (id, status, sourceFilename, customerName, createdAt, updatedAt) VALUES (@id, @status, @sourceFilename, @customerName, @createdAt, @updatedAt)`
  ).run(quote);
  return quote;
}

export function getQuote(id: string): Quote | undefined {
  return db.prepare("SELECT * FROM quotes WHERE id = ?").get(id) as Quote | undefined;
}

export function listQuotes(): Quote[] {
  return db.prepare("SELECT * FROM quotes ORDER BY createdAt DESC").all() as Quote[];
}

export function touchQuote(id: string) {
  db.prepare("UPDATE quotes SET updatedAt = ? WHERE id = ?").run(new Date().toISOString(), id);
}

export function setQuoteStatus(id: string, status: QuoteStatus): Quote | undefined {
  db.prepare("UPDATE quotes SET status = ?, updatedAt = ? WHERE id = ?").run(status, new Date().toISOString(), id);
  return getQuote(id);
}

export function addQuoteLine(line: Omit<QuoteLine, "id">): QuoteLine {
  const full: QuoteLine = { id: randomUUID(), ...line };
  db.prepare(
    `INSERT INTO quote_lines
      (id, quoteId, lineNumber, sourceText, sourceQuantity, matchedProductId, matchType, confidence, explanation, unitPrice, quantity, lineTotal, notes)
     VALUES (@id, @quoteId, @lineNumber, @sourceText, @sourceQuantity, @matchedProductId, @matchType, @confidence, @explanation, @unitPrice, @quantity, @lineTotal, @notes)`
  ).run(full);
  return full;
}

export function listQuoteLines(quoteId: string): QuoteLine[] {
  return db.prepare("SELECT * FROM quote_lines WHERE quoteId = ? ORDER BY lineNumber").all(quoteId) as QuoteLine[];
}

export function getQuoteLine(id: string): QuoteLine | undefined {
  return db.prepare("SELECT * FROM quote_lines WHERE id = ?").get(id) as QuoteLine | undefined;
}

export function updateQuoteLine(id: string, patch: Partial<Pick<QuoteLine, "quantity" | "matchedProductId" | "unitPrice" | "notes" | "matchType" | "confidence" | "explanation">>): QuoteLine | undefined {
  const existing = getQuoteLine(id);
  if (!existing) return undefined;
  const merged: QuoteLine = { ...existing, ...patch };
  merged.lineTotal = Math.round(merged.unitPrice * merged.quantity * 100) / 100;
  db.prepare(
    `UPDATE quote_lines SET quantity=@quantity, matchedProductId=@matchedProductId, unitPrice=@unitPrice,
     notes=@notes, matchType=@matchType, confidence=@confidence, explanation=@explanation, lineTotal=@lineTotal WHERE id=@id`
  ).run(merged);
  return merged;
}

export function deleteQuoteLine(id: string): void {
  db.prepare("DELETE FROM quote_lines WHERE id = ?").run(id);
}

export function addChatMessage(message: Omit<ChatMessage, "id" | "createdAt">): ChatMessage {
  const full: ChatMessage = { id: randomUUID(), createdAt: new Date().toISOString(), ...message };
  db.prepare(
    `INSERT INTO chat_messages (id, role, text, attachmentName, quoteId, createdAt) VALUES (@id, @role, @text, @attachmentName, @quoteId, @createdAt)`
  ).run(full);
  return full;
}

export function listChatMessages(): ChatMessage[] {
  return db.prepare("SELECT * FROM chat_messages ORDER BY createdAt ASC").all() as ChatMessage[];
}
