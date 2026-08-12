import { Router } from "express";
import { addChatMessage, listChatMessages } from "../store.js";

export const chatRouter = Router();

chatRouter.get("/", (_req, res) => {
  res.json({ messages: listChatMessages() });
});

chatRouter.post("/", (req, res) => {
  const { text } = req.body as { text?: string };
  if (!text || !text.trim()) return res.status(400).json({ error: "Message text is required." });

  const userMessage = addChatMessage({ role: "user", text: text.trim(), attachmentName: null, quoteId: null });

  const lower = text.trim().toLowerCase();
  let replyText =
    "I handle RFQ documents — attach an Excel or CSV file with your requested products and quantities using the paperclip button, and I'll match each line to the product catalog and draft a quote for you.";
  if (lower.includes("help")) {
    replyText =
      "Here's how this works:\n1. Attach an RFQ spreadsheet (.xlsx or .csv) with product/description, SKU (optional), and quantity columns.\n2. I'll match every line to the product catalog — exact SKU matches are automatic, and anything ambiguous gets an AI-inferred match with a confidence score.\n3. Review the draft quote, override any matches, adjust quantities, then mark it Ready.\n4. Nothing goes to the customer until you explicitly click Send.";
  } else if (lower.includes("quote")) {
    replyText = "Your most recent draft quote is shown in the panel on the right. You can edit line items, override product matches, and control when it's sent from there.";
  }

  const assistantMessage = addChatMessage({ role: "assistant", text: replyText, attachmentName: null, quoteId: null });
  res.status(201).json({ userMessage, assistantMessage });
});
