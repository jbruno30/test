import { Router } from "express";
import multer from "multer";
import { parseRfqFile } from "../parseFile.js";
import { matchLine } from "../matching.js";
import { addChatMessage, addQuoteLine, createQuote, getProduct, listProducts, listQuoteLines } from "../store.js";
import type { QuoteLine } from "../types.js";

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 10 * 1024 * 1024 } });

export const uploadRouter = Router();

uploadRouter.post("/", upload.single("file"), async (req, res) => {
  const file = req.file;
  if (!file) return res.status(400).json({ error: "No file uploaded. Attach an .xlsx or .csv file under field name 'file'." });

  let parsedLines;
  try {
    parsedLines = await parseRfqFile(file.buffer, file.originalname);
  } catch (err) {
    console.error("Failed to parse RFQ file:", err);
    return res.status(400).json({ error: "Could not parse the uploaded file. Make sure it's a valid .xlsx or .csv." });
  }

  addChatMessage({ role: "user", text: `Uploaded RFQ file: ${file.originalname}`, attachmentName: file.originalname, quoteId: null });

  if (parsedLines.length === 0) {
    const msg = addChatMessage({
      role: "assistant",
      text: "I couldn't find any usable line items in that file. Make sure it has a description/product column and (optionally) SKU and quantity columns.",
      attachmentName: null,
      quoteId: null,
    });
    return res.status(200).json({ quote: null, message: msg });
  }

  const catalog = listProducts();
  const quote = createQuote(file.originalname);

  const lines: QuoteLine[] = [];
  for (const parsed of parsedLines) {
    const match = await matchLine(parsed, catalog);
    const unitPrice = match.matchedProductId ? getProduct(match.matchedProductId)?.unitPrice ?? 0 : 0;
    const line = addQuoteLine({
      quoteId: quote.id,
      lineNumber: parsed.lineNumber,
      sourceText: parsed.text,
      sourceQuantity: parsed.quantity,
      matchedProductId: match.matchedProductId,
      matchType: match.matchType,
      confidence: match.confidence,
      explanation: match.explanation,
      unitPrice,
      quantity: parsed.quantity,
      lineTotal: Math.round(unitPrice * parsed.quantity * 100) / 100,
      notes: "",
    });
    lines.push(line);
  }

  const exactCount = lines.filter((l) => l.matchType === "exact_sku" || l.matchType === "exact_name").length;
  const aiOrHeuristicCount = lines.filter((l) => l.matchType === "ai" || l.matchType === "heuristic").length;
  const unmatchedCount = lines.filter((l) => l.matchType === "unmatched").length;

  const summary =
    `Parsed **${lines.length}** line item${lines.length === 1 ? "" : "s"} from "${file.originalname}" and built a draft quote.\n\n` +
    `- ${exactCount} exact match${exactCount === 1 ? "" : "es"}\n` +
    `- ${aiOrHeuristicCount} inferred match${aiOrHeuristicCount === 1 ? "" : "es"} (AI/heuristic — review confidence scores)\n` +
    `- ${unmatchedCount} unmatched — needs manual selection\n\n` +
    `Open the Draft Quote panel to review, adjust quantities or matches, and mark it Ready. It won't be sent to the customer until you choose to send it.`;

  const message = addChatMessage({ role: "assistant", text: summary, attachmentName: null, quoteId: quote.id });

  res.status(201).json({ quote: { ...quote, lines: listQuoteLines(quote.id) }, message });
});
