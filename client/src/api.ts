import type { ChatMessage, Product, Quote } from "./types";

async function handle<T>(res: Response): Promise<T> {
  if (!res.ok) {
    const body = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error(body.error || `Request failed with ${res.status}`);
  }
  return res.json() as Promise<T>;
}

export const api = {
  getChatMessages: () => fetch("/api/chat").then((r) => handle<{ messages: ChatMessage[] }>(r)),

  sendChatMessage: (text: string) =>
    fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text }),
    }).then((r) => handle<{ userMessage: ChatMessage; assistantMessage: ChatMessage }>(r)),

  uploadRfq: (file: File) => {
    const formData = new FormData();
    formData.append("file", file);
    return fetch("/api/upload", { method: "POST", body: formData }).then((r) =>
      handle<{ quote: Quote | null; message: ChatMessage }>(r)
    );
  },

  getQuote: (id: string) => fetch(`/api/quotes/${id}`).then((r) => handle<{ quote: Quote }>(r)),

  updateQuoteLine: (
    quoteId: string,
    lineId: string,
    patch: { quantity?: number; matchedProductId?: string | null; notes?: string; unitPrice?: number }
  ) =>
    fetch(`/api/quotes/${quoteId}/lines/${lineId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    }).then((r) => handle<{ quote: Quote }>(r)),

  addQuoteLine: (quoteId: string, body: { matchedProductId?: string; quantity?: number; sourceText?: string }) =>
    fetch(`/api/quotes/${quoteId}/lines`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    }).then((r) => handle<{ quote: Quote }>(r)),

  deleteQuoteLine: (quoteId: string, lineId: string) =>
    fetch(`/api/quotes/${quoteId}/lines/${lineId}`, { method: "DELETE" }).then((r) => handle<{ quote: Quote }>(r)),

  setQuoteStatus: (quoteId: string, status: "draft" | "ready" | "sent") =>
    fetch(`/api/quotes/${quoteId}/status`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    }).then((r) => handle<{ quote: Quote }>(r)),

  searchCatalog: (q: string) =>
    fetch(`/api/catalog?q=${encodeURIComponent(q)}`).then((r) => handle<{ products: Product[] }>(r)),
};
