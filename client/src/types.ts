export interface Product {
  id: string;
  sku: string;
  name: string;
  description: string;
  category: string;
  unitPrice: number;
  uom: string;
  keywords: string;
}

export type MatchType = "exact_sku" | "exact_name" | "ai" | "heuristic" | "manual" | "unmatched";

export interface QuoteLine {
  id: string;
  quoteId: string;
  lineNumber: number;
  sourceText: string;
  sourceQuantity: number;
  matchedProductId: string | null;
  matchedProduct: Product | null;
  matchType: MatchType;
  confidence: number;
  explanation: string;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
  notes: string;
}

export type QuoteStatus = "draft" | "ready" | "sent";

export interface Quote {
  id: string;
  status: QuoteStatus;
  sourceFilename: string | null;
  customerName: string | null;
  createdAt: string;
  updatedAt: string;
  lines: QuoteLine[];
  subtotal: number;
}

export type ChatRole = "user" | "assistant" | "system";

export interface ChatMessage {
  id: string;
  role: ChatRole;
  text: string;
  attachmentName: string | null;
  quoteId: string | null;
  createdAt: string;
}
